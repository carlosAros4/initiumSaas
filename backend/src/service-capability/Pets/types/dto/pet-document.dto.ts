import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBase64, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export const DOCUMENT_TYPES = ['EXAM', 'IMAGE', 'REPORT', 'CONSENT', 'PRESCRIPTION', 'OTHER'] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

/** Tamaño máximo del archivo ya decodificado */
export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;

/** Tipos MIME permitidos (PDF, imágenes, Office y texto) */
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
] as const;

// ─── Responses (sin el contenido; se descarga aparte) ───
export interface PetDocumentItem {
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
  createdAt: string;            // YYYY-MM-DDTHH:mm
}

export interface PetDocumentFile {
  /** Nombre que el usuario le dio al documento */
  name: string;
  /** Nombre original del archivo subido (de aquí sale la extensión) */
  fileName: string;
  mimeType: string;
  content: Buffer;
}

// ─── Requests ───
export class CreatePetDocumentDto {
  @ApiProperty({ example: 'Radiografía de tórax' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del documento es obligatorio' })
  @MaxLength(200)
  name: string;

  @ApiProperty({ enum: DOCUMENT_TYPES, example: 'IMAGE' })
  @IsIn(DOCUMENT_TYPES, { message: 'Tipo de documento no válido' })
  type: DocumentType;

  @ApiProperty({ example: 'rx-torax.jpg' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del archivo es obligatorio' })
  @MaxLength(255)
  fileName: string;

  @ApiProperty({ example: 'image/jpeg' })
  @IsIn(ALLOWED_DOCUMENT_MIME, { message: 'Formato de archivo no permitido (PDF, imagen, Word, Excel o texto)' })
  mimeType: string;

  @ApiProperty({ description: 'Contenido del archivo en base64 (sin el prefijo data:)' })
  @IsBase64({}, { message: 'El contenido del archivo no es válido' })
  contentBase64: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  consultationId?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  hospitalizationId?: number | null;
}
