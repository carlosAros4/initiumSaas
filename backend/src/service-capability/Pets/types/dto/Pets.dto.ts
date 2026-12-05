import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

// ─── Responses ───
export interface PetItem {
  id: number;
  clientId: number;
  name: string;
  species: string;
  breed: string | null;
  sex: 'MALE' | 'FEMALE' | null;
  birthDate: string | null;
  weightKg: number | null;
  color: string | null;
  microchip: string | null;
  nationalRegistry: string | null;
  neutered: boolean;
  diet: string | null;
  distinctiveMarks: string | null;
  alertNote: string | null;
  photoUrl: string | null;
  deceasedAt: string | null;
  deceasedReason: string | null;
  createdAt: string;
}

/** Ficha completa de la mascota con los datos básicos del tutor */
export interface PetDetail extends PetItem {
  ownerName: string;
  ownerRut: string | null;
  ownerDv: string | null;
  ownerPhone: string | null;
}

export interface PetResponse {
  message: string;
}

// ─── Requests ───
const MICROCHIP_REGEX = /^[0-9]{9,15}$/;
const MICROCHIP_MSG = 'El microchip debe tener entre 9 y 15 dígitos';

/** Campos editables de la ficha, comunes a crear y actualizar */
class PetFieldsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  breed?: string | null;

  @ApiPropertyOptional({ enum: ['MALE', 'FEMALE'] })
  @IsOptional()
  @IsIn(['MALE', 'FEMALE'], { message: 'El sexo debe ser MALE o FEMALE' })
  sex?: 'MALE' | 'FEMALE' | null;

  @ApiPropertyOptional({ example: '2020-05-12' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de nacimiento no es válida' })
  birthDate?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber({}, { message: 'El peso debe ser numérico' })
  @IsPositive({ message: 'El peso debe ser mayor a 0' })
  weightKg?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  color?: string | null;

  @ApiPropertyOptional({ example: '981000012345678' })
  @IsOptional()
  @Matches(MICROCHIP_REGEX, { message: MICROCHIP_MSG })
  microchip?: string | null;

  @ApiPropertyOptional({ description: 'N.º Registro Nacional de Mascotas (Ley 21.020)' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  nationalRegistry?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  neutered?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  diet?: string | null;

  @ApiPropertyOptional({ description: 'Señas particulares' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  distinctiveMarks?: string | null;

  @ApiPropertyOptional({ description: 'Alerta para el equipo (agresivo, usar bozal…)' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  alertNote?: string | null;

  @ApiPropertyOptional({ example: '2026-11-01', description: 'Fecha de fallecimiento' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de fallecimiento no es válida' })
  deceasedAt?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  deceasedReason?: string | null;
}

export class CreatePetDto extends PetFieldsDto {
  @ApiProperty()
  @IsInt()
  clientId: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(150)
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'La especie es obligatoria' })
  @MaxLength(100)
  species: string;
}

export class UpdatePetDto extends PetFieldsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'La especie no puede quedar vacía' })
  @MaxLength(100)
  species?: string;
}

// ─── Search ───
export class PetSearchQuery {
  @ApiProperty({ description: 'Nombre de mascota, nombre de cliente o RUT' })
  @IsString()
  search: string;
}

export interface PetSearchItem {
  id?: number;
  rutClient?: string;
  dvClient?: string;
  name?: string;
  nameCliente?: string;
  species?: string;
  breed?: string | null;
}
