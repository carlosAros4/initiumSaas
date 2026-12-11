import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import { IPetPrescriptionsRepository, PrescriptionPdfData } from '../types/interfaces/pet-clinical.repository';
import { CreatePetPrescriptionDto, PetPrescriptionItem, PrescriptionLine } from '../types/dto/pet-prescription.dto';
import { BRANCH_AND_VET_COLUMNS, DATETIME_FMT, branchAndVetJoins, sessionUserIdSubquery } from './pet-health.sql';

interface PrescriptionRow {
  id: number;
  pet_id: string;
  consultation_id: number | null;
  hospitalization_id: number | null;
  issued_at: string;
  diagnosis: string | null;
  notes: string | null;
  branch_name: string | null;
  vet_name: string | null;
  items: PrescriptionLine[];
}

/**
 * Consulta de recetas reutilizable (también la usan consultas y hospitalizaciones).
 * $1 = tenant_id (filtro de CONFIG_MAIN), $2 = pet_id; `extraWhere` puede usar $3…
 */
export async function queryPrescriptions(
  pool: Pool,
  tenant: string,
  params: unknown[],
  extraWhere = '',
): Promise<PetPrescriptionItem[]> {
  const res = await pool.query<PrescriptionRow>(
    `SELECT r.id, r.pet_id, r.consultation_id, r.hospitalization_id,
            to_char(r.issued_at, ${DATETIME_FMT}) AS issued_at,
            r.diagnosis, r.notes, ${BRANCH_AND_VET_COLUMNS},
            COALESCE((
              SELECT json_agg(json_build_object(
                       'drug', i.drug, 'dose', i.dose, 'frequency', i.frequency, 'duration', i.duration)
                     ORDER BY i.position, i.id)
              FROM "${tenant}".pet_prescription_item i
              WHERE i.prescription_id = r.id
            ), '[]'::json) AS items
     FROM "${tenant}".pet_prescription r
     ${branchAndVetJoins(tenant, '$1')}
     WHERE r.pet_id = $2 ${extraWhere}
     ORDER BY r.issued_at DESC, r.id DESC`,
    params,
  );
  return res.rows.map((r) => ({
    id: r.id,
    petId: Number(r.pet_id),
    consultationId: r.consultation_id,
    hospitalizationId: r.hospitalization_id,
    issuedAt: r.issued_at,
    diagnosis: r.diagnosis,
    notes: r.notes,
    branchName: r.branch_name,
    vetName: r.vet_name,
    items: r.items,
  }));
}

@Injectable()
export class PetPrescriptionsRepositoryImpl implements IPetPrescriptionsRepository {
  private readonly logger = new Logger(PetPrescriptionsRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  async getPrescriptions(petId: number): Promise<PetPrescriptionItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getPrescriptions] tenant: ${tenant}, petId: ${petId}`);
    return queryPrescriptions(this.pool, tenant, [tenant, petId]);
  }

  async getPrescriptionById(petId: number, id: number): Promise<PetPrescriptionItem | null> {
    const { tenant } = this.session.getValidatedSession();
    const rows = await queryPrescriptions(this.pool, tenant, [tenant, petId, id], 'AND r.id = $3');
    return rows[0] ?? null;
  }

  async createPrescription(petId: number, data: CreatePetPrescriptionDto): Promise<number> {
    const { tenant, branchId } = this.session.getValidatedSession();
    this.logger.log(`[createPrescription] tenant: ${tenant}, petId: ${petId}, items: ${data.items.length}`);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query<{ id: number }>(
        `INSERT INTO "${tenant}".pet_prescription
           (pet_id, consultation_id, hospitalization_id, diagnosis, notes, branch_id, vet_user_id)
         VALUES ($1, $2, $3, $4, $5, $6, ${sessionUserIdSubquery(tenant, '$7', '$8')})
         RETURNING id`,
        [petId, data.consultationId ?? null, data.hospitalizationId ?? null, data.diagnosis ?? null,
          data.notes ?? null, branchId, this.session.getRut(), this.session.getdv()],
      );
      const id = res.rows[0].id;

      for (const [position, it] of data.items.entries()) {
        await client.query(
          `INSERT INTO "${tenant}".pet_prescription_item (prescription_id, position, drug, dose, frequency, duration)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [id, position, it.drug, it.dose ?? null, it.frequency ?? null, it.duration ?? null],
        );
      }
      await client.query('COMMIT');
      return id;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getPdfData(petId: number, id: number): Promise<PrescriptionPdfData | null> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getPdfData] tenant: ${tenant}, petId: ${petId}, id: ${id}`);

    const prescription = await this.getPrescriptionById(petId, id);
    if (!prescription) return null;

    // Veterinario que emitió la receta (CONFIG_MAIN filtrado por la empresa de la sesión) y su firma
    const vetRes = await this.pool.query<{
      first_name: string; last_name: string | null; rut: string; dv: string; email: string | null;
      professional_registry: string | null; specialty: string | null; signature_image: string | null; rcmv: number | null;
      has_signature: boolean;
    }>(
      `SELECT cu.first_name, cu.last_name, tu.rut, tu.dv, cu.email,
              ds.professional_registry, ds.specialty, ds.signature_image, ds.rcmv,
              (ds.id IS NOT NULL) AS has_signature
       FROM "${tenant}".pet_prescription r
       INNER JOIN "${tenant}".users tu ON tu.id = r.vet_user_id
       INNER JOIN "CONFIG_MAIN".users cu ON cu.rut = tu.rut AND cu.dv = tu.dv
       INNER JOIN "CONFIG_MAIN".user_company uc ON uc.user_id = cu.id
       INNER JOIN "CONFIG_MAIN".company c ON c.id = uc.company_id AND c.tenant_id = $1
       LEFT JOIN "${tenant}".doctor_signature ds ON ds.rut = tu.rut
       WHERE r.id = $2 AND r.pet_id = $3
       LIMIT 1`,
      [tenant, id, petId],
    );
    const v = vetRes.rows[0];

    return {
      prescription,
      vet: v ? { firstName: v.first_name, lastName: v.last_name ?? '', rut: v.rut, dv: v.dv, email: v.email } : null,
      signature: v?.has_signature
        ? {
            professionalRegistry: v.professional_registry,
            specialty: v.specialty,
            signatureImage: v.signature_image,
            rcmv: v.rcmv,
          }
        : null,
    };
  }

  async consultationBelongsToPet(petId: number, consultationId: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query(
      `SELECT 1 FROM "${tenant}".pet_consultation WHERE id = $1 AND pet_id = $2`,
      [consultationId, petId],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async hospitalizationBelongsToPet(petId: number, hospitalizationId: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query(
      `SELECT 1 FROM "${tenant}".pet_hospitalization WHERE id = $1 AND pet_id = $2`,
      [hospitalizationId, petId],
    );
    return (res.rowCount ?? 0) > 0;
  }
}
