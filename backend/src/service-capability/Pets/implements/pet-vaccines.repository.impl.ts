import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import { IPetVaccinesRepository } from '../types/interfaces/pet-health.repository';
import { CreatePetVaccineDto, PetVaccineItem, UpdatePetVaccineDto } from '../types/dto/pet-vaccine.dto';
import { BRANCH_AND_VET_COLUMNS, branchAndVetJoins, sessionUserIdSubquery } from './pet-health.sql';

interface VaccineRow {
  id: number;
  pet_id: string;
  name: string;
  applied_at: string;
  next_due_at: string | null;
  lot: string | null;
  laboratory: string | null;
  notes: string | null;
  branch_id: number | null;
  branch_name: string | null;
  vet_user_id: number | null;
  vet_name: string | null;
  created_at: string;
}

const UPDATABLE_COLUMNS: Record<keyof UpdatePetVaccineDto, string> = {
  name: 'name',
  appliedAt: 'applied_at',
  nextDueAt: 'next_due_at',
  lot: 'lot',
  laboratory: 'laboratory',
  notes: 'notes',
};

@Injectable()
export class PetVaccinesRepositoryImpl implements IPetVaccinesRepository {
  private readonly logger = new Logger(PetVaccinesRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  private mapRow(r: VaccineRow): PetVaccineItem {
    return {
      id: r.id,
      petId: Number(r.pet_id),
      name: r.name,
      appliedAt: r.applied_at,
      nextDueAt: r.next_due_at,
      lot: r.lot,
      laboratory: r.laboratory,
      notes: r.notes,
      branchId: r.branch_id,
      branchName: r.branch_name,
      vetUserId: r.vet_user_id,
      vetName: r.vet_name,
      createdAt: r.created_at,
    };
  }

  /** SELECT base: $1 = tenant_id (para el filtro de CONFIG_MAIN), $2 = pet_id */
  private selectSql(tenant: string, extraWhere = ''): string {
    return `
      SELECT r.id, r.pet_id, r.name,
             to_char(r.applied_at,  'YYYY-MM-DD') AS applied_at,
             to_char(r.next_due_at, 'YYYY-MM-DD') AS next_due_at,
             r.lot, r.laboratory, r.notes, r.branch_id, r.vet_user_id, r.created_at,
             ${BRANCH_AND_VET_COLUMNS}
      FROM "${tenant}".pet_vaccine r
      ${branchAndVetJoins(tenant, '$1')}
      WHERE r.pet_id = $2 ${extraWhere}
      ORDER BY r.applied_at DESC, r.id DESC`;
  }

  async getVaccines(petId: number): Promise<PetVaccineItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getVaccines] tenant: ${tenant}, petId: ${petId}`);

    const result = await this.pool.query<VaccineRow>(this.selectSql(tenant), [tenant, petId]);
    return result.rows.map((r) => this.mapRow(r));
  }

  async getVaccineById(petId: number, id: number): Promise<PetVaccineItem | null> {
    const { tenant } = this.session.getValidatedSession();
    const result = await this.pool.query<VaccineRow>(
      this.selectSql(tenant, 'AND r.id = $3'),
      [tenant, petId, id],
    );
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }

  async createVaccine(petId: number, data: CreatePetVaccineDto): Promise<PetVaccineItem> {
    const { tenant, branchId } = this.session.getValidatedSession();
    this.logger.log(`[createVaccine] tenant: ${tenant}, petId: ${petId}, name: ${data.name}`);

    // Sucursal y veterinario salen de la sesión, nunca del request
    const result = await this.pool.query<{ id: number }>(
      `INSERT INTO "${tenant}".pet_vaccine
         (pet_id, name, applied_at, next_due_at, lot, laboratory, notes, branch_id, vet_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, ${sessionUserIdSubquery(tenant, '$9', '$10')})
       RETURNING id`,
      [
        petId,
        data.name,
        data.appliedAt,
        data.nextDueAt ?? null,
        data.lot ?? null,
        data.laboratory ?? null,
        data.notes ?? null,
        branchId,
        this.session.getRut(),
        this.session.getdv(),
      ],
    );

    const created = await this.getVaccineById(petId, result.rows[0].id);
    return created as PetVaccineItem;
  }

  async updateVaccine(petId: number, id: number, data: UpdatePetVaccineDto): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[updateVaccine] tenant: ${tenant}, petId: ${petId}, id: ${id}`);

    const sets: string[] = [];
    const values: unknown[] = [];
    for (const [key, column] of Object.entries(UPDATABLE_COLUMNS) as [keyof UpdatePetVaccineDto, string][]) {
      if (data[key] === undefined) continue;
      values.push(data[key]);
      sets.push(`${column} = $${values.length}`);
    }
    if (sets.length === 0) return true;

    sets.push('updated_at = NOW()');
    values.push(id, petId);

    const result = await this.pool.query(
      `UPDATE "${tenant}".pet_vaccine SET ${sets.join(', ')}
       WHERE id = $${values.length - 1} AND pet_id = $${values.length}`,
      values,
    );
    return (result.rowCount ?? 0) > 0;
  }

  async deleteVaccine(petId: number, id: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[deleteVaccine] tenant: ${tenant}, petId: ${petId}, id: ${id}`);

    const result = await this.pool.query(
      `DELETE FROM "${tenant}".pet_vaccine WHERE id = $1 AND pet_id = $2`,
      [id, petId],
    );
    return (result.rowCount ?? 0) > 0;
  }
}
