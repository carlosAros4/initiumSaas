import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export const DEWORMING_TYPES = ['INTERNAL', 'EXTERNAL'] as const;
export type DewormingType = (typeof DEWORMING_TYPES)[number];

// ─── Responses ───
export interface PetDewormingItem {
  id: number;
  petId: number;
  product: string;
  type: DewormingType;
  dose: string | null;
  weightKg: number | null;
  appliedAt: string;          // YYYY-MM-DD
  nextDueAt: string | null;   // YYYY-MM-DD
  notes: string | null;
  branchId: number | null;
  branchName: string | null;
  vetUserId: number | null;
  vetName: string | null;
  createdAt: string;
}

// ─── Requests ───
export class CreatePetDewormingDto {
  @ApiProperty({ example: 'Milbemicina/Praziquantel' })
  @IsString()
  @IsNotEmpty({ message: 'El producto es obligatorio' })
  @MaxLength(150)
  product: string;

  @ApiProperty({ enum: DEWORMING_TYPES })
  @IsIn(DEWORMING_TYPES, { message: 'El tipo debe ser INTERNAL o EXTERNAL' })
  type: DewormingType;

  @ApiPropertyOptional({ example: '1 comprimido' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  dose?: string | null;

  @ApiPropertyOptional({ description: 'Peso de la mascota al momento de la dosis' })
  @IsOptional()
  @IsNumber({}, { message: 'El peso debe ser numérico' })
  @IsPositive({ message: 'El peso debe ser mayor a 0' })
  weightKg?: number | null;

  @ApiProperty({ example: '2026-11-19' })
  @IsDateString({}, { message: 'La fecha de aplicación no es válida' })
  appliedAt: string;

  @ApiPropertyOptional({ example: '2027-02-19' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de la próxima dosis no es válida' })
  nextDueAt?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class UpdatePetDewormingDto extends PartialType(CreatePetDewormingDto) {}
