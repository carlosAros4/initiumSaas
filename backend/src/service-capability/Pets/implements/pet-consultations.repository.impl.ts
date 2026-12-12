import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import { IPetConsultationsRepository } from '../types/interfaces/pet-clinical.repository';
import {
  ConsultationExamDto,
  ConsultationExamItem,
  ConsultationStatus,
  ConsultationType,
  CreatePetConsultationDto,
  PetConsultationItem,
  UpdatePetConsultationDto,
} from '../types/dto/pet-consultation.dto';
import { ConsultationListItem } from '../types/dto/clinical.dto';
import {
  BRANCH_AND_VET_COLUMNS,
  DATETIME_FMT,
  branchAndVetJoins,
  buildSetClause,
  sessionUserIdSubquery,
} from './pet-health.sql';
import { queryPrescriptions } from './pet-prescriptions.repository.impl';

interface ConsultationRow {
  id: number;
  pet_id: string;
  consulted_at: string;
  type: ConsultationType;
  status: ConsultationStatus;
  finished_at: string | null;
  reason: string;
  anamnesis: string | null;
  temperature_c: string | null;
  heart_rate: number | null;
  resp_rate: number | null;
  weight_kg: string | null;
  body_condition: string | null;
  physical_exam: string | null;
  diagnosis: string | null;
  differentials: string | null;
  treatment: string | null;
  prognosis: string | null;
  next_control_at: string | null;
  branch_name: string | null;
  vet_name: string | null;
  exams: ConsultationExamItem[];
  created_at: string;
}

const UPDATABLE_COLUMNS: Partial<Record<keyof UpdatePetConsultationDto, string>> = {
  consultedAt: 'consulted_at',
  reason: 'reason',
  anamnesis: 'anamnesis',
  temperatureC: 'temperature_c',
  heartRate: 'heart_rate',
  respRate: 'resp_rate',
  weightKg: 'weight_kg',
  physicalExam: 'physical_exam',
  diagnosis: 'diagnosis',
  treatment: 'treatment',
  prognosis: 'prognosis',
  type: 'type',
  bodyCondition: 'body_condition',
  differentials: 'differentials',
  nextControlAt: 'next_control_at',
};

/** Ventana del listado global: consultas en curso + las de los últimos N días */
const LIST_DAYS = 90;
const LIST_LIMIT = 500;

const toNum = (v: string | null): number | null => (v == null ? null : Number(v));

@Injectable()
export class PetConsultationsRepositoryImpl implements IPetConsultationsRepository {
  private readonly logger = new Logger(PetConsultationsRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  /** $1 = tenant_id (filtro CONFIG_MAIN), $2 = pet_id */
  private selectSql(tenant: string, extraWhere = ''): string {
    return `
      SELECT r.id, r.pet_id, to_char(r.consulted_at, ${DATETIME_FMT}) AS consulted_at,
             r.type, r.status, to_char(r.finished_at, ${DATETIME_FMT}) AS finished_at,
             r.reason, r.anamnesis, r.temperature_c, r.heart_rate, r.resp_rate, r.weight_kg,
             r.body_condition, r.physical_exam, r.diagnosis, r.differentials, r.treatment, r.prognosis,
             to_char(r.next_control_at, 'YYYY-MM-DD') AS next_control_at, r.created_at,
             ${BRANCH_AND_VET_COLUMNS},
             COALESCE((
               SELECT json_agg(json_build_object('id', e.id, 'name', e.name, 'result', e.result, 'status', e.status)
                      ORDER BY e.id)
               FROM "${tenant}".pet_consultation_exam e
               WHERE e.consultation_id = r.id
             ), '[]'::json) AS exams
      FROM "${tenant}".pet_consultation r
      ${branchAndVetJoins(tenant, '$1')}
      WHERE r.pet_id = $2 ${extraWhere}
      ORDER BY r.consulted_at DESC, r.id DESC`;
  }

  private mapRow(r: ConsultationRow): Omit<PetConsultationItem, 'prescriptions'> {
    return {
      id: r.id,
      petId: Number(r.pet_id),
      consultedAt: r.consulted_at,
      type: r.type,
      status: r.status,
      finishedAt: r.finished_at,
      reason: r.reason,
      anamnesis: r.anamnesis,
      temperatureC: toNum(r.temperature_c),
      heartRate: r.heart_rate,
      respRate: r.resp_rate,
      weightKg: toNum(r.weight_kg),
      bodyCondition: r.body_condition,
      physicalExam: r.physical_exam,
      diagnosis: r.diagnosis,
      differentials: r.differentials,
      treatment: r.treatment,
      prognosis: r.prognosis,
      nextControlAt: r.next_control_at,
      branchName: r.branch_name,
      vetName: r.vet_name,
      exams: r.exams,
      createdAt: r.created_at,
    };
  }

  async getConsultations(petId: number): Promise<PetConsultationItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getConsultations] tenant: ${tenant}, petId: ${petId}`);

    const [res, prescriptions] = await Promise.all([
      this.pool.query<ConsultationRow>(this.selectSql(tenant), [tenant, petId]),
      queryPrescriptions(this.pool, tenant, [tenant, petId], 'AND r.consultation_id IS NOT NULL'),
    ]);
    return res.rows.map((r) => ({
      ...this.mapRow(r),
      prescriptions: prescriptions.filter((p) => p.consultationId === r.id),
    }));
  }

  async getConsultationById(petId: number, id: number): Promise<PetConsultationItem | null> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query<ConsultationRow>(this.selectSql(tenant, 'AND r.id = $3'), [tenant, petId, id]);
    if (!res.rows[0]) return null;
    const prescriptions = await queryPrescriptions(this.pool, tenant, [tenant, petId, id], 'AND r.consultation_id = $3');
    return { ...this.mapRow(res.rows[0]), prescriptions };
  }

  async createConsultation(petId: number, data: CreatePetConsultationDto): Promise<number> {
    const { tenant, branchId } = this.session.getValidatedSession();
    this.logger.log(`[createConsultation] tenant: ${tenant}, petId: ${petId}`);

    return this.inTransaction(async (client) => {
      const res = await client.query<{ id: number }>(
        `INSERT INTO "${tenant}".pet_consultation
           (pet_id, consulted_at, reason, anamnesis, temperature_c, heart_rate, resp_rate, weight_kg,
            physical_exam, diagnosis, treatment, prognosis, branch_id, vet_user_id,
            type, body_condition, differentials, next_control_at, status, finished_at)
         VALUES ($1, COALESCE($2::timestamp, NOW()), $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
                 ${sessionUserIdSubquery(tenant, '$14', '$15')},
                 COALESCE($16, 'GENERAL'), $17, $18, $19, 'FINISHED', NOW())
         RETURNING id`,
        [
          petId, data.consultedAt ?? null, data.reason, data.anamnesis ?? null, data.temperatureC ?? null,
          data.heartRate ?? null, data.respRate ?? null, data.weightKg ?? null, data.physicalExam ?? null,
          data.diagnosis ?? null, data.treatment ?? null, data.prognosis ?? null, branchId,
          this.session.getRut(), this.session.getdv(),
          data.type ?? null, data.bodyCondition ?? null, data.differentials ?? null, data.nextControlAt ?? null,
        ],
      );
      const id = res.rows[0].id;
      await this.insertExams(client, tenant, id, data.exams ?? []);

      // El peso medido en la consulta pasa a ser el peso actual de la ficha
      if (data.weightKg != null) {
        await client.query(
          `UPDATE "${tenant}".pet SET weight_kg = $1, updated_at = NOW() WHERE id = $2`,
          [data.weightKg, petId],
        );
      }
      return id;
    });
  }

  async updateConsultation(petId: number, id: number, data: UpdatePetConsultationDto): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[updateConsultation] tenant: ${tenant}, petId: ${petId}, id: ${id}`);

    return this.inTransaction(async (client) => {
      const { sets, values } = buildSetClause(data, UPDATABLE_COLUMNS);
      sets.push('updated_at = NOW()');
      values.push(id, petId);
      const res = await client.query(
        `UPDATE "${tenant}".pet_consultation SET ${sets.join(', ')}
         WHERE id = $${values.length - 1} AND pet_id = $${values.length}`,
        values,
      );
      if ((res.rowCount ?? 0) === 0) return false;

      // La lista de exámenes se reemplaza completa cuando viene en el request
      if (data.exams !== undefined) {
        await client.query(`DELETE FROM "${tenant}".pet_consultation_exam WHERE consultation_id = $1`, [id]);
        await this.insertExams(client, tenant, id, data.exams ?? []);
      }
      return true;
    });
  }

  async listConsultations(): Promise<ConsultationListItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[listConsultations] tenant: ${tenant}`);
    const res = await this.pool.query<{
      id: number; pet_id: string; pet_name: string; species: string; owner_name: string;
      consulted_at: string; type: ConsultationType; status: ConsultationStatus; reason: string;
      branch_name: string | null; vet_name: string | null; mine: boolean;
    }>(
      `SELECT r.id, r.pet_id, p.name AS pet_name, p.species,
              TRIM(CONCAT(c.first_name, ' ', c.last_name)) AS owner_name,
              to_char(r.consulted_at, ${DATETIME_FMT}) AS consulted_at,
              r.type, r.status, r.reason,
              COALESCE(tu.rut = $4 AND tu.dv = $5, false) AS mine,
              ${BRANCH_AND_VET_COLUMNS}
       FROM "${tenant}".pet_consultation r
       INNER JOIN "${tenant}".pet p ON p.id = r.pet_id
       LEFT JOIN "${tenant}".client c ON c.id = p.client_id
       ${branchAndVetJoins(tenant, '$1')}
       WHERE r.status = 'IN_PROGRESS' OR r.consulted_at >= NOW() - make_interval(days => $2)
       ORDER BY (r.status = 'IN_PROGRESS') DESC, r.consulted_at DESC, r.id DESC
       LIMIT $3`,
      [tenant, LIST_DAYS, LIST_LIMIT, this.session.getRut(), this.session.getdv()],
    );
    return res.rows.map((r) => ({
      id: r.id,
      petId: Number(r.pet_id),
      petName: r.pet_name,
      species: r.species,
      ownerName: r.owner_name,
      consultedAt: r.consulted_at,
      type: r.type,
      status: r.status,
      reason: r.reason,
      branchName: r.branch_name,
      vetName: r.vet_name,
      mine: r.mine,
    }));
  }

  async getConsultationPetId(id: number): Promise<number | null> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query<{ pet_id: string }>(
      `SELECT pet_id FROM "${tenant}".pet_consultation WHERE id = $1`,
      [id],
    );
    return res.rows[0] ? Number(res.rows[0].pet_id) : null;
  }

  async startConsultation(petId: number, type: ConsultationType): Promise<number> {
    const { tenant, branchId } = this.session.getValidatedSession();
    this.logger.log(`[startConsultation] tenant: ${tenant}, petId: ${petId}`);
    const res = await this.pool.query<{ id: number }>(
      `INSERT INTO "${tenant}".pet_consultation (pet_id, reason, type, status, branch_id, vet_user_id)
       VALUES ($1, '', $2, 'IN_PROGRESS', $3, ${sessionUserIdSubquery(tenant, '$4', '$5')})
       RETURNING id`,
      [petId, type, branchId, this.session.getRut(), this.session.getdv()],
    );
    return res.rows[0].id;
  }

  async finishConsultation(petId: number, id: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[finishConsultation] tenant: ${tenant}, petId: ${petId}, id: ${id}`);
    return this.inTransaction(async (client) => {
      const res = await client.query<{ weight_kg: string | null }>(
        `UPDATE "${tenant}".pet_consultation
         SET status = 'FINISHED', finished_at = NOW(), updated_at = NOW()
         WHERE id = $1 AND pet_id = $2 AND status = 'IN_PROGRESS'
         RETURNING weight_kg`,
        [id, petId],
      );
      if (!res.rows[0]) return false;
      // Igual que al registrar desde la ficha: el peso medido pasa a ser el peso actual
      if (res.rows[0].weight_kg != null) {
        await client.query(
          `UPDATE "${tenant}".pet SET weight_kg = $1, updated_at = NOW() WHERE id = $2`,
          [res.rows[0].weight_kg, petId],
        );
      }
      return true;
    });
  }

  private async insertExams(client: PoolClient, tenant: string, consultationId: number, exams: ConsultationExamDto[]) {
    for (const e of exams) {
      await client.query(
        `INSERT INTO "${tenant}".pet_consultation_exam (consultation_id, name, result, status)
         VALUES ($1, $2, $3, $4)`,
        [consultationId, e.name, e.result ?? null, e.status],
      );
    }
  }

  private async inTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
