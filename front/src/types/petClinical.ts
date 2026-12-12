// Historia clínica de la mascota; reflejan los DTO de backend/src/service-capability/Pets/types/dto
// (pet-history, pet-consultation, pet-hospitalization, pet-prescription, pet-document y clinical).

// ─── Enfermedades ───
export type DiseaseStatus = 'ACTIVE' | 'TREATMENT' | 'CHRONIC' | 'RESOLVED';

export const DISEASE_STATUS_LABEL: Record<DiseaseStatus, string> = {
  ACTIVE: 'Activa',
  TREATMENT: 'En tratamiento',
  CHRONIC: 'Crónica',
  RESOLVED: 'Resuelta',
};

export interface PetDisease {
  id: number;
  petId: number;
  name: string;
  diagnosedAt: string;
  status: DiseaseStatus;
  notes: string | null;
  branchName: string | null;
  vetName: string | null;
  createdAt: string;
}

// ─── Alergias ───
export type AllergySeverity = 'MILD' | 'MODERATE' | 'SEVERE';

export const ALLERGY_SEVERITY_LABEL: Record<AllergySeverity, string> = {
  MILD: 'Leve',
  MODERATE: 'Moderada',
  SEVERE: 'Severa',
};

export interface PetAllergy {
  id: number;
  petId: number;
  allergen: string;
  reaction: string | null;
  severity: AllergySeverity;
  notes: string | null;
  vetName: string | null;
  createdAt: string;
}

// ─── Cirugías ───
export interface PetSurgery {
  id: number;
  petId: number;
  name: string;
  performedAt: string;
  surgeon: string | null;
  anesthesia: string | null;
  notes: string | null;
  branchName: string | null;
  vetName: string | null;
  createdAt: string;
}

// ─── Recetas ───
export interface PrescriptionLine {
  drug: string;
  dose: string | null;
  frequency: string | null;
  duration: string | null;
}

export interface PetPrescription {
  id: number;
  petId: number;
  consultationId: number | null;
  hospitalizationId: number | null;
  issuedAt: string;              // YYYY-MM-DDTHH:mm
  diagnosis: string | null;
  notes: string | null;
  branchName: string | null;
  vetName: string | null;
  items: PrescriptionLine[];
}

export interface PetPrescriptionBody {
  consultationId: number | null;
  hospitalizationId: number | null;
  diagnosis: string | null;
  notes: string | null;
  items: PrescriptionLine[];
}

/** Origen desde el que se abre el formulario de receta */
export interface PrescriptionOrigin {
  label: string;
  consultationId?: number;
  hospitalizationId?: number;
  diagnosis?: string | null;
}

// ─── Consultas ───
export type ExamStatus = 'NORMAL' | 'ALTERED' | 'PENDING';

export const EXAM_STATUS_LABEL: Record<ExamStatus, string> = {
  NORMAL: 'Normal',
  ALTERED: 'Alterado',
  PENDING: 'Pendiente',
};

export type ConsultationType = 'GENERAL' | 'CONTROL' | 'EMERGENCY' | 'SPECIALTY';

export const CONSULTATION_TYPE_LABEL: Record<ConsultationType, string> = {
  GENERAL: 'General',
  CONTROL: 'Control',
  EMERGENCY: 'Urgencia',
  SPECIALTY: 'Especialidad',
};

export type ConsultationStatus = 'IN_PROGRESS' | 'FINISHED';

export const CONSULTATION_STATUS_LABEL: Record<ConsultationStatus, string> = {
  IN_PROGRESS: 'En curso',
  FINISHED: 'Finalizada',
};

export interface ConsultationExam {
  id?: number;
  name: string;
  result: string | null;
  status: ExamStatus;
}

export interface PetConsultation {
  id: number;
  petId: number;
  consultedAt: string;           // YYYY-MM-DDTHH:mm
  type: ConsultationType;
  status: ConsultationStatus;
  finishedAt: string | null;
  reason: string;                // '' mientras una consulta en curso no tiene motivo
  anamnesis: string | null;
  temperatureC: number | null;
  heartRate: number | null;
  respRate: number | null;
  weightKg: number | null;
  bodyCondition: string | null;
  physicalExam: string | null;
  diagnosis: string | null;
  differentials: string | null;
  treatment: string | null;
  prognosis: string | null;
  nextControlAt: string | null;  // YYYY-MM-DD
  branchName: string | null;
  vetName: string | null;
  exams: ConsultationExam[];
  prescriptions: PetPrescription[];
  createdAt: string;
}

export interface PetConsultationBody {
  consultedAt: string | null;
  reason: string;
  anamnesis: string | null;
  temperatureC: number | null;
  heartRate: number | null;
  respRate: number | null;
  weightKg: number | null;
  physicalExam: string | null;
  diagnosis: string | null;
  treatment: string | null;
  prognosis: string | null;
  exams: ConsultationExam[];
  type?: ConsultationType;
  bodyCondition?: string | null;
  differentials?: string | null;
  nextControlAt?: string | null;
}

// ─── Hospitalizaciones ───
/** null = en observación ("En curso") */
export type HospClinicalStatus = 'STABLE' | 'CRITICAL';

export const HOSP_CLINICAL_STATUS_LABEL: Record<HospClinicalStatus, string> = {
  STABLE: 'Estable',
  CRITICAL: 'Crítico',
};

export type MedicationStatus = 'ADMINISTERED' | 'PENDING' | 'SUSPENDED';

export const MEDICATION_STATUS_LABEL: Record<MedicationStatus, string> = {
  ADMINISTERED: 'Administrado',
  PENDING: 'Pendiente',
  SUSPENDED: 'Suspendido',
};

export type HospExamType = 'LAB' | 'IMAGING' | 'OTHER';

export const HOSP_EXAM_TYPE_LABEL: Record<HospExamType, string> = {
  LAB: 'Laboratorio',
  IMAGING: 'Imagenología',
  OTHER: 'Otro',
};

export type HospExamStatus = 'REQUESTED' | 'IN_PROGRESS' | 'READY';

export const HOSP_EXAM_STATUS_LABEL: Record<HospExamStatus, string> = {
  REQUESTED: 'Solicitado',
  IN_PROGRESS: 'En proceso',
  READY: 'Listo',
};

export interface HospitalizationControl {
  id: number;
  recordedAt: string;
  temperatureC: number | null;
  heartRate: number | null;
  respRate: number | null;
  spo2: number | null;
  bloodPressure: string | null;
  glucoseMgDl: number | null;
  notes: string | null;
  userName: string | null;
}

export interface HospitalizationMedication {
  id: number;
  drug: string;
  dose: string | null;
  route: string | null;
  administeredAt: string;
  status: MedicationStatus;
  notes: string | null;
  userName: string | null;
}

export interface HospitalizationNote {
  id: number;
  recordedAt: string;
  note: string;
  userName: string | null;
}

export interface HospitalizationExam {
  id: number;
  name: string;
  type: HospExamType;
  status: HospExamStatus;
  result: string | null;
  requestedAt: string;
  documentId: number | null;
  documentFileName: string | null;
  userName: string | null;
}

export interface PetHospitalization {
  id: number;
  petId: number;
  admittedAt: string;            // YYYY-MM-DDTHH:mm
  dischargedAt: string | null;
  reason: string;
  diagnosis: string | null;
  plan: string | null;
  cage: string | null;
  diet: string | null;
  clinicalStatus: HospClinicalStatus | null;
  dischargeNotes: string | null;
  branchName: string | null;
  vetName: string | null;
  controls: HospitalizationControl[];
  medications: HospitalizationMedication[];
  notes: HospitalizationNote[];
  exams: HospitalizationExam[];
  prescriptions: PetPrescription[];
  createdAt: string;
}

export interface PetHospitalizationBody {
  admittedAt: string | null;
  reason: string;
  diagnosis: string | null;
  plan: string | null;
  cage: string | null;
  diet?: string | null;
  clinicalStatus?: HospClinicalStatus | null;
}

// ─── Documentos ───
export type DocumentType = 'EXAM' | 'IMAGE' | 'REPORT' | 'CONSENT' | 'PRESCRIPTION' | 'OTHER';

export const DOCUMENT_TYPE_LABEL: Record<DocumentType, string> = {
  EXAM: 'Examen',
  IMAGE: 'Imagen',
  REPORT: 'Informe',
  CONSENT: 'Consentimiento',
  PRESCRIPTION: 'Receta',
  OTHER: 'Otro',
};

export interface PetDocument {
  id: number;
  petId: number;
  consultationId: number | null;
  hospitalizationId: number | null;
  name: string;
  type: DocumentType;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByName: string | null;
  createdAt: string;             // YYYY-MM-DDTHH:mm
}

export interface PetDocumentBody {
  name: string;
  type: DocumentType;
  fileName: string;
  mimeType: string;
  contentBase64: string;
  consultationId: number | null;
  hospitalizationId: number | null;
}

/** Mismos límites que el backend (pet-document.dto.ts) */
export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const ALLOWED_DOCUMENT_MIME = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
];

// ─── Vistas globales (páginas "Consultas médicas" y "Hospitalización") ───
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
  consultedAt: string;
  type: ConsultationType;
  status: ConsultationStatus;
  reason: string;
  branchName: string | null;
  vetName: string | null;
  /** true si la consulta la atiende el usuario de la sesión */
  mine: boolean;
}

export interface ConsultationDetail extends PetConsultation {
  patient: ClinicalPatient;
}

export interface HospitalizationListItem {
  id: number;
  petId: number;
  petName: string;
  species: string;
  breed: string | null;
  sex: 'MALE' | 'FEMALE' | null;
  ownerName: string;
  admittedAt: string;
  dischargedAt: string | null;
  reason: string;
  cage: string | null;
  clinicalStatus: HospClinicalStatus | null;
  branchName: string | null;
  vetName: string | null;
}

export interface HospitalizationDetail extends PetHospitalization {
  patient: ClinicalPatient;
}

/** Estado que se muestra en tableros: Alta / Crítico / Estable / En curso */
export type HospBoardStatus = 'DISCHARGED' | HospClinicalStatus | 'OBSERVATION';

export const HOSP_BOARD_STATUS_LABEL: Record<HospBoardStatus, string> = {
  DISCHARGED: 'Alta',
  CRITICAL: 'Crítico',
  STABLE: 'Estable',
  OBSERVATION: 'En curso',
};

export function hospBoardStatus(h: { dischargedAt: string | null; clinicalStatus: HospClinicalStatus | null }): HospBoardStatus {
  if (h.dischargedAt) return 'DISCHARGED';
  return h.clinicalStatus ?? 'OBSERVATION';
}

export const SEX_LABEL: Record<'MALE' | 'FEMALE', string> = { MALE: 'Macho', FEMALE: 'Hembra' };
