import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import { ISpeciesRepository } from '../types/interfaces/species.repository';
import { BreedItem, CatalogSpecies, SpeciesItem } from '../types/dto/species.dto';

interface SpeciesRow {
  id: number;
  name: string;
  active: boolean;
  breed_count: number;
  pet_count: number;
}

interface BreedRow {
  id: number;
  species_id: number;
  name: string;
  active: boolean;
  pet_count: number;
}

const toSpecies = (r: SpeciesRow): SpeciesItem => ({
  id: r.id,
  name: r.name,
  active: r.active,
  breedCount: Number(r.breed_count),
  petCount: Number(r.pet_count),
});

const toBreed = (r: BreedRow): BreedItem => ({
  id: r.id,
  speciesId: r.species_id,
  name: r.name,
  active: r.active,
  petCount: Number(r.pet_count),
});

@Injectable()
export class SpeciesRepositoryImpl implements ISpeciesRepository {
  private readonly logger = new Logger(SpeciesRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  /** Columnas + contadores de una especie. Las mascotas guardan la especie como texto. */
  private speciesSelect(tenant: string) {
    return `
      SELECT s.id, s.name, s.active,
        (SELECT count(*) FROM "${tenant}".breed b WHERE b.species_id = s.id)::int AS breed_count,
        (SELECT count(*) FROM "${tenant}".pet p WHERE lower(trim(p.species)) = lower(s.name))::int AS pet_count
      FROM "${tenant}".species s`;
  }

  private breedSelect(tenant: string) {
    return `
      SELECT b.id, b.species_id, b.name, b.active,
        (SELECT count(*) FROM "${tenant}".pet p
          WHERE lower(trim(p.species)) = lower(s.name)
            AND lower(trim(p.breed)) = lower(b.name))::int AS pet_count
      FROM "${tenant}".breed b
      JOIN "${tenant}".species s ON s.id = b.species_id`;
  }

  /** Ejecuta `work` dentro de una transacción */
  private async inTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getCatalog(): Promise<CatalogSpecies[]> {
    const { tenant } = this.session.getValidatedSession();
    const result = await this.pool.query<{ id: number; name: string; breeds: { id: number; name: string }[] }>(
      `SELECT s.id, s.name,
         COALESCE(
           json_agg(json_build_object('id', b.id, 'name', b.name)
                    ORDER BY (b.name ILIKE 'mestiz%') DESC, b.name)
             FILTER (WHERE b.id IS NOT NULL),
           '[]'
         ) AS breeds
       FROM "${tenant}".species s
       LEFT JOIN "${tenant}".breed b ON b.species_id = s.id AND b.active
       WHERE s.active
       GROUP BY s.id
       ORDER BY s.sort_order, s.name`,
    );
    return result.rows.map((r) => ({ id: r.id, name: r.name, breeds: r.breeds }));
  }

  async getSpecies(includeInactive: boolean): Promise<SpeciesItem[]> {
    const { tenant } = this.session.getValidatedSession();
    const result = await this.pool.query<SpeciesRow>(
      `${this.speciesSelect(tenant)} WHERE ($1::boolean OR s.active) ORDER BY s.sort_order, s.name`,
      [includeInactive],
    );
    return result.rows.map(toSpecies);
  }

  async findSpeciesById(id: number): Promise<SpeciesItem | null> {
    const { tenant } = this.session.getValidatedSession();
    const result = await this.pool.query<SpeciesRow>(`${this.speciesSelect(tenant)} WHERE s.id = $1`, [id]);
    return result.rows[0] ? toSpecies(result.rows[0]) : null;
  }

  async createSpecies(name: string): Promise<SpeciesItem> {
    const { tenant } = this.session.getValidatedSession();
    const result = await this.pool.query<{ id: number }>(
      `INSERT INTO "${tenant}".species (name) VALUES ($1) RETURNING id`,
      [name],
    );
    return (await this.findSpeciesById(result.rows[0].id))!;
  }

  async updateSpecies(id: number, changes: { name?: string; active?: boolean }): Promise<SpeciesItem> {
    const { tenant } = this.session.getValidatedSession();
    await this.inTransaction(async (client) => {
      const current = await client.query<{ name: string }>(
        `SELECT name FROM "${tenant}".species WHERE id = $1 FOR UPDATE`,
        [id],
      );
      const oldName = current.rows[0]?.name;

      await client.query(
        `UPDATE "${tenant}".species
            SET name = COALESCE($2, name), active = COALESCE($3, active), updated_at = NOW()
          WHERE id = $1`,
        [id, changes.name ?? null, changes.active ?? null],
      );

      // Las mascotas guardan la especie como texto: se mantiene sincronizado el nombre
      if (oldName && changes.name && changes.name !== oldName) {
        const updated = await client.query(
          `UPDATE "${tenant}".pet SET species = $1, updated_at = NOW()
            WHERE lower(trim(species)) = lower($2)`,
          [changes.name, oldName],
        );
        this.logger.log(`[updateSpecies] mascotas actualizadas: ${updated.rowCount}`);
      }
    });
    return (await this.findSpeciesById(id))!;
  }

  async deleteSpecies(id: number): Promise<void> {
    const { tenant } = this.session.getValidatedSession();
    // Las razas se eliminan en cascada (fk_breed_species ON DELETE CASCADE)
    await this.pool.query(`DELETE FROM "${tenant}".species WHERE id = $1`, [id]);
  }

  async getBreeds(speciesId: number, includeInactive: boolean): Promise<BreedItem[]> {
    const { tenant } = this.session.getValidatedSession();
    const result = await this.pool.query<BreedRow>(
      `${this.breedSelect(tenant)}
        WHERE b.species_id = $1 AND ($2::boolean OR b.active)
        ORDER BY (b.name ILIKE 'mestiz%') DESC, b.name`,
      [speciesId, includeInactive],
    );
    return result.rows.map(toBreed);
  }

  async findBreedById(id: number): Promise<BreedItem | null> {
    const { tenant } = this.session.getValidatedSession();
    const result = await this.pool.query<BreedRow>(`${this.breedSelect(tenant)} WHERE b.id = $1`, [id]);
    return result.rows[0] ? toBreed(result.rows[0]) : null;
  }

  async createBreed(speciesId: number, name: string): Promise<BreedItem> {
    const { tenant } = this.session.getValidatedSession();
    const result = await this.pool.query<{ id: number }>(
      `INSERT INTO "${tenant}".breed (species_id, name) VALUES ($1, $2) RETURNING id`,
      [speciesId, name],
    );
    return (await this.findBreedById(result.rows[0].id))!;
  }

  async updateBreed(id: number, changes: { name?: string; active?: boolean }): Promise<BreedItem> {
    const { tenant } = this.session.getValidatedSession();
    await this.inTransaction(async (client) => {
      const current = await client.query<{ name: string; species_name: string }>(
        `SELECT b.name, s.name AS species_name
           FROM "${tenant}".breed b JOIN "${tenant}".species s ON s.id = b.species_id
          WHERE b.id = $1 FOR UPDATE OF b`,
        [id],
      );
      const row = current.rows[0];

      await client.query(
        `UPDATE "${tenant}".breed
            SET name = COALESCE($2, name), active = COALESCE($3, active), updated_at = NOW()
          WHERE id = $1`,
        [id, changes.name ?? null, changes.active ?? null],
      );

      if (row && changes.name && changes.name !== row.name) {
        const updated = await client.query(
          `UPDATE "${tenant}".pet SET breed = $1, updated_at = NOW()
            WHERE lower(trim(species)) = lower($2) AND lower(trim(breed)) = lower($3)`,
          [changes.name, row.species_name, row.name],
        );
        this.logger.log(`[updateBreed] mascotas actualizadas: ${updated.rowCount}`);
      }
    });
    return (await this.findBreedById(id))!;
  }

  async deleteBreed(id: number): Promise<void> {
    const { tenant } = this.session.getValidatedSession();
    await this.pool.query(`DELETE FROM "${tenant}".breed WHERE id = $1`, [id]);
  }
}
