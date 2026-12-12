/**
 * Respuestas de las vistas globales de la clínica (páginas "Consultas médicas" y
 * "Hospitalización"), que muestran registros de todas las mascotas del tenant.
 */
import { ConsultationStatus, ConsultationType, PetConsultationItem } from './pet-consultation.dto';
import { PetHospitalizationItem } from './pet-hospitalization.dto';

/** Datos del paciente que acompañan a una consulta u hospitalización */
export interface ClinicalPatient {
  petId: number;
  name: string;
  species: string;
  breed: string | null;
  sex: 'MALE' | 'FEMALE' | null;
  weightKg: number | null;
  deceasedAt: string | null;
  ownerName: string;
}

export interface ConsultationListItem {
  id: number;
  petId: number;
  petName: string;
  species: string;
  ownerName: string;
  consultedAt: string;          // YYYY-MM-DDTHH:mm
  type: ConsultationType;
  status: ConsultationStatus;
  reason: string;
  branchName: string | null;
  vetName: string | null;
  /** true si la consulta la atiende el usuario de la sesión */
  mine: boolean;
}

export interface ConsultationDetail extends PetConsultationItem {
  patient: ClinicalPatient;
}

export interface HospitalizationDetail extends PetHospitalizationItem {
  patient: ClinicalPatient;
}
