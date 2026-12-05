import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import { IPetsRepository } from '../types/interfaces/clients.repository';
import {
  PetItem,
  PetDetail,
  PetResponse,
  CreatePetDto,
  UpdatePetDto,
  PetSearchItem,
  PetSearchQuery,
} from '../types/dto/Pets.dto';

interface PetRow {
  id: number;
  client_id: number;
  name: string;
  species: string;
  breed: string | null;
  sex: 'MALE' | 'FEMALE' | null;
  birth_date: string | null;
  weight_kg: string | null; // NUMERIC llega como string desde pg
  color: string | null;
  microchip: string | null;
  national_registry: string | null;
  neutered: boolean;
  diet: string | null;
  distinctive_marks: string | null;
  alert_note: string | null;
  photo_url: string | null;
  deceased_at: string | null;
  deceased_reason: string | null;
  created_at: string;
}

interface PetDetailRow extends PetRow {
  owner_first_name: string;
  owner_last_name: string | null;
  owner_rut: string | null;
  owner_dv: string | null;
  owner_phone: string | null;
}

// Columnas de pet (con alias p.) que se leen en todas las consultas
const PET_COLUMNS = `
  p.id, p.client_id, p.name, p.species, p.breed, p.sex,
  to_char(p.birth_date, 'YYYY-MM-DD')  AS birth_date,
  p.weight_kg, p.color, p.microchip, p.national_registry, p.neutered,
  p.diet, p.distinctive_marks, p.alert_note, p.photo_url,
  to_char(p.deceased_at, 'YYYY-MM-DD') AS deceased_at,
  p.deceased_reason, p.created_at`;

// Mapeo camelCase (DTO) → columna (BD) de los campos editables
const UPDATABLE_COLUMNS: Record<keyof UpdatePetDto, string> = {
  name: 'name',
  species: 'species',
  breed: 'breed',
  sex: 'sex',
  birthDate: 'birth_date',
  weightKg: 'weight_kg',
  color: 'color',
  microchip: 'microchip',
  nationalRegistry: 'national_registry',
  neutered: 'neutered',
  diet: 'diet',
  distinctiveMarks: 'distinctive_marks',
  alertNote: 'alert_note',
  deceasedAt: 'deceased_at',
  deceasedReason: 'deceased_reason',
};

@Injectable()
export class PetsRepositoryImpl implements IPetsRepository {
  private readonly logger = new Logger(PetsRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  private mapRow(r: PetRow): PetItem {
    return {
      id: Number(r.id),
      clientId: Number(r.client_id),
      name: r.name,
      species: r.species,
      breed: r.breed,
      sex: r.sex,
      birthDate: r.birth_date,
      weightKg: r.weight_kg != null ? Number(r.weight_kg) : null,
      color: r.color,
      microchip: r.microchip,
      nationalRegistry: r.national_registry,
      neutered: r.neutered,
      diet: r.diet,
      distinctiveMarks: r.distinctive_marks,
      alertNote: r.alert_note,
      photoUrl: r.photo_url,
      deceasedAt: r.deceased_at,
      deceasedReason: r.deceased_reason,
      createdAt: r.created_at,
    };
  }

  async getPets(clientId?: number): Promise<PetItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getPets] tenant: ${tenant}, clientId: ${clientId}`);

    const condition = clientId != null ? `WHERE p.client_id = $1` : '';
    const params = clientId != null ? [clientId] : [];

    const result = await this.pool.query<PetRow>(
      `SELECT ${PET_COLUMNS}
       FROM "${tenant}".pet p
       ${condition}
       ORDER BY p.name ASC
       LIMIT 200`,
      params,
    );

    return result.rows.map((r) => this.mapRow(r));
  }

  async getPetById(petId: number): Promise<PetDetail | null> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getPetById] tenant: ${tenant}, id: ${petId}`);

    const result = await this.pool.query<PetDetailRow>(
      `SELECT ${PET_COLUMNS},
              c.first_name AS owner_first_name,
              c.last_name  AS owner_last_name,
              c.rut        AS owner_rut,
              c.dv         AS owner_dv,
              c.phone      AS owner_phone
       FROM "${tenant}".pet p
       INNER JOIN "${tenant}".client c ON c.id = p.client_id
       WHERE p.id = $1`,
      [petId],
    );

    const r = result.rows[0];
    if (!r) return null;

    return {
      ...this.mapRow(r),
      ownerName: `${r.owner_first_name} ${r.owner_last_name ?? ''}`.trim(),
      ownerRut: r.owner_rut,
      ownerDv: r.owner_dv,
      ownerPhone: r.owner_phone,
    };
  }

  async getPetsSearch(query: PetSearchQuery): Promise<PetSearchItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getPetsSearch] tenant: ${tenant}, search: ${query.search}`);

    const term = query.search?.trim() ?? '';

    if (!term) {
      return [];
    }

    // Normaliza el término: elimina puntos y guiones para comparar RUT sin formato
    const termNormalized = term.replace(/\./g, '').replace(/-/g, '');

    const result = await this.pool.query<{
      id: number;
      rut: string;
      dv: string;
      name: string;
      species: string;
      breed: string | null;
      first_name: string;
      last_name: string;
    }>(
      `SELECT p.id,
              c.rut,
              c.dv,
              p.name,
              p.species,
              p.breed,
              c.first_name,
              c.last_name
       FROM "${tenant}".pet p
       LEFT JOIN "${tenant}".client c ON c.id = p.client_id
       WHERE LOWER(p.name)          LIKE LOWER($1)
          OR LOWER(c.first_name)    LIKE LOWER($1)
          OR LOWER(c.last_name)     LIKE LOWER($1)
          OR LOWER(CONCAT(c.first_name, ' ', c.last_name)) LIKE LOWER($1)
          OR REPLACE(REPLACE(c.rut, '.', ''), '-', '') LIKE $2
          OR p.microchip = $3
       ORDER BY p.name ASC
       LIMIT 500`,
      [`%${term}%`, `%${termNormalized}%`, term],
    );

    return result.rows.map((r) => ({
      id: Number(r.id),
      rutClient: r.rut,
      dvClient: r.dv,
      name: r.name,
      nameCliente: `${r.first_name} ${r.last_name ?? ''}`.trim(),
      species: r.species,
      breed: r.breed ?? null,
    }));
  }

  async existsMicrochip(microchip: string, excludePetId?: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    const result = await this.pool.query(
      `SELECT 1 FROM "${tenant}".pet WHERE microchip = $1 AND ($2::bigint IS NULL OR id <> $2) LIMIT 1`,
      [microchip, excludePetId ?? null],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async createPet(data: CreatePetDto): Promise<PetResponse> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[createPet] tenant: ${tenant}, name: ${data.name}`);

    await this.pool.query(
      `INSERT INTO "${tenant}".pet
         (client_id, name, species, breed, sex, birth_date, weight_kg, color,
          microchip, national_registry, neutered, diet, distinctive_marks, alert_note,
          deceased_at, deceased_reason)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
        data.clientId,
        data.name,
        data.species,
        data.breed ?? null,
        data.sex ?? null,
        data.birthDate ?? null,
        data.weightKg ?? null,
        data.color ?? null,
        data.microchip ?? null,
        data.nationalRegistry ?? null,
        data.neutered ?? false,
        data.diet ?? null,
        data.distinctiveMarks ?? null,
        data.alertNote ?? null,
        data.deceasedAt ?? null,
        data.deceasedReason ?? null,
      ],
    );

    return { message: 'Mascota creada exitosamente' };
  }

  async updatePet(petId: number, data: UpdatePetDto): Promise<PetResponse> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[updatePet] tenant: ${tenant}, id: ${petId}`);

    const sets: string[] = [];
    const values: unknown[] = [];

    // Solo se actualizan los campos presentes en el body; null limpia el valor.
    for (const [key, column] of Object.entries(UPDATABLE_COLUMNS) as [keyof UpdatePetDto, string][]) {
      if (data[key] === undefined) continue;
      values.push(data[key]);
      sets.push(`${column} = $${values.length}`);
    }

    if (sets.length === 0) return { message: 'Sin cambios' };

    sets.push(`updated_at = NOW()`);
    values.push(petId);

    await this.pool.query(
      `UPDATE "${tenant}".pet SET ${sets.join(', ')} WHERE id = $${values.length}`,
      values,
    );

    return { message: 'Mascota actualizada exitosamente' };
  }

  async deletePet(petId: number): Promise<PetResponse> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[deletePet] tenant: ${tenant}, id: ${petId}`);

    await this.pool.query(`DELETE FROM "${tenant}".pet WHERE id = $1`, [petId]);

    return { message: 'Mascota eliminada exitosamente' };
  }
}
