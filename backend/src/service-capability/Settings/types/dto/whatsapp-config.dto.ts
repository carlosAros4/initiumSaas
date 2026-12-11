import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

// ─── Responses ───
/** El token nunca vuelve al front: solo si está configurado y sus últimos 4 caracteres */
export interface WhatsAppConfigData {
  apiVersion: string;
  phoneNumberId: string;
  hasToken: boolean;
  tokenHint: string | null;     // ej. "a1B2" → el front muestra ••••a1B2
  active: boolean;
  updatedAt: string | null;     // YYYY-MM-DDTHH:mm
}

// ─── Requests ───
export class UpsertWhatsAppConfigDto {
  @ApiProperty({ example: 'v21.0' })
  @IsString()
  @Matches(/^v\d{1,2}\.\d$/, { message: 'La versión de la API debe tener el formato vNN.N (ej. v21.0)' })
  apiVersion: string;

  @ApiProperty({ example: '123456789012345' })
  @IsString()
  @IsNotEmpty({ message: 'El ID del número de teléfono es obligatorio' })
  @Matches(/^\d{5,30}$/, { message: 'El ID del número de teléfono debe ser numérico' })
  phoneNumberId: string;

  @ApiPropertyOptional({ description: 'Token de acceso. Vacío u omitido = mantener el actual' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  token?: string | null;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
