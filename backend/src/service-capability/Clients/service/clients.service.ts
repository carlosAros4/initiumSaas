import { Inject, Injectable, Logger, BadRequestException } from '@nestjs/common';
import {
  IClientsRepository,
  CLIENTS_REPOSITORY,
} from '../types/interfaces/clients.repository';
import { ClientItem, ClientResponse, CreateClientDto, UpdateClientDto } from '../types/dto/client.dto';
import { splitRut } from 'src/core/utils/rut.utils';

@Injectable()
export class ClientsService {
  private readonly logger = new Logger(ClientsService.name);

  constructor(
    @Inject(CLIENTS_REPOSITORY) private readonly repository: IClientsRepository,
  ) {}

  /** Separa un RUT completo en cuerpo y dv. Devuelve nulls si viene vacío. */
  private parseRut(rut?: string): { rut: string | null; dv: string | null } {
    if (!rut || !rut.trim()) return { rut: null, dv: null };
    try {
      const { cuerpo, dv } = splitRut(rut.trim());
      return { rut: cuerpo, dv };
    } catch {
      throw new BadRequestException('El RUT tiene un formato inválido (use cuerpo-dv)');
    }
  }

  async getClients(search?: string): Promise<ClientItem[]> {
    this.logger.log(`[getClients] search: ${search ?? '—'}`);
    return this.repository.getClients(search?.trim() || null);
  }

  async createClient(dto: CreateClientDto): Promise<ClientResponse> {
    this.logger.log(`[createClient] name: ${dto.firstName}`);

    if (!dto.firstName || dto.firstName.trim().length < 2) {
      throw new BadRequestException('El nombre debe tener al menos 2 caracteres');
    }

    const { rut, dv } = this.parseRut(dto.rut);

    return this.repository.createClient({
      firstName: dto.firstName.trim(),
      lastName: dto.lastName?.trim() || null,
      email: dto.email?.trim() || null,
      rut,
      dv,
      phone: dto.phone?.trim() || null,
      address: dto.address?.trim() || null,
    });
  }

  async updateClient(clientId: number, dto: UpdateClientDto): Promise<ClientResponse> {
    this.logger.log(`[updateClient] id: ${clientId}`);

    if (dto.firstName !== undefined && dto.firstName.trim().length < 2) {
      throw new BadRequestException('El nombre debe tener al menos 2 caracteres');
    }

    const rutParts = dto.rut !== undefined ? this.parseRut(dto.rut) : { rut: null, dv: null };

    return this.repository.updateClient(clientId, {
      firstName: dto.firstName !== undefined ? dto.firstName.trim() : null,
      lastName: dto.lastName !== undefined ? (dto.lastName.trim() || null) : null,
      email: dto.email !== undefined ? (dto.email.trim() || null) : null,
      rut: dto.rut !== undefined ? rutParts.rut : null,
      dv: dto.rut !== undefined ? rutParts.dv : null,
      phone: dto.phone !== undefined ? (dto.phone.trim() || null) : null,
      address: dto.address !== undefined ? (dto.address.trim() || null) : null,
    });
  }

  async deleteClient(clientId: number): Promise<ClientResponse> {
    this.logger.log(`[deleteClient] id: ${clientId}`);
    return this.repository.deleteClient(clientId);
  }
}
