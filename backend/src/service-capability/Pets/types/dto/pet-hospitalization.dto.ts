import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { VitalsDto } from './pet-consultation.dto';
import { PetPrescriptionItem } from './pet-prescription.dto';

/** Estado clínico de una hospitalización en curso. null = en observación ("En curso") */
export const HOSP_CLINICAL_STATUSES = ['STABLE', 'CRITICAL'] as const;
export type HospClinicalStatus = (typeof HOSP_CLINICAL_STATUSES)[number];

export const MEDICATION_STATUSES = ['ADMINISTERED', 'PENDING', 'SUSPENDED'] as const;
export type MedicationStatus = (typeof MEDICATION_STATUSES)[number];

export const HOSP_EXAM_TYPES = ['LAB', 'IMAGING', 'OTHER'] as const;
export type HospExamType = (typeof HOSP_EXAM_TYPES)[number];

export const HOSP_EXAM_STATUSES = ['REQUESTED', 'IN_PROGRESS', 'READY'] as const;
export type HospExamStatus = (typeof HOSP_EXAM_STATUSES)[number];

// ─── Responses ───
export interface HospitalizationControlItem {
  id: number;
  recordedAt: string;           // YYYY-MM-DDTHH:mm
  temperatureC: number | null;
  heartRate: number | null;
  respRate: number | null;
  spo2: number | null;
  bloodPressure: string | null;
  glucoseMgDl: number | null;
  notes: string | null;
  userName: string | null;
}

export interface HospitalizationMedicationItem {
  id: number;
  drug: string;
  dose: string | null;
  route: string | null;
  administeredAt: string;       // YYYY-MM-DDTHH:mm
  status: MedicationStatus;
  notes: string | null;
  userName: string | null;
}

export interface HospitalizationNoteItem {
  id: number;
  recordedAt: string;           // YYYY-MM-DDTHH:mm
  note: string;
  userName: string | null;
}

export interface HospitalizationExamItem {
  id: number;
  name: string;
  type: HospExamType;
  status: HospExamStatus;
  result: string | null;
  requestedAt: string;          // YYYY-MM-DDTHH:mm
  documentId: number | null;
  documentFileName: string | null;
  userName: string | null;
}

export interface PetHospitalizationItem {
  id: number;
  petId: number;
  admittedAt: string;           // YYYY-MM-DDTHH:mm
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
  controls: HospitalizationControlItem[];
  medications: HospitalizationMedicationItem[];
  notes: HospitalizationNoteItem[];
  exams: HospitalizationExamItem[];
  prescriptions: PetPrescriptionItem[];
  createdAt: string;
}

// ─── Requests ───
export class CreatePetHospitalizationDto {
  @ApiPropertyOptional({ example: '2026-11-19T10:30', description: 'Por defecto: ahora' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de ingreso no es válida' })
  admittedAt?: string | null;

  @ApiProperty({ example: 'Gastroenteritis aguda' })
  @IsString()
  @IsNotEmpty({ message: 'El motivo de hospitalización es obligatorio' })
  @MaxLength(255)
  reason: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  diagnosis?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  plan?: string | null;

  @ApiPropertyOptional({ example: 'Box 3' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  cage?: string | null;

  @ApiPropertyOptional({ example: 'Dieta blanda, agua a voluntad' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  diet?: string | null;

  @ApiPropertyOptional({ enum: HOSP_CLINICAL_STATUSES, nullable: true, description: 'null = en observación' })
  @IsOptional()
  @IsIn(HOSP_CLINICAL_STATUSES, { message: 'Estado clínico no válido' })
  clinicalStatus?: HospClinicalStatus | null;
}

export class UpdatePetHospitalizationDto extends PartialType(CreatePetHospitalizationDto) {}

export class DischargePetHospitalizationDto {
  @ApiPropertyOptional({ example: '2026-11-21T18:00', description: 'Por defecto: ahora' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de alta no es válida' })
  dischargedAt?: string | null;

  @ApiPropertyOptional({ example: 'Alta con tratamiento oral por 5 días' })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  dischargeNotes?: string | null;
}

export class CreateHospitalizationControlDto extends VitalsDto {
  @ApiPropertyOptional({ example: '2026-11-19T14:00', description: 'Por defecto: ahora' })
  @IsOptional()
  @IsDateString({}, { message: 'La hora del control no es válida' })
  recordedAt?: string | null;

  @ApiPropertyOptional({ example: 98, description: 'Saturación de oxígeno (%)' })
  @IsOptional()
  @IsInt({ message: 'La saturación debe ser un entero' })
  @Min(0, { message: 'Saturación fuera de rango' })
  @Max(100, { message: 'Saturación fuera de rango' })
  spo2?: number | null;

  @ApiPropertyOptional({ example: '120/80' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  bloodPressure?: string | null;

  @ApiPropertyOptional({ example: 95, description: 'Glucosa (mg/dL)' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 }, { message: 'La glucosa debe ser numérica' })
  @Min(0, { message: 'Glucosa fuera de rango' })
  @Max(2000, { message: 'Glucosa fuera de rango' })
  glucoseMgDl?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class CreateHospitalizationMedicationDto {
  @ApiProperty({ example: 'Metronidazol' })
  @IsString()
  @IsNotEmpty({ message: 'El fármaco es obligatorio' })
  @MaxLength(150)
  drug: string;

  @ApiPropertyOptional({ example: '15 mg/kg' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  dose?: string | null;

  @ApiPropertyOptional({ example: 'IV' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  route?: string | null;

  @ApiPropertyOptional({ example: '2026-11-19T14:00', description: 'Por defecto: ahora' })
  @IsOptional()
  @IsDateString({}, { message: 'La hora de administración no es válida' })
  administeredAt?: string | null;

  @ApiPropertyOptional({ enum: MEDICATION_STATUSES, example: 'ADMINISTERED', description: 'Por defecto: ADMINISTERED' })
  @IsOptional()
  @IsIn(MEDICATION_STATUSES, { message: 'Estado del medicamento no válido' })
  status?: MedicationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class CreateHospitalizationNoteDto {
  @ApiProperty({ example: 'Paciente más alerta, tolera agua.' })
  @IsString()
  @IsNotEmpty({ message: 'La nota de evolución es obligatoria' })
  @MaxLength(5000)
  note: string;

  @ApiPropertyOptional({ example: '2026-11-19T14:00', description: 'Por defecto: ahora' })
  @IsOptional()
  @IsDateString({}, { message: 'La hora de la nota no es válida' })
  recordedAt?: string | null;
}

export class CreateHospitalizationExamDto {
  @ApiProperty({ example: 'Hemograma completo' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del examen es obligatorio' })
  @MaxLength(150)
  name: string;

  @ApiProperty({ enum: HOSP_EXAM_TYPES, example: 'LAB' })
  @IsIn(HOSP_EXAM_TYPES, { message: 'Tipo de examen no válido' })
  type: HospExamType;

  @ApiProperty({ enum: HOSP_EXAM_STATUSES, example: 'REQUESTED' })
  @IsIn(HOSP_EXAM_STATUSES, { message: 'Estado del examen no válido' })
  status: HospExamStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  result?: string | null;

  @ApiPropertyOptional({ description: 'Documento (pet_document) de la misma mascota con el resultado' })
  @IsOptional()
  @IsInt({ message: 'El documento no es válido' })
  @Min(1, { message: 'El documento no es válido' })
  documentId?: number | null;
}

export class UpdateHospitalizationExamDto extends PartialType(CreateHospitalizationExamDto) {}

/** Fila del listado global de hospitalizaciones (página "Hospitalización" y panel del inicio) */
export interface HospitalizationListItem {
  id: number;
  petId: number;
  petName: string;
  species: string;
  breed: string | null;
  sex: 'MALE' | 'FEMALE' | null;
  ownerName: string;
  admittedAt: string;           // YYYY-MM-DDTHH:mm
  dischargedAt: string | null;
  reason: string;
  cage: string | null;
  clinicalStatus: HospClinicalStatus | null;
  branchName: string | null;
  vetName: string | null;
}
