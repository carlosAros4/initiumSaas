import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import { IPetHospitalizationsRepository } from '../types/interfaces/pet-clinical.repository';
import {
  CreateHospitalizationControlDto,
  CreateHospitalizationExamDto,
  CreateHospitalizationMedicationDto,
  CreateHospitalizationNoteDto,
  CreatePetHospitalizationDto,
  DischargePetHospitalizationDto,
  HospClinicalStatus,
  HospExamStatus,
  HospExamType,
  HospitalizationControlItem,
  HospitalizationExamItem,
  HospitalizationListItem,
  HospitalizationMedicationItem,
  HospitalizationNoteItem,
  MedicationStatus,
  PetHospitalizationItem,
  UpdateHospitalizationExamDto,
  UpdatePetHospitalizationDto,
} from '../types/dto/pet-hospitalization.dto';
import {
  BRANCH_AND_VET_COLUMNS,
  DATETIME_FMT,
  branchAndVetJoins,
  buildSetClause,
  sessionUserIdSubquery,
  userNameJoin,
} from './pet-health.sql';
import { queryPrescriptions } from './pet-prescriptions.repository.impl';

interface HospitalizationRow {
  id: number;
  pet_id: string;
  admitted_at: string;
  discharged_at: string | null;
  reason: string;
  diagnosis: string | null;
  plan: string | null;
  cage: string | null;
  diet: string | null;
  clinical_status: HospClinicalStatus | null;
  discharge_notes: string | null;
  branch_name: string | null;
  vet_name: string | null;
  created_at: string;
}

interface ControlRow {
  id: number; hospitalization_id: number; recorded_at: string; temperature_c: string | null;
  heart_rate: number | null; resp_rate: number | null; spo2: number | null; blood_pressure: string | null;
  glucose_mg_dl: string | null; notes: string | null; user_name: string | null;
}

interface MedicationRow {
  id: number; hospitalization_id: number; drug: string; dose: string | null; route: string | null;
  administered_at: string; status: MedicationStatus; notes: string | null; user_name: string | null;
}

interface NoteRow {
  id: number; hospitalization_id: number; recorded_at: string; note: string; user_name: string | null;
}

interface ExamRow {
  id: number; hospitalization_id: number; name: string; type: HospExamType; status: HospExamStatus;
  result: string | null; requested_at: string; document_id: number | null; document_file_name: string | null;
  user_name: string | null;
}

/** El listado global muestra las hospitalizaciones en curso y las altas de los últimos N días */
const RECENT_DISCHARGE_DAYS = 30;

const EXAM_COLUMNS: Partial<Record<keyof UpdateHospitalizationExamDto, string>> = {
  name: 'name',
  type: 'type',
  status: 'status',
  result: 'result',
  documentId: 'document_id',
};

const UPDATABLE_COLUMNS: Partial<Record<keyof UpdatePetHospitalizationDto, string>> = {
  admittedAt: 'admitted_at',
  reason: 'reason',
  diagnosis: 'diagnosis',
  plan: 'plan',
  cage: 'cage',
  diet: 'diet',
  clinicalStatus: 'clinical_status',
};

@Injectable()
export class PetHospitalizationsRepositoryImpl implements IPetHospitalizationsRepository {
  private readonly logger = new Logger(PetHospitalizationsRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  /** Hospitalizaciones con controles, medicamentos y recetas. $1 = tenant_id, $2 = pet_id */
  private async load(petId: number, id?: number): Promise<PetHospitalizationItem[]> {
    const { tenant } = this.session.getValidatedSession();
    const params: unknown[] = id === undefined ? [tenant, petId] : [tenant, petId, id];
    const byId = id === undefined ? '' : 'AND r.id = $3';

    const res = await this.pool.query<HospitalizationRow>(
      `SELECT r.id, r.pet_id,
              to_char(r.admitted_at,   ${DATETIME_FMT}) AS admitted_at,
              to_char(r.discharged_at, ${DATETIME_FMT}) AS discharged_at,
              r.reason, r.diagnosis, r.plan, r.cage, r.diet, r.clinical_status, r.discharge_notes, r.created_at,
              ${BRANCH_AND_VET_COLUMNS}
       FROM "${tenant}".pet_hospitalization r
       ${branchAndVetJoins(tenant, '$1')}
       WHERE r.pet_id = $2 ${byId}
       ORDER BY (r.discharged_at IS NULL) DESC, r.admitted_at DESC, r.id DESC`,
      params,
    );
    if (res.rows.length === 0) return [];

    const ids = res.rows.map((r) => r.id);
    const [controls, medications, notes, exams, prescriptions] = await Promise.all([
      this.pool.query<ControlRow>(
        `SELECT x.id, x.hospitalization_id, to_char(x.recorded_at, ${DATETIME_FMT}) AS recorded_at,
                x.temperature_c, x.heart_rate, x.resp_rate, x.spo2, x.blood_pressure, x.glucose_mg_dl,
                x.notes, un.name AS user_name
         FROM "${tenant}".pet_hospitalization_control x
         ${userNameJoin(tenant, '$1', 'x.user_id', 'un')}
         WHERE x.hospitalization_id = ANY($2::int[])
         ORDER BY x.recorded_at DESC, x.id DESC`,
        [tenant, ids],
      ),
      this.pool.query<MedicationRow>(
        `SELECT x.id, x.hospitalization_id, x.drug, x.dose, x.route,
                to_char(x.administered_at, ${DATETIME_FMT}) AS administered_at, x.status, x.notes,
                un.name AS user_name
         FROM "${tenant}".pet_hospitalization_medication x
         ${userNameJoin(tenant, '$1', 'x.user_id', 'un')}
         WHERE x.hospitalization_id = ANY($2::int[])
         ORDER BY x.administered_at DESC, x.id DESC`,
        [tenant, ids],
      ),
      this.pool.query<NoteRow>(
        `SELECT x.id, x.hospitalization_id, to_char(x.recorded_at, ${DATETIME_FMT}) AS recorded_at,
                x.note, un.name AS user_name
         FROM "${tenant}".pet_hospitalization_note x
         ${userNameJoin(tenant, '$1', 'x.user_id', 'un')}
         WHERE x.hospitalization_id = ANY($2::int[])
         ORDER BY x.recorded_at DESC, x.id DESC`,
        [tenant, ids],
      ),
      this.pool.query<ExamRow>(
        `SELECT x.id, x.hospitalization_id, x.name, x.type, x.status, x.result,
                to_char(x.requested_at, ${DATETIME_FMT}) AS requested_at,
                x.document_id, d.file_name AS document_file_name, un.name AS user_name
         FROM "${tenant}".pet_hospitalization_exam x
         LEFT JOIN "${tenant}".pet_document d ON d.id = x.document_id
         ${userNameJoin(tenant, '$1', 'x.user_id', 'un')}
         WHERE x.hospitalization_id = ANY($2::int[])
         ORDER BY x.requested_at DESC, x.id DESC`,
        [tenant, ids],
      ),
      queryPrescriptions(this.pool, tenant, [tenant, petId], 'AND r.hospitalization_id IS NOT NULL'),
    ]);

    return res.rows.map((r) => ({
      id: r.id,
      petId: Number(r.pet_id),
      admittedAt: r.admitted_at,
      dischargedAt: r.discharged_at,
      reason: r.reason,
      diagnosis: r.diagnosis,
      plan: r.plan,
      cage: r.cage,
      diet: r.diet,
      clinicalStatus: r.clinical_status,
      dischargeNotes: r.discharge_notes,
      branchName: r.branch_name,
      vetName: r.vet_name,
      createdAt: r.created_at,
      controls: controls.rows
        .filter((c) => c.hospitalization_id === r.id)
        .map((c): HospitalizationControlItem => ({
          id: c.id,
          recordedAt: c.recorded_at,
          temperatureC: c.temperature_c == null ? null : Number(c.temperature_c),
          heartRate: c.heart_rate,
          respRate: c.resp_rate,
          spo2: c.spo2,
          bloodPressure: c.blood_pressure,
          glucoseMgDl: c.glucose_mg_dl == null ? null : Number(c.glucose_mg_dl),
          notes: c.notes,
          userName: c.user_name,
        })),
      medications: medications.rows
        .filter((m) => m.hospitalization_id === r.id)
        .map((m): HospitalizationMedicationItem => ({
          id: m.id,
          drug: m.drug,
          dose: m.dose,
          route: m.route,
          administeredAt: m.administered_at,
          status: m.status,
          notes: m.notes,
          userName: m.user_name,
        })),
      notes: notes.rows
        .filter((n) => n.hospitalization_id === r.id)
        .map((n): HospitalizationNoteItem => ({
          id: n.id,
          recordedAt: n.recorded_at,
          note: n.note,
          userName: n.user_name,
        })),
      exams: exams.rows
        .filter((e) => e.hospitalization_id === r.id)
        .map((e): HospitalizationExamItem => ({
          id: e.id,
          name: e.name,
          type: e.type,
          status: e.status,
          result: e.result,
          requestedAt: e.requested_at,
          documentId: e.document_id,
          documentFileName: e.document_file_name,
          userName: e.user_name,
        })),
      prescriptions: prescriptions.filter((p) => p.hospitalizationId === r.id),
    }));
  }

  async getHospitalizations(petId: number): Promise<PetHospitalizationItem[]> {
    this.logger.log(`[getHospitalizations] petId: ${petId}`);
    return this.load(petId);
  }

  async getHospitalizationById(petId: number, id: number): Promise<PetHospitalizationItem | null> {
    const rows = await this.load(petId, id);
    return rows[0] ?? null;
  }

  async hasActiveHospitalization(petId: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query(
      `SELECT 1 FROM "${tenant}".pet_hospitalization WHERE pet_id = $1 AND discharged_at IS NULL`,
      [petId],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async createHospitalization(petId: number, data: CreatePetHospitalizationDto): Promise<number> {
    const { tenant, branchId } = this.session.getValidatedSession();
    this.logger.log(`[createHospitalization] tenant: ${tenant}, petId: ${petId}`);
    const res = await this.pool.query<{ id: number }>(
      `INSERT INTO "${tenant}".pet_hospitalization
         (pet_id, admitted_at, reason, diagnosis, plan, cage, branch_id, vet_user_id, diet, clinical_status)
       VALUES ($1, COALESCE($2::timestamp, NOW()), $3, $4, $5, $6, $7, ${sessionUserIdSubquery(tenant, '$8', '$9')},
               $10, $11)
       RETURNING id`,
      [petId, data.admittedAt ?? null, data.reason, data.diagnosis ?? null, data.plan ?? null, data.cage ?? null,
        branchId, this.session.getRut(), this.session.getdv(), data.diet ?? null, data.clinicalStatus ?? null],
    );
    return res.rows[0].id;
  }

  async updateHospitalization(petId: number, id: number, data: UpdatePetHospitalizationDto): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[updateHospitalization] tenant: ${tenant}, petId: ${petId}, id: ${id}`);
    const { sets, values } = buildSetClause(data, UPDATABLE_COLUMNS);
    sets.push('updated_at = NOW()');
    values.push(id, petId);
    const res = await this.pool.query(
      `UPDATE "${tenant}".pet_hospitalization SET ${sets.join(', ')}
       WHERE id = $${values.length - 1} AND pet_id = $${values.length}`,
      values,
    );
    return (res.rowCount ?? 0) > 0;
  }

  async discharge(petId: number, id: number, data: DischargePetHospitalizationDto): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[discharge] tenant: ${tenant}, petId: ${petId}, id: ${id}`);
    const res = await this.pool.query(
      `UPDATE "${tenant}".pet_hospitalization
       SET discharged_at = COALESCE($1::timestamp, NOW()), discharge_notes = $2, updated_at = NOW()
       WHERE id = $3 AND pet_id = $4 AND discharged_at IS NULL`,
      [data.dischargedAt ?? null, data.dischargeNotes ?? null, id, petId],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async addControl(hospitalizationId: number, data: CreateHospitalizationControlDto): Promise<void> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[addControl] tenant: ${tenant}, hospitalizationId: ${hospitalizationId}`);
    await this.pool.query(
      `INSERT INTO "${tenant}".pet_hospitalization_control
         (hospitalization_id, recorded_at, temperature_c, heart_rate, resp_rate, notes, user_id,
          spo2, blood_pressure, glucose_mg_dl)
       VALUES ($1, COALESCE($2::timestamp, NOW()), $3, $4, $5, $6, ${sessionUserIdSubquery(tenant, '$7', '$8')},
               $9, $10, $11)`,
      [hospitalizationId, data.recordedAt ?? null, data.temperatureC ?? null, data.heartRate ?? null,
        data.respRate ?? null, data.notes ?? null, this.session.getRut(), this.session.getdv(),
        data.spo2 ?? null, data.bloodPressure ?? null, data.glucoseMgDl ?? null],
    );
  }

  async deleteControl(hospitalizationId: number, controlId: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[deleteControl] tenant: ${tenant}, hospitalizationId: ${hospitalizationId}, id: ${controlId}`);
    const res = await this.pool.query(
      `DELETE FROM "${tenant}".pet_hospitalization_control WHERE id = $1 AND hospitalization_id = $2`,
      [controlId, hospitalizationId],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async addMedication(hospitalizationId: number, data: CreateHospitalizationMedicationDto): Promise<void> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[addMedication] tenant: ${tenant}, hospitalizationId: ${hospitalizationId}`);
    await this.pool.query(
      `INSERT INTO "${tenant}".pet_hospitalization_medication
         (hospitalization_id, drug, dose, route, administered_at, notes, user_id, status)
       VALUES ($1, $2, $3, $4, COALESCE($5::timestamp, NOW()), $6, ${sessionUserIdSubquery(tenant, '$7', '$8')},
               COALESCE($9, 'ADMINISTERED'))`,
      [hospitalizationId, data.drug, data.dose ?? null, data.route ?? null, data.administeredAt ?? null,
        data.notes ?? null, this.session.getRut(), this.session.getdv(), data.status ?? null],
    );
  }

  async deleteMedication(hospitalizationId: number, medicationId: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[deleteMedication] tenant: ${tenant}, hospitalizationId: ${hospitalizationId}, id: ${medicationId}`);
    const res = await this.pool.query(
      `DELETE FROM "${tenant}".pet_hospitalization_medication WHERE id = $1 AND hospitalization_id = $2`,
      [medicationId, hospitalizationId],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async addNote(hospitalizationId: number, data: CreateHospitalizationNoteDto): Promise<void> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[addNote] tenant: ${tenant}, hospitalizationId: ${hospitalizationId}`);
    await this.pool.query(
      `INSERT INTO "${tenant}".pet_hospitalization_note (hospitalization_id, recorded_at, note, user_id)
       VALUES ($1, COALESCE($2::timestamp, NOW()), $3, ${sessionUserIdSubquery(tenant, '$4', '$5')})`,
      [hospitalizationId, data.recordedAt ?? null, data.note, this.session.getRut(), this.session.getdv()],
    );
  }

  async addExam(hospitalizationId: number, data: CreateHospitalizationExamDto): Promise<void> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[addExam] tenant: ${tenant}, hospitalizationId: ${hospitalizationId}`);
    await this.pool.query(
      `INSERT INTO "${tenant}".pet_hospitalization_exam
         (hospitalization_id, name, type, status, result, document_id, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, ${sessionUserIdSubquery(tenant, '$7', '$8')})`,
      [hospitalizationId, data.name, data.type, data.status, data.result ?? null, data.documentId ?? null,
        this.session.getRut(), this.session.getdv()],
    );
  }

  async updateExam(hospitalizationId: number, examId: number, data: UpdateHospitalizationExamDto): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[updateExam] tenant: ${tenant}, hospitalizationId: ${hospitalizationId}, id: ${examId}`);
    const { sets, values } = buildSetClause(data, EXAM_COLUMNS);
    sets.push('updated_at = NOW()');
    values.push(examId, hospitalizationId);
    const res = await this.pool.query(
      `UPDATE "${tenant}".pet_hospitalization_exam SET ${sets.join(', ')}
       WHERE id = $${values.length - 1} AND hospitalization_id = $${values.length}`,
      values,
    );
    return (res.rowCount ?? 0) > 0;
  }

  async documentBelongsToPet(petId: number, documentId: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query(
      `SELECT 1 FROM "${tenant}".pet_document WHERE id = $1 AND pet_id = $2`,
      [documentId, petId],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async listHospitalizations(): Promise<HospitalizationListItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[listHospitalizations] tenant: ${tenant}`);
    const res = await this.pool.query<{
      id: number; pet_id: string; pet_name: string; species: string; breed: string | null;
      sex: 'MALE' | 'FEMALE' | null; owner_name: string; admitted_at: string; discharged_at: string | null;
      reason: string; cage: string | null; clinical_status: HospClinicalStatus | null;
      branch_name: string | null; vet_name: string | null;
    }>(
      `SELECT r.id, r.pet_id, p.name AS pet_name, p.species, p.breed, p.sex,
              TRIM(CONCAT(c.first_name, ' ', c.last_name)) AS owner_name,
              to_char(r.admitted_at,   ${DATETIME_FMT}) AS admitted_at,
              to_char(r.discharged_at, ${DATETIME_FMT}) AS discharged_at,
              r.reason, r.cage, r.clinical_status,
              ${BRANCH_AND_VET_COLUMNS}
       FROM "${tenant}".pet_hospitalization r
       INNER JOIN "${tenant}".pet p ON p.id = r.pet_id
       LEFT JOIN "${tenant}".client c ON c.id = p.client_id
       ${branchAndVetJoins(tenant, '$1')}
       WHERE r.discharged_at IS NULL OR r.discharged_at >= NOW() - make_interval(days => $2)
       ORDER BY (r.discharged_at IS NULL) DESC, (r.clinical_status = 'CRITICAL') DESC NULLS LAST,
                r.admitted_at DESC, r.id DESC`,
      [tenant, RECENT_DISCHARGE_DAYS],
    );
    return res.rows.map((r) => ({
      id: r.id,
      petId: Number(r.pet_id),
      petName: r.pet_name,
      species: r.species,
      breed: r.breed,
      sex: r.sex,
      ownerName: r.owner_name,
      admittedAt: r.admitted_at,
      dischargedAt: r.discharged_at,
      reason: r.reason,
      cage: r.cage,
      clinicalStatus: r.clinical_status,
      branchName: r.branch_name,
      vetName: r.vet_name,
    }));
  }

  async getHospitalizationPetId(id: number): Promise<number | null> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query<{ pet_id: string }>(
      `SELECT pet_id FROM "${tenant}".pet_hospitalization WHERE id = $1`,
      [id],
    );
    return res.rows[0] ? Number(res.rows[0].pet_id) : null;
  }
}
