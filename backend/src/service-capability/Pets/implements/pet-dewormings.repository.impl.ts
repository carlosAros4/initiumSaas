import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import { IPetDewormingsRepository } from '../types/interfaces/pet-health.repository';
import {
  CreatePetDewormingDto,
  DewormingType,
  PetDewormingItem,
  UpdatePetDewormingDto,
} from '../types/dto/pet-deworming.dto';
import { BRANCH_AND_VET_COLUMNS, branchAndVetJoins, sessionUserIdSubquery } from './pet-health.sql';

interface DewormingRow {
  id: number;
  pet_id: string;
  product: string;
  type: DewormingType;
  dose: string | null;
  weight_kg: string | null; // NUMERIC llega como string desde pg
  applied_at: string;
  next_due_at: string | null;
  notes: string | null;
  branch_id: number | null;
  branch_name: string | null;
  vet_user_id: number | null;
  vet_name: string | null;
  created_at: string;
}

const UPDATABLE_COLUMNS: Record<keyof UpdatePetDewormingDto, string> = {
  product: 'product',
  type: 'type',
  dose: 'dose',
  weightKg: 'weight_kg',
  appliedAt: 'applied_at',
  nextDueAt: 'next_due_at',
  notes: 'notes',
};

@Injectable()
export class PetDewormingsRepositoryImpl implements IPetDewormingsRepository {
  private readonly logger = new Logger(PetDewormingsRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  private mapRow(r: DewormingRow): PetDewormingItem {
    return {
      id: r.id,
      petId: Number(r.pet_id),
      product: r.product,
      type: r.type,
      dose: r.dose,
      weightKg: r.weight_kg != null ? Number(r.weight_kg) : null,
      appliedAt: r.applied_at,
      nextDueAt: r.next_due_at,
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
      SELECT r.id, r.pet_id, r.product, r.type, r.dose, r.weight_kg,
             to_char(r.applied_at,  'YYYY-MM-DD') AS applied_at,
             to_char(r.next_due_at, 'YYYY-MM-DD') AS next_due_at,
             r.notes, r.branch_id, r.vet_user_id, r.created_at,
             ${BRANCH_AND_VET_COLUMNS}
      FROM "${tenant}".pet_deworming r
      ${branchAndVetJoins(tenant, '$1')}
      WHERE r.pet_id = $2 ${extraWhere}
      ORDER BY r.applied_at DESC, r.id DESC`;
  }

  async getDewormings(petId: number): Promise<PetDewormingItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getDewormings] tenant: ${tenant}, petId: ${petId}`);

    const result = await this.pool.query<DewormingRow>(this.selectSql(tenant), [tenant, petId]);
    return result.rows.map((r) => this.mapRow(r));
  }

  async getDewormingById(petId: number, id: number): Promise<PetDewormingItem | null> {
    const { tenant } = this.session.getValidatedSession();
    const result = await this.pool.query<DewormingRow>(
      this.selectSql(tenant, 'AND r.id = $3'),
      [tenant, petId, id],
    );
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }

  async createDeworming(petId: number, data: CreatePetDewormingDto): Promise<PetDewormingItem> {
    const { tenant, branchId } = this.session.getValidatedSession();
    this.logger.log(`[createDeworming] tenant: ${tenant}, petId: ${petId}, product: ${data.product}`);

    // Sucursal y veterinario salen de la sesión, nunca del request
    const result = await this.pool.query<{ id: number }>(
      `INSERT INTO "${tenant}".pet_deworming
         (pet_id, product, type, dose, weight_kg, applied_at, next_due_at, notes, branch_id, vet_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, ${sessionUserIdSubquery(tenant, '$10', '$11')})
       RETURNING id`,
      [
        petId,
        data.product,
        data.type,
        data.dose ?? null,
        data.weightKg ?? null,
        data.appliedAt,
        data.nextDueAt ?? null,
        data.notes ?? null,
        branchId,
        this.session.getRut(),
        this.session.getdv(),
      ],
    );

    const created = await this.getDewormingById(petId, result.rows[0].id);
    return created as PetDewormingItem;
  }

  async updateDeworming(petId: number, id: number, data: UpdatePetDewormingDto): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[updateDeworming] tenant: ${tenant}, petId: ${petId}, id: ${id}`);

    const sets: string[] = [];
    const values: unknown[] = [];
    for (const [key, column] of Object.entries(UPDATABLE_COLUMNS) as [keyof UpdatePetDewormingDto, string][]) {
      if (data[key] === undefined) continue;
      values.push(data[key]);
      sets.push(`${column} = $${values.length}`);
    }
    if (sets.length === 0) return true;

    sets.push('updated_at = NOW()');
    values.push(id, petId);

    const result = await this.pool.query(
      `UPDATE "${tenant}".pet_deworming SET ${sets.join(', ')}
       WHERE id = $${values.length - 1} AND pet_id = $${values.length}`,
      values,
    );
    return (result.rowCount ?? 0) > 0;
  }

  async deleteDeworming(petId: number, id: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[deleteDeworming] tenant: ${tenant}, petId: ${petId}, id: ${id}`);

    const result = await this.pool.query(
      `DELETE FROM "${tenant}".pet_deworming WHERE id = $1 AND pet_id = $2`,
      [id, petId],
    );
    return (result.rowCount ?? 0) > 0;
  }
}
