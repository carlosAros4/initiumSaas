import {
  CreatePetAllergyDto,
  CreatePetDiseaseDto,
  CreatePetSurgeryDto,
  PetAllergyItem,
  PetDiseaseItem,
  PetSurgeryItem,
  UpdatePetAllergyDto,
  UpdatePetDiseaseDto,
  UpdatePetSurgeryDto,
} from '../dto/pet-history.dto';
import {
  ConsultationType,
  CreatePetConsultationDto,
  PetConsultationItem,
  UpdatePetConsultationDto,
} from '../dto/pet-consultation.dto';
import {
  CreateHospitalizationControlDto,
  CreateHospitalizationExamDto,
  CreateHospitalizationMedicationDto,
  CreateHospitalizationNoteDto,
  CreatePetHospitalizationDto,
  DischargePetHospitalizationDto,
  HospitalizationListItem,
  PetHospitalizationItem,
  UpdateHospitalizationExamDto,
  UpdatePetHospitalizationDto,
} from '../dto/pet-hospitalization.dto';
import { ConsultationListItem } from '../dto/clinical.dto';
import { CreatePetPrescriptionDto, PetPrescriptionItem } from '../dto/pet-prescription.dto';
import { CreatePetDocumentDto, PetDocumentFile, PetDocumentItem } from '../dto/pet-document.dto';

export const PET_HISTORY_REPOSITORY = 'PET_HISTORY_REPOSITORY';
export const PET_CONSULTATIONS_REPOSITORY = 'PET_CONSULTATIONS_REPOSITORY';
export const PET_HOSPITALIZATIONS_REPOSITORY = 'PET_HOSPITALIZATIONS_REPOSITORY';
export const PET_PRESCRIPTIONS_REPOSITORY = 'PET_PRESCRIPTIONS_REPOSITORY';
export const PET_DOCUMENTS_REPOSITORY = 'PET_DOCUMENTS_REPOSITORY';

/** Enfermedades, alergias y cirugías. Los update/delete devuelven false si no existe para esa mascota. */
export interface IPetHistoryRepository {
  getDiseases(petId: number): Promise<PetDiseaseItem[]>;
  getDiseaseById(petId: number, id: number): Promise<PetDiseaseItem | null>;
  createDisease(petId: number, data: CreatePetDiseaseDto): Promise<number>;
  updateDisease(petId: number, id: number, data: UpdatePetDiseaseDto): Promise<boolean>;
  deleteDisease(petId: number, id: number): Promise<boolean>;

  getAllergies(petId: number): Promise<PetAllergyItem[]>;
  getAllergyById(petId: number, id: number): Promise<PetAllergyItem | null>;
  createAllergy(petId: number, data: CreatePetAllergyDto): Promise<number>;
  updateAllergy(petId: number, id: number, data: UpdatePetAllergyDto): Promise<boolean>;
  deleteAllergy(petId: number, id: number): Promise<boolean>;

  getSurgeries(petId: number): Promise<PetSurgeryItem[]>;
  getSurgeryById(petId: number, id: number): Promise<PetSurgeryItem | null>;
  createSurgery(petId: number, data: CreatePetSurgeryDto): Promise<number>;
  updateSurgery(petId: number, id: number, data: UpdatePetSurgeryDto): Promise<boolean>;
  deleteSurgery(petId: number, id: number): Promise<boolean>;
}

export interface IPetConsultationsRepository {
  getConsultations(petId: number): Promise<PetConsultationItem[]>;
  getConsultationById(petId: number, id: number): Promise<PetConsultationItem | null>;
  /** Crea la consulta y sus exámenes; si trae peso, actualiza el peso de la ficha */
  createConsultation(petId: number, data: CreatePetConsultationDto): Promise<number>;
  updateConsultation(petId: number, id: number, data: UpdatePetConsultationDto): Promise<boolean>;
  /** Listado global: en curso + últimos 90 días, todas las mascotas del tenant */
  listConsultations(): Promise<ConsultationListItem[]>;
  getConsultationPetId(id: number): Promise<number | null>;
  /** Abre una consulta EN CURSO sin motivo (sucursal y veterinario de la sesión) */
  startConsultation(petId: number, type: ConsultationType): Promise<number>;
  /** false si no existe o ya estaba finalizada */
  finishConsultation(petId: number, id: number): Promise<boolean>;
}

export interface IPetHospitalizationsRepository {
  getHospitalizations(petId: number): Promise<PetHospitalizationItem[]>;
  getHospitalizationById(petId: number, id: number): Promise<PetHospitalizationItem | null>;
  hasActiveHospitalization(petId: number): Promise<boolean>;
  createHospitalization(petId: number, data: CreatePetHospitalizationDto): Promise<number>;
  updateHospitalization(petId: number, id: number, data: UpdatePetHospitalizationDto): Promise<boolean>;
  discharge(petId: number, id: number, data: DischargePetHospitalizationDto): Promise<boolean>;
  addControl(hospitalizationId: number, data: CreateHospitalizationControlDto): Promise<void>;
  deleteControl(hospitalizationId: number, controlId: number): Promise<boolean>;
  addMedication(hospitalizationId: number, data: CreateHospitalizationMedicationDto): Promise<void>;
  deleteMedication(hospitalizationId: number, medicationId: number): Promise<boolean>;
  addNote(hospitalizationId: number, data: CreateHospitalizationNoteDto): Promise<void>;
  addExam(hospitalizationId: number, data: CreateHospitalizationExamDto): Promise<void>;
  updateExam(hospitalizationId: number, examId: number, data: UpdateHospitalizationExamDto): Promise<boolean>;
  documentBelongsToPet(petId: number, documentId: number): Promise<boolean>;
  /** Listado global: en curso + altas de los últimos 30 días, todas las mascotas del tenant */
  listHospitalizations(): Promise<HospitalizationListItem[]>;
  getHospitalizationPetId(id: number): Promise<number | null>;
}

/** Datos para renderizar el PDF de la receta */
export interface PrescriptionPdfData {
  prescription: PetPrescriptionItem;
  vet: { firstName: string; lastName: string; rut: string; dv: string; email: string | null } | null;
  signature: { professionalRegistry: string | null; specialty: string | null; signatureImage: string | null; rcmv: number | null } | null;
}

export interface IPetPrescriptionsRepository {
  getPrescriptions(petId: number): Promise<PetPrescriptionItem[]>;
  getPrescriptionById(petId: number, id: number): Promise<PetPrescriptionItem | null>;
  createPrescription(petId: number, data: CreatePetPrescriptionDto): Promise<number>;
  getPdfData(petId: number, id: number): Promise<PrescriptionPdfData | null>;
  /** true si la consulta pertenece a la mascota */
  consultationBelongsToPet(petId: number, consultationId: number): Promise<boolean>;
  /** true si la hospitalización pertenece a la mascota */
  hospitalizationBelongsToPet(petId: number, hospitalizationId: number): Promise<boolean>;
}

export interface IPetDocumentsRepository {
  getDocuments(petId: number): Promise<PetDocumentItem[]>;
  getDocumentById(petId: number, id: number): Promise<PetDocumentItem | null>;
  getDocumentFile(petId: number, id: number): Promise<PetDocumentFile | null>;
  createDocument(petId: number, data: Omit<CreatePetDocumentDto, 'contentBase64'>, content: Buffer): Promise<number>;
  deleteDocument(petId: number, id: number): Promise<boolean>;
}
