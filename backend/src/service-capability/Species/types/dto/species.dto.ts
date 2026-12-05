import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

// ─── Responses ───

/** Raza dentro del catálogo para el selector */
export interface CatalogBreed {
  id: number;
  name: string;
}

/** Especie con sus razas activas (selector del formulario de mascota) */
export interface CatalogSpecies {
  id: number;
  name: string;
  breeds: CatalogBreed[];
}

/** Especie para el mantenedor */
export interface SpeciesItem {
  id: number;
  name: string;
  active: boolean;
  breedCount: number;
  petCount: number;
}

/** Raza para el mantenedor */
export interface BreedItem {
  id: number;
  speciesId: number;
  name: string;
  active: boolean;
  petCount: number;
}

// ─── Requests ───

export class CreateSpeciesDto {
  @ApiProperty({ example: 'Hurón' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}

export class UpdateSpeciesDto {
  @ApiPropertyOptional({ example: 'Hurón' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ description: 'false = no se ofrece al crear mascotas' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class CreateBreedDto {
  @ApiProperty({ example: 'Angora' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}

export class UpdateBreedDto {
  @ApiPropertyOptional({ example: 'Angora' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
