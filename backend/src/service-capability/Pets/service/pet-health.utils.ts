/** Utilidades compartidas por los servicios de mascota, vacunas y desparasitaciones */
import { BadRequestException } from '@nestjs/common';

/** Fecha de hoy en formato YYYY-MM-DD (hora local del servidor) */
export function todayIso(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${mm}-${dd}`;
}

/** true si la fecha (YYYY-MM-DD…) es posterior a hoy */
export function isFutureDate(date: string): boolean {
  return date.slice(0, 10) > todayIso();
}

/** true si el error de pg es una violación de FK (23503) */
export function isPgForeignKeyError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === '23503';
}

/**
 * Reglas de fechas de un registro sanitario (vacuna / desparasitación):
 * aplicación no futura, próxima dosis ≥ aplicación y aplicación ≤ fallecimiento.
 */
export function validateHealthDates(
  appliedAt: string,
  nextDueAt: string | null | undefined,
  deceasedAt: string | null,
): void {
  const applied = appliedAt.slice(0, 10);
  if (isFutureDate(applied)) {
    throw new BadRequestException('La fecha de aplicación no puede ser futura');
  }
  if (nextDueAt && nextDueAt.slice(0, 10) < applied) {
    throw new BadRequestException('La próxima dosis no puede ser anterior a la fecha de aplicación');
  }
  if (deceasedAt && applied > deceasedAt) {
    throw new BadRequestException('La fecha de aplicación es posterior al fallecimiento de la mascota');
  }
}

/** '' o solo espacios → null; resto con trim */
export function cleanText(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}
