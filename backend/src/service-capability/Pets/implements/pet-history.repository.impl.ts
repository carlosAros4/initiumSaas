import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import { IPetHistoryRepository } from '../types/interfaces/pet-clinical.repository';
import {
  AllergySeverity,
  CreatePetAllergyDto,
  CreatePetDiseaseDto,
  CreatePetSurgeryDto,
  DiseaseStatus,
  PetAllergyItem,
  PetDiseaseItem,
  PetSurgeryItem,
  UpdatePetAllergyDto,
  UpdatePetDiseaseDto,
  UpdatePetSurgeryDto,
} from '../types/dto/pet-history.dto';
import { BRANCH_AND_VET_COLUMNS, branchAndVetJoins, buildSetClause, sessionUserIdSubquery, userNameJoin } from './pet-health.sql';

interface DiseaseRow {
  id: number; pet_id: string; name: string; diagnosed_at: string; status: DiseaseStatus;
  notes: string | null; branch_name: string | null; vet_name: string | null; created_at: string;
}
interface AllergyRow {
  id: number; pet_id: string; allergen: string; reaction: string | null; severity: AllergySeverity;
  notes: string | null; vet_name: string | null; created_at: string;
}
interface SurgeryRow {
  id: number; pet_id: string; name: string; performed_at: string; surgeon: string | null;
  anesthesia: string | null; notes: string | null; branch_name: string | null; vet_name: string | null; created_at: string;
}

const DISEASE_COLUMNS: Partial<Record<keyof UpdatePetDiseaseDto, string>> = {
  name: 'name', diagnosedAt: 'diagnosed_at', status: 'status', notes: 'notes',
};
const ALLERGY_COLUMNS: Partial<Record<keyof UpdatePetAllergyDto, string>> = {
  allergen: 'allergen', reaction: 'reaction', severity: 'severity', notes: 'notes',
};
const SURGERY_COLUMNS: Partial<Record<keyof UpdatePetSurgeryDto, string>> = {
  name: 'name', performedAt: 'performed_at', surgeon: 'surgeon', anesthesia: 'anesthesia', notes: 'notes',
};

/**
 * Enfermedades, alergias y cirugías de la mascota.
 * Tenant y sucursal salen de la sesión; el veterinario es el usuario de la sesión.
 */
@Injectable()
export class PetHistoryRepositoryImpl implements IPetHistoryRepository {
  private readonly logger = new Logger(PetHistoryRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  // ═══════════════════ Enfermedades ═══════════════════

  private diseaseSql(tenant: string, extraWhere = ''): string {
    return `
      SELECT r.id, r.pet_id, r.name, to_char(r.diagnosed_at, 'YYYY-MM-DD') AS diagnosed_at,
             r.status, r.notes, r.created_at, ${BRANCH_AND_VET_COLUMNS}
      FROM "${tenant}".pet_disease r
      ${branchAndVetJoins(tenant, '$1')}
      WHERE r.pet_id = $2 ${extraWhere}
      ORDER BY r.diagnosed_at DESC, r.id DESC`;
  }

  private mapDisease = (r: DiseaseRow): PetDiseaseItem => ({
    id: r.id, petId: Number(r.pet_id), name: r.name, diagnosedAt: r.diagnosed_at, status: r.status,
    notes: r.notes, branchName: r.branch_name, vetName: r.vet_name, createdAt: r.created_at,
  });

  async getDiseases(petId: number): Promise<PetDiseaseItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getDiseases] tenant: ${tenant}, petId: ${petId}`);
    const res = await this.pool.query<DiseaseRow>(this.diseaseSql(tenant), [tenant, petId]);
    return res.rows.map(this.mapDisease);
  }

  async getDiseaseById(petId: number, id: number): Promise<PetDiseaseItem | null> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query<DiseaseRow>(this.diseaseSql(tenant, 'AND r.id = $3'), [tenant, petId, id]);
    return res.rows[0] ? this.mapDisease(res.rows[0]) : null;
  }

  async createDisease(petId: number, data: CreatePetDiseaseDto): Promise<number> {
    const { tenant, branchId } = this.session.getValidatedSession();
    this.logger.log(`[createDisease] tenant: ${tenant}, petId: ${petId}`);
    const res = await this.pool.query<{ id: number }>(
      `INSERT INTO "${tenant}".pet_disease (pet_id, name, diagnosed_at, status, notes, branch_id, vet_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, ${sessionUserIdSubquery(tenant, '$7', '$8')})
       RETURNING id`,
      [petId, data.name, data.diagnosedAt, data.status, data.notes ?? null, branchId,
        this.session.getRut(), this.session.getdv()],
    );
    return res.rows[0].id;
  }

  async updateDisease(petId: number, id: number, data: UpdatePetDiseaseDto): Promise<boolean> {
    return this.update('pet_disease', petId, id, buildSetClause(data, DISEASE_COLUMNS));
  }

  async deleteDisease(petId: number, id: number): Promise<boolean> {
    return this.remove('pet_disease', petId, id);
  }

  // ═══════════════════ Alergias ═══════════════════

  private allergySql(tenant: string, extraWhere = ''): string {
    return `
      SELECT r.id, r.pet_id, r.allergen, r.reaction, r.severity, r.notes, r.created_at,
             vu.name AS vet_name
      FROM "${tenant}".pet_allergy r
      ${userNameJoin(tenant, '$1', 'r.vet_user_id', 'vu')}
      WHERE r.pet_id = $2 ${extraWhere}
      ORDER BY CASE r.severity WHEN 'SEVERE' THEN 0 WHEN 'MODERATE' THEN 1 ELSE 2 END, r.allergen`;
  }

  private mapAllergy = (r: AllergyRow): PetAllergyItem => ({
    id: r.id, petId: Number(r.pet_id), allergen: r.allergen, reaction: r.reaction, severity: r.severity,
    notes: r.notes, vetName: r.vet_name, createdAt: r.created_at,
  });

  async getAllergies(petId: number): Promise<PetAllergyItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getAllergies] tenant: ${tenant}, petId: ${petId}`);
    const res = await this.pool.query<AllergyRow>(this.allergySql(tenant), [tenant, petId]);
    return res.rows.map(this.mapAllergy);
  }

  async getAllergyById(petId: number, id: number): Promise<PetAllergyItem | null> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query<AllergyRow>(this.allergySql(tenant, 'AND r.id = $3'), [tenant, petId, id]);
    return res.rows[0] ? this.mapAllergy(res.rows[0]) : null;
  }

  async createAllergy(petId: number, data: CreatePetAllergyDto): Promise<number> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[createAllergy] tenant: ${tenant}, petId: ${petId}`);
    const res = await this.pool.query<{ id: number }>(
      `INSERT INTO "${tenant}".pet_allergy (pet_id, allergen, reaction, severity, notes, vet_user_id)
       VALUES ($1, $2, $3, $4, $5, ${sessionUserIdSubquery(tenant, '$6', '$7')})
       RETURNING id`,
      [petId, data.allergen, data.reaction ?? null, data.severity, data.notes ?? null,
        this.session.getRut(), this.session.getdv()],
    );
    return res.rows[0].id;
  }

  async updateAllergy(petId: number, id: number, data: UpdatePetAllergyDto): Promise<boolean> {
    return this.update('pet_allergy', petId, id, buildSetClause(data, ALLERGY_COLUMNS));
  }

  async deleteAllergy(petId: number, id: number): Promise<boolean> {
    return this.remove('pet_allergy', petId, id);
  }

  // ═══════════════════ Cirugías ═══════════════════

  private surgerySql(tenant: string, extraWhere = ''): string {
    return `
      SELECT r.id, r.pet_id, r.name, to_char(r.performed_at, 'YYYY-MM-DD') AS performed_at,
             r.surgeon, r.anesthesia, r.notes, r.created_at, ${BRANCH_AND_VET_COLUMNS}
      FROM "${tenant}".pet_surgery r
      ${branchAndVetJoins(tenant, '$1')}
      WHERE r.pet_id = $2 ${extraWhere}
      ORDER BY r.performed_at DESC, r.id DESC`;
  }

  private mapSurgery = (r: SurgeryRow): PetSurgeryItem => ({
    id: r.id, petId: Number(r.pet_id), name: r.name, performedAt: r.performed_at, surgeon: r.surgeon,
    anesthesia: r.anesthesia, notes: r.notes, branchName: r.branch_name, vetName: r.vet_name, createdAt: r.created_at,
  });

  async getSurgeries(petId: number): Promise<PetSurgeryItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getSurgeries] tenant: ${tenant}, petId: ${petId}`);
    const res = await this.pool.query<SurgeryRow>(this.surgerySql(tenant), [tenant, petId]);
    return res.rows.map(this.mapSurgery);
  }

  async getSurgeryById(petId: number, id: number): Promise<PetSurgeryItem | null> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query<SurgeryRow>(this.surgerySql(tenant, 'AND r.id = $3'), [tenant, petId, id]);
    return res.rows[0] ? this.mapSurgery(res.rows[0]) : null;
  }

  async createSurgery(petId: number, data: CreatePetSurgeryDto): Promise<number> {
    const { tenant, branchId } = this.session.getValidatedSession();
    this.logger.log(`[createSurgery] tenant: ${tenant}, petId: ${petId}`);
    const res = await this.pool.query<{ id: number }>(
      `INSERT INTO "${tenant}".pet_surgery
         (pet_id, name, performed_at, surgeon, anesthesia, notes, branch_id, vet_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, ${sessionUserIdSubquery(tenant, '$8', '$9')})
       RETURNING id`,
      [petId, data.name, data.performedAt, data.surgeon ?? null, data.anesthesia ?? null, data.notes ?? null,
        branchId, this.session.getRut(), this.session.getdv()],
    );
    return res.rows[0].id;
  }

  async updateSurgery(petId: number, id: number, data: UpdatePetSurgeryDto): Promise<boolean> {
    return this.update('pet_surgery', petId, id, buildSetClause(data, SURGERY_COLUMNS));
  }

  async deleteSurgery(petId: number, id: number): Promise<boolean> {
    return this.remove('pet_surgery', petId, id);
  }

  // ═══════════════════ Comunes ═══════════════════

  /** `table` es siempre una constante de este archivo (nunca viene del request) */
  private async update(
    table: 'pet_disease' | 'pet_allergy' | 'pet_surgery',
    petId: number,
    id: number,
    { sets, values }: { sets: string[]; values: unknown[] },
  ): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[update] tenant: ${tenant}, table: ${table}, petId: ${petId}, id: ${id}`);
    if (sets.length === 0) return true;
    sets.push('updated_at = NOW()');
    values.push(id, petId);
    const res = await this.pool.query(
      `UPDATE "${tenant}".${table} SET ${sets.join(', ')}
       WHERE id = $${values.length - 1} AND pet_id = $${values.length}`,
      values,
    );
    return (res.rowCount ?? 0) > 0;
  }

  private async remove(table: 'pet_disease' | 'pet_allergy' | 'pet_surgery', petId: number, id: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[remove] tenant: ${tenant}, table: ${table}, petId: ${petId}, id: ${id}`);
    const res = await this.pool.query(
      `DELETE FROM "${tenant}".${table} WHERE id = $1 AND pet_id = $2`,
      [id, petId],
    );
    return (res.rowCount ?? 0) > 0;
  }
}
