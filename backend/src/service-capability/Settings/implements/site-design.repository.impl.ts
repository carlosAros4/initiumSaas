import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import { ISiteDesignRepository } from '../types/interfaces/site-design.repository';
import { SavedPalette, SiteDesignData } from '../types/dto/site-design.dto';
import { SiteDesignColors } from '../utils/site-design-presets';

@Injectable()
export class SiteDesignRepositoryImpl implements ISiteDesignRepository {
  private readonly logger = new Logger(SiteDesignRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  async getSiteDesign(): Promise<SiteDesignData | null> {
    const tenant = this.session.getTenant();
    this.logger.log(`[getSiteDesign] tenant: ${tenant}`);

    const result = await this.pool.query<SiteDesignData>(
      `SELECT preset, colors
       FROM "${tenant}".site_design
       WHERE id = 1`,
    );
    return result.rows[0] ?? null;
  }

  async upsertSiteDesign(data: SiteDesignData): Promise<void> {
    const tenant = this.session.getTenant();
    this.logger.log(`[upsertSiteDesign] tenant: ${tenant} — preset: ${data.preset}`);

    await this.pool.query(
      `INSERT INTO "${tenant}".site_design (id, preset, colors)
       VALUES (1, $1, $2::jsonb)
       ON CONFLICT (id) DO UPDATE
         SET preset = EXCLUDED.preset,
             colors = EXCLUDED.colors,
             updated_at = NOW()`,
      [data.preset, JSON.stringify(data.colors)],
    );
  }

  async listPalettes(): Promise<SavedPalette[]> {
    const tenant = this.session.getTenant();
    this.logger.log(`[listPalettes] tenant: ${tenant}`);
    const result = await this.pool.query<SavedPalette>(
      `SELECT id, name, colors
       FROM "${tenant}".site_design_palette
       ORDER BY lower(name)`,
    );
    return result.rows;
  }

  async countPalettes(): Promise<number> {
    const tenant = this.session.getTenant();
    const result = await this.pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total FROM "${tenant}".site_design_palette`,
    );
    return Number(result.rows[0].total);
  }

  async createPalette(name: string, colors: SiteDesignColors): Promise<SavedPalette> {
    const tenant = this.session.getTenant();
    this.logger.log(`[createPalette] tenant: ${tenant} — name: ${name}`);
    const result = await this.pool.query<SavedPalette>(
      `INSERT INTO "${tenant}".site_design_palette (name, colors)
       VALUES ($1, $2::jsonb)
       RETURNING id, name, colors`,
      [name, JSON.stringify(colors)],
    );
    return result.rows[0];
  }

  async updatePalette(id: number, name: string, colors: SiteDesignColors): Promise<SavedPalette | null> {
    const tenant = this.session.getTenant();
    this.logger.log(`[updatePalette] tenant: ${tenant} — id: ${id}`);
    const result = await this.pool.query<SavedPalette>(
      `UPDATE "${tenant}".site_design_palette
       SET name = $2, colors = $3::jsonb, updated_at = NOW()
       WHERE id = $1
       RETURNING id, name, colors`,
      [id, name, JSON.stringify(colors)],
    );
    return result.rows[0] ?? null;
  }

  async deletePalette(id: number): Promise<boolean> {
    const tenant = this.session.getTenant();
    this.logger.log(`[deletePalette] tenant: ${tenant} — id: ${id}`);
    const result = await this.pool.query(
      `DELETE FROM "${tenant}".site_design_palette WHERE id = $1`,
      [id],
    );
    return (result.rowCount ?? 0) > 0;
  }
}
