import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

// ─── Responses ───
export interface PrescriptionLine {
  drug: string;
  dose: string | null;
  frequency: string | null;
  duration: string | null;
}

export interface PetPrescriptionItem {
  id: number;
  petId: number;
  consultationId: number | null;
  hospitalizationId: number | null;
  issuedAt: string;             // YYYY-MM-DDTHH:mm
  diagnosis: string | null;
  notes: string | null;
  branchName: string | null;
  vetName: string | null;
  items: PrescriptionLine[];
}

// ─── Requests ───
export class PrescriptionLineDto {
  @ApiProperty({ example: 'Amoxicilina 250 mg' })
  @IsString()
  @IsNotEmpty({ message: 'El medicamento es obligatorio' })
  @MaxLength(150)
  drug: string;

  @ApiPropertyOptional({ example: '1 comprimido' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  dose?: string | null;

  @ApiPropertyOptional({ example: 'Cada 12 horas' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  frequency?: string | null;

  @ApiPropertyOptional({ example: '7 días' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  duration?: string | null;
}

export class CreatePetPrescriptionDto {
  @ApiPropertyOptional({ description: 'Consulta de la mascota que origina la receta' })
  @IsOptional()
  @IsInt()
  consultationId?: number | null;

  @ApiPropertyOptional({ description: 'Hospitalización de la mascota que origina la receta' })
  @IsOptional()
  @IsInt()
  hospitalizationId?: number | null;

  @ApiPropertyOptional({ example: 'Otitis externa' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  diagnosis?: string | null;

  @ApiPropertyOptional({ example: 'Control en 7 días' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;

  @ApiProperty({ type: [PrescriptionLineDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Agrega al menos un medicamento' })
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => PrescriptionLineDto)
  items: PrescriptionLineDto[];
}
