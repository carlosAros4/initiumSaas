import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

// ─── Responses ───
export interface PetVaccineItem {
  id: number;
  petId: number;
  name: string;
  appliedAt: string;          // YYYY-MM-DD
  nextDueAt: string | null;   // YYYY-MM-DD
  lot: string | null;
  laboratory: string | null;
  notes: string | null;
  branchId: number | null;
  branchName: string | null;
  vetUserId: number | null;
  vetName: string | null;
  createdAt: string;
}

// ─── Requests ───
export class CreatePetVaccineDto {
  @ApiProperty({ example: 'Antirrábica' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la vacuna es obligatorio' })
  @MaxLength(150)
  name: string;

  @ApiProperty({ example: '2026-11-19' })
  @IsDateString({}, { message: 'La fecha de aplicación no es válida' })
  appliedAt: string;

  @ApiPropertyOptional({ example: '2027-11-19' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de la próxima dosis no es válida' })
  nextDueAt?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  lot?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  laboratory?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class UpdatePetVaccineDto extends PartialType(CreatePetVaccineDto) {}
