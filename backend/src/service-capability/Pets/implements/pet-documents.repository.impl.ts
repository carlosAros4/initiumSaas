import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import { IPetDocumentsRepository } from '../types/interfaces/pet-clinical.repository';
import { CreatePetDocumentDto, DocumentType, PetDocumentFile, PetDocumentItem } from '../types/dto/pet-document.dto';
import { DATETIME_FMT, sessionUserIdSubquery, userNameJoin } from './pet-health.sql';

interface DocumentRow {
  id: number;
  pet_id: string;
  consultation_id: number | null;
  hospitalization_id: number | null;
  name: string;
  type: DocumentType;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  uploaded_by_name: string | null;
  created_at: string;
}

@Injectable()
export class PetDocumentsRepositoryImpl implements IPetDocumentsRepository {
  private readonly logger = new Logger(PetDocumentsRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  /** Listado sin el contenido binario. $1 = tenant_id, $2 = pet_id */
  private selectSql(tenant: string, extraWhere = ''): string {
    return `
      SELECT r.id, r.pet_id, r.consultation_id, r.hospitalization_id, r.name, r.type, r.file_name,
             r.mime_type, r.size_bytes, un.name AS uploaded_by_name,
             to_char(r.created_at, ${DATETIME_FMT}) AS created_at
      FROM "${tenant}".pet_document r
      ${userNameJoin(tenant, '$1', 'r.uploaded_by', 'un')}
      WHERE r.pet_id = $2 ${extraWhere}
      ORDER BY r.created_at DESC, r.id DESC`;
  }

  private mapRow = (r: DocumentRow): PetDocumentItem => ({
    id: r.id,
    petId: Number(r.pet_id),
    consultationId: r.consultation_id,
    hospitalizationId: r.hospitalization_id,
    name: r.name,
    type: r.type,
    fileName: r.file_name,
    mimeType: r.mime_type,
    sizeBytes: r.size_bytes,
    uploadedByName: r.uploaded_by_name,
    createdAt: r.created_at,
  });

  async getDocuments(petId: number): Promise<PetDocumentItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getDocuments] tenant: ${tenant}, petId: ${petId}`);
    const res = await this.pool.query<DocumentRow>(this.selectSql(tenant), [tenant, petId]);
    return res.rows.map(this.mapRow);
  }

  async getDocumentById(petId: number, id: number): Promise<PetDocumentItem | null> {
    const { tenant } = this.session.getValidatedSession();
    const res = await this.pool.query<DocumentRow>(this.selectSql(tenant, 'AND r.id = $3'), [tenant, petId, id]);
    return res.rows[0] ? this.mapRow(res.rows[0]) : null;
  }

  async getDocumentFile(petId: number, id: number): Promise<PetDocumentFile | null> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getDocumentFile] tenant: ${tenant}, petId: ${petId}, id: ${id}`);
    const res = await this.pool.query<{ name: string; file_name: string; mime_type: string; content: Buffer }>(
      `SELECT name, file_name, mime_type, content FROM "${tenant}".pet_document WHERE id = $1 AND pet_id = $2`,
      [id, petId],
    );
    const r = res.rows[0];
    return r ? { name: r.name, fileName: r.file_name, mimeType: r.mime_type, content: r.content } : null;
  }

  async createDocument(
    petId: number,
    data: Omit<CreatePetDocumentDto, 'contentBase64'>,
    content: Buffer,
  ): Promise<number> {
    const { tenant, branchId } = this.session.getValidatedSession();
    this.logger.log(`[createDocument] tenant: ${tenant}, petId: ${petId}, size: ${content.length}`);
    const res = await this.pool.query<{ id: number }>(
      `INSERT INTO "${tenant}".pet_document
         (pet_id, consultation_id, hospitalization_id, name, type, file_name, mime_type, size_bytes, content,
          branch_id, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, ${sessionUserIdSubquery(tenant, '$11', '$12')})
       RETURNING id`,
      [petId, data.consultationId ?? null, data.hospitalizationId ?? null, data.name, data.type, data.fileName,
        data.mimeType, content.length, content, branchId,
        this.session.getRut(), this.session.getdv()],
    );
    return res.rows[0].id;
  }

  async deleteDocument(petId: number, id: number): Promise<boolean> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[deleteDocument] tenant: ${tenant}, petId: ${petId}, id: ${id}`);
    const res = await this.pool.query(
      `DELETE FROM "${tenant}".pet_document WHERE id = $1 AND pet_id = $2`,
      [id, petId],
    );
    return (res.rowCount ?? 0) > 0;
  }
}
