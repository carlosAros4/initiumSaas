// ─── Responses ───
export interface ClientItem {
  id: number;
  firstName: string;
  lastName: string | null;
  email: string | null;
  rut: string | null; // formato "cuerpo-dv" ej: "17314335-4"
  phone: string | null;
  address: string | null;
  createdAt: string;
}

export interface ClientResponse {
  message: string;
}

// ─── Requests ───
export interface CreateClientDto {
  firstName: string;
  lastName?: string;
  email?: string;
  rut?: string; // puede venir como "17.314.335-4" o "17314335-4"
  phone?: string;
  address?: string;
}

export interface UpdateClientDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  rut?: string;
  phone?: string;
  address?: string;
}
