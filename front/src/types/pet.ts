// Tipos de mascota; reflejan los DTO de backend/src/service-capability/Pets/types/dto

export type PetSex = 'MALE' | 'FEMALE';

export interface PetItem {
  id: number;
  clientId: number;
  name: string;
  species: string;
  breed: string | null;
  sex: PetSex | null;
  birthDate: string | null;        // YYYY-MM-DD
  weightKg: number | null;
  color: string | null;
  microchip: string | null;
  nationalRegistry: string | null; // Registro Nacional de Mascotas (Ley 21.020)
  neutered: boolean;
  diet: string | null;
  distinctiveMarks: string | null;
  alertNote: string | null;
  photoUrl: string | null;
  deceasedAt: string | null;       // YYYY-MM-DD
  deceasedReason: string | null;
  createdAt: string;
}

/** Ficha completa (GET pets/:id) */
export interface PetDetail extends PetItem {
  ownerName: string;
  ownerRut: string | null;
  ownerDv: string | null;
  ownerPhone: string | null;
}

/** Campos que se envían en PUT pets/:id (null limpia el valor) */
export type UpdatePetBody = Partial<
  Omit<PetItem, 'id' | 'clientId' | 'photoUrl' | 'createdAt'>
>;

// ─── Vacunas ───
export interface PetVaccine {
  id: number;
  petId: number;
  name: string;
  appliedAt: string;
  nextDueAt: string | null;
  lot: string | null;
  laboratory: string | null;
  notes: string | null;
  branchId: number | null;
  branchName: string | null;
  vetUserId: number | null;
  vetName: string | null;
  createdAt: string;
}

export interface PetVaccineBody {
  name: string;
  appliedAt: string;
  nextDueAt: string | null;
  lot: string | null;
  laboratory: string | null;
  notes: string | null;
}

// ─── Desparasitaciones ───
export type DewormingType = 'INTERNAL' | 'EXTERNAL';

export const DEWORMING_TYPE_LABEL: Record<DewormingType, string> = {
  INTERNAL: 'Interna',
  EXTERNAL: 'Externa',
};

export interface PetDeworming {
  id: number;
  petId: number;
  product: string;
  type: DewormingType;
  dose: string | null;
  weightKg: number | null;
  appliedAt: string;
  nextDueAt: string | null;
  notes: string | null;
  branchId: number | null;
  branchName: string | null;
  vetUserId: number | null;
  vetName: string | null;
  createdAt: string;
}

export interface PetDewormingBody {
  product: string;
  type: DewormingType;
  dose: string | null;
  weightKg: number | null;
  appliedAt: string;
  nextDueAt: string | null;
  notes: string | null;
}
