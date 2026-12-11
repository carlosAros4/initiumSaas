import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import {
  IWhatsAppConfigRepository,
  UpsertWhatsAppConfigData,
  WhatsAppConfigRow,
} from '../types/interfaces/whatsapp-config.repository';

@Injectable()
export class WhatsAppConfigRepositoryImpl implements IWhatsAppConfigRepository {
  private readonly logger = new Logger(WhatsAppConfigRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  async getConfig(): Promise<WhatsAppConfigRow | null> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getConfig] tenant: ${tenant}`);
    const res = await this.pool.query<{
      api_version: string; phone_number_id: string; token_hint: string; active: boolean; updated_at: string;
    }>(
      `SELECT api_version, phone_number_id, token_hint, active,
              to_char(updated_at, 'YYYY-MM-DD"T"HH24:MI') AS updated_at
       FROM "${tenant}".whatsapp_config
       WHERE id = 1`,
    );
    const r = res.rows[0];
    if (!r) return null;
    return {
      apiVersion: r.api_version,
      phoneNumberId: r.phone_number_id,
      tokenHint: r.token_hint,
      active: r.active,
      updatedAt: r.updated_at,
    };
  }

  async upsertConfig(data: UpsertWhatsAppConfigData): Promise<void> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[upsertConfig] tenant: ${tenant}, tokenChanged: ${data.tokenEncrypted !== null}`);
    const userId = `(SELECT id FROM "${tenant}".users WHERE rut = $4 AND dv = $5 LIMIT 1)`;
    const base = [data.apiVersion, data.phoneNumberId, data.active, this.session.getRut(), this.session.getdv()];

    // Sin token nuevo se conserva el guardado. Va como UPDATE y no como upsert: en un
    // INSERT ... ON CONFLICT, PostgreSQL valida el NOT NULL del token antes del conflicto.
    if (data.tokenEncrypted === null || data.tokenHint === null) {
      await this.pool.query(
        `UPDATE "${tenant}".whatsapp_config
         SET api_version = $1, phone_number_id = $2, active = $3, updated_by = ${userId}, updated_at = NOW()
         WHERE id = 1`,
        base,
      );
      return;
    }

    await this.pool.query(
      `INSERT INTO "${tenant}".whatsapp_config
         (id, api_version, phone_number_id, active, updated_by, token_encrypted, token_hint)
       VALUES (1, $1, $2, $3, ${userId}, $6, $7)
       ON CONFLICT (id) DO UPDATE
         SET api_version     = EXCLUDED.api_version,
             phone_number_id = EXCLUDED.phone_number_id,
             token_encrypted = EXCLUDED.token_encrypted,
             token_hint      = EXCLUDED.token_hint,
             active          = EXCLUDED.active,
             updated_by      = EXCLUDED.updated_by,
             updated_at      = NOW()`,
      [...base, data.tokenEncrypted, data.tokenHint],
    );
  }
}
