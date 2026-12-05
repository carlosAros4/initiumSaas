import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../core/database/database.module';
import { SessionContextService } from '../../../core/providers/user-session';
import {
  IClientsRepository,
  CreateClientData,
  UpdateClientData,
} from '../types/interfaces/clients.repository';
import { ClientItem, ClientResponse } from '../types/dto/client.dto';

@Injectable()
export class ClientsRepositoryImpl implements IClientsRepository {
  private readonly logger = new Logger(ClientsRepositoryImpl.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly session: SessionContextService,
  ) {}

  async getClients(search: string | null): Promise<ClientItem[]> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[getClients] tenant: ${tenant}, search: ${search ?? '—'}`);

    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (search && search.trim().length > 0) {
      const term = `%${search.trim()}%`;
      // También permite buscar por rut sin puntos ni guión
      const rutTerm = `%${search.trim().replace(/[.\-]/g, '')}%`;
      conditions.push(
        `(
          first_name ILIKE $${idx}
          OR last_name ILIKE $${idx}
          OR email ILIKE $${idx}
          OR (first_name || ' ' || COALESCE(last_name, '')) ILIKE $${idx}
          OR rut ILIKE $${idx + 1}
        )`,
      );
      values.push(term, rutTerm);
      idx += 2;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await this.pool.query<{
      id: number;
      first_name: string;
      last_name: string | null;
      email: string | null;
      rut: string | null;
      dv: string | null;
      phone: string | null;
      address: string | null;
      created_at: string;
    }>(
      `SELECT id, first_name, last_name, email, rut, dv, phone, address, created_at
       FROM "${tenant}".client
       ${where}
       ORDER BY first_name ASC, last_name ASC
       LIMIT 100`,
      values,
    );

    return result.rows.map((r) => ({
      id: r.id,
      firstName: r.first_name,
      lastName: r.last_name,
      email: r.email,
      rut: r.rut && r.dv ? `${r.rut}-${r.dv}` : null,
      phone: r.phone,
      address: r.address,
      createdAt: r.created_at,
    }));
  }

  async createClient(data: CreateClientData): Promise<ClientResponse> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[createClient] tenant: ${tenant}, name: ${data.firstName}`);

    await this.pool.query(
      `INSERT INTO "${tenant}".client (first_name, last_name, email, rut, dv, phone, address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [data.firstName, data.lastName, data.email, data.rut, data.dv, data.phone, data.address],
    );

    return { message: 'Cliente creado exitosamente' };
  }

  async updateClient(clientId: number, data: UpdateClientData): Promise<ClientResponse> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[updateClient] tenant: ${tenant}, id: ${clientId}`);

    const sets: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.firstName !== null) { sets.push(`first_name = $${idx++}`); values.push(data.firstName); }
    if (data.lastName !== null) { sets.push(`last_name = $${idx++}`); values.push(data.lastName); }
    if (data.email !== null) { sets.push(`email = $${idx++}`); values.push(data.email); }
    if (data.rut !== null) { sets.push(`rut = $${idx++}`); values.push(data.rut); }
    if (data.dv !== null) { sets.push(`dv = $${idx++}`); values.push(data.dv); }
    if (data.phone !== null) { sets.push(`phone = $${idx++}`); values.push(data.phone); }
    if (data.address !== null) { sets.push(`address = $${idx++}`); values.push(data.address); }

    if (sets.length === 0) return { message: 'Sin cambios' };

    sets.push(`updated_at = NOW()`);
    values.push(clientId);

    await this.pool.query(
      `UPDATE "${tenant}".client SET ${sets.join(', ')} WHERE id = $${idx}`,
      values,
    );

    return { message: 'Cliente actualizado exitosamente' };
  }

  async deleteClient(clientId: number): Promise<ClientResponse> {
    const { tenant } = this.session.getValidatedSession();
    this.logger.log(`[deleteClient] tenant: ${tenant}, id: ${clientId}`);

    await this.pool.query(`DELETE FROM "${tenant}".client WHERE id = $1`, [clientId]);

    return { message: 'Cliente eliminado exitosamente' };
  }
}
