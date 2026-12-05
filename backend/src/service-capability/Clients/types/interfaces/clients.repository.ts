import { ClientItem, ClientResponse } from '../dto/client.dto';

export const CLIENTS_REPOSITORY = 'CLIENTS_REPOSITORY';

export interface CreateClientData {
  firstName: string;
  lastName: string | null;
  email: string | null;
  rut: string | null;
  dv: string | null;
  phone: string | null;
  address: string | null;
}

export interface UpdateClientData {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  rut: string | null;
  dv: string | null;
  phone: string | null;
  address: string | null;
}

export interface IClientsRepository {
  getClients(search: string | null): Promise<ClientItem[]>;
  createClient(data: CreateClientData): Promise<ClientResponse>;
  updateClient(clientId: number, data: UpdateClientData): Promise<ClientResponse>;
  deleteClient(clientId: number): Promise<ClientResponse>;
}
