import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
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
  ValidateNested,
} from 'class-validator';
import { PetPrescriptionItem } from './pet-prescription.dto';

export const EXAM_STATUSES = ['NORMAL', 'ALTERED', 'PENDING'] as const;
export type ExamStatus = (typeof EXAM_STATUSES)[number];

export const CONSULTATION_TYPES = ['GENERAL', 'CONTROL', 'EMERGENCY', 'SPECIALTY'] as const;
export type ConsultationType = (typeof CONSULTATION_TYPES)[number];

/** IN_PROGRESS: abierta desde "Consultas médicas" · FINISHED: cerrada (o registrada desde la ficha) */
export const CONSULTATION_STATUSES = ['IN_PROGRESS', 'FINISHED'] as const;
export type ConsultationStatus = (typeof CONSULTATION_STATUSES)[number];

// ─── Responses ───
export interface ConsultationExamItem {
  id: number;
  name: string;
  result: string | null;
  status: ExamStatus;
}

export interface PetConsultationItem {
  id: number;
  petId: number;
  consultedAt: string;          // YYYY-MM-DDTHH:mm
  type: ConsultationType;
  status: ConsultationStatus;
  finishedAt: string | null;    // YYYY-MM-DDTHH:mm
  reason: string;               // '' mientras una consulta en curso no tiene motivo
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
  nextControlAt: string | null; // YYYY-MM-DD
  branchName: string | null;
  vetName: string | null;
  exams: ConsultationExamItem[];
  prescriptions: PetPrescriptionItem[];
  createdAt: string;
}

// ─── Requests ───
export class ConsultationExamDto {
  @ApiProperty({ example: 'Hemograma' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del examen es obligatorio' })
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional({ example: 'Leucocitosis leve' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  result?: string | null;

  @ApiProperty({ enum: EXAM_STATUSES, example: 'PENDING' })
  @IsIn(EXAM_STATUSES, { message: 'Estado del examen no válido' })
  status: ExamStatus;
}

/** Signos vitales compartidos por consulta y controles de hospitalización */
export class VitalsDto {
  @ApiPropertyOptional({ example: 38.5 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 }, { message: 'La temperatura debe ser numérica' })
  @Min(25, { message: 'Temperatura fuera de rango' })
  @Max(45, { message: 'Temperatura fuera de rango' })
  temperatureC?: number | null;

  @ApiPropertyOptional({ example: 110 })
  @IsOptional()
  @IsInt({ message: 'La frecuencia cardíaca debe ser un entero' })
  @Min(1)
  @Max(400)
  heartRate?: number | null;

  @ApiPropertyOptional({ example: 24 })
  @IsOptional()
  @IsInt({ message: 'La frecuencia respiratoria debe ser un entero' })
  @Min(1)
  @Max(250)
  respRate?: number | null;
}

export class CreatePetConsultationDto extends VitalsDto {
  @ApiPropertyOptional({ example: '2026-11-19T10:30', description: 'Por defecto: ahora' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de la consulta no es válida' })
  consultedAt?: string | null;

  @ApiProperty({ example: 'Control anual' })
  @IsString()
  @IsNotEmpty({ message: 'El motivo de consulta es obligatorio' })
  @MaxLength(255)
  reason: string;

  @ApiPropertyOptional({ enum: CONSULTATION_TYPES, example: 'GENERAL' })
  @IsOptional()
  @IsIn(CONSULTATION_TYPES, { message: 'Tipo de consulta no válido' })
  type?: ConsultationType;

  @ApiPropertyOptional({ example: '5/9', description: 'Condición corporal' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  bodyCondition?: string | null;

  @ApiPropertyOptional({ description: 'Diagnósticos diferenciales' })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  differentials?: string | null;

  @ApiPropertyOptional({ example: '2026-12-20', description: 'Fecha del próximo control' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha del próximo control no es válida' })
  nextControlAt?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  anamnesis?: string | null;

  @ApiPropertyOptional({ example: 12.4 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El peso debe ser numérico' })
  @Min(0.01, { message: 'El peso debe ser mayor a 0' })
  @Max(9999)
  weightKg?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  physicalExam?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  diagnosis?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  treatment?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  prognosis?: string | null;

  @ApiPropertyOptional({ type: [ConsultationExamDto], description: 'Al editar, reemplaza la lista completa' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ConsultationExamDto)
  exams?: ConsultationExamDto[];
}

/**
 * En una consulta EN CURSO el motivo puede quedar vacío hasta finalizarla,
 * por eso al editar se acepta '' (el servicio decide según el estado).
 */
export class UpdatePetConsultationDto extends PartialType(OmitType(CreatePetConsultationDto, ['reason'] as const)) {
  @ApiPropertyOptional({ example: 'Control anual' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}

/** Abre una consulta EN CURSO desde la página "Consultas médicas" (solo se elige el paciente) */
export class StartConsultationDto {
  @ApiProperty({ example: 12 })
  @IsInt({ message: 'La mascota no es válida' })
  @Min(1, { message: 'La mascota no es válida' })
  petId: number;

  @ApiPropertyOptional({ enum: CONSULTATION_TYPES, example: 'GENERAL' })
  @IsOptional()
  @IsIn(CONSULTATION_TYPES, { message: 'Tipo de consulta no válido' })
  type?: ConsultationType;
}
