import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsDateString, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

// ═══════════════════ Enfermedades ═══════════════════
export const DISEASE_STATUSES = ['ACTIVE', 'TREATMENT', 'CHRONIC', 'RESOLVED'] as const;
export type DiseaseStatus = (typeof DISEASE_STATUSES)[number];

export interface PetDiseaseItem {
  id: number;
  petId: number;
  name: string;
  diagnosedAt: string;        // YYYY-MM-DD
  status: DiseaseStatus;
  notes: string | null;
  branchName: string | null;
  vetName: string | null;
  createdAt: string;
}

export class CreatePetDiseaseDto {
  @ApiProperty({ example: 'Dermatitis atópica' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la enfermedad es obligatorio' })
  @MaxLength(150)
  name: string;

  @ApiProperty({ example: '2026-11-19' })
  @IsDateString({}, { message: 'La fecha de diagnóstico no es válida' })
  diagnosedAt: string;

  @ApiProperty({ enum: DISEASE_STATUSES, example: 'ACTIVE' })
  @IsIn(DISEASE_STATUSES, { message: 'Estado de la enfermedad no válido' })
  status: DiseaseStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class UpdatePetDiseaseDto extends PartialType(CreatePetDiseaseDto) {}

// ═══════════════════ Alergias ═══════════════════
export const ALLERGY_SEVERITIES = ['MILD', 'MODERATE', 'SEVERE'] as const;
export type AllergySeverity = (typeof ALLERGY_SEVERITIES)[number];

export interface PetAllergyItem {
  id: number;
  petId: number;
  allergen: string;
  reaction: string | null;
  severity: AllergySeverity;
  notes: string | null;
  vetName: string | null;
  createdAt: string;
}

export class CreatePetAllergyDto {
  @ApiProperty({ example: 'Penicilina' })
  @IsString()
  @IsNotEmpty({ message: 'El alérgeno es obligatorio' })
  @MaxLength(150)
  allergen: string;

  @ApiPropertyOptional({ example: 'Urticaria' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reaction?: string | null;

  @ApiProperty({ enum: ALLERGY_SEVERITIES, example: 'MODERATE' })
  @IsIn(ALLERGY_SEVERITIES, { message: 'Severidad no válida' })
  severity: AllergySeverity;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class UpdatePetAllergyDto extends PartialType(CreatePetAllergyDto) {}

// ═══════════════════ Cirugías ═══════════════════
export interface PetSurgeryItem {
  id: number;
  petId: number;
  name: string;
  performedAt: string;        // YYYY-MM-DD
  surgeon: string | null;
  anesthesia: string | null;
  notes: string | null;
  branchName: string | null;
  vetName: string | null;
  createdAt: string;
}

export class CreatePetSurgeryDto {
  @ApiProperty({ example: 'Ovariohisterectomía' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del procedimiento es obligatorio' })
  @MaxLength(150)
  name: string;

  @ApiProperty({ example: '2026-11-19' })
  @IsDateString({}, { message: 'La fecha de la cirugía no es válida' })
  performedAt: string;

  @ApiPropertyOptional({ example: 'Dra. Pérez' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  surgeon?: string | null;

  @ApiPropertyOptional({ example: 'Isoflurano' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  anesthesia?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}

export class UpdatePetSurgeryDto extends PartialType(CreatePetSurgeryDto) {}
