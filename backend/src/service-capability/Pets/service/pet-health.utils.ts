/** Utilidades compartidas por los servicios de mascota, vacunas y desparasitaciones */
import { BadRequestException } from '@nestjs/common';
import { PetDetail } from '../types/dto/Pets.dto';
import { ClinicalPatient } from '../types/dto/clinical.dto';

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

/**
 * Valida una fecha (o fecha-hora) de un registro clínico: no futura y no posterior
 * al fallecimiento. `label` va en el mensaje (ej. 'La fecha de la consulta').
 */
export function validateClinicalDate(date: string | null | undefined, label: string, deceasedAt: string | null): void {
  if (!date) return;
  const day = date.slice(0, 10);
  if (isFutureDate(day)) {
    throw new BadRequestException(`${label} no puede ser futura`);
  }
  if (deceasedAt && day > deceasedAt) {
    throw new BadRequestException(`${label} es posterior al fallecimiento de la mascota`);
  }
}

/** Normaliza 'YYYY-MM-DDTHH:mm(:ss)' / 'YYYY-MM-DD HH:mm' a un texto comparable */
export function comparableDateTime(value: string): string {
  return value.replace(' ', 'T').slice(0, 16);
}

/** Datos del paciente que acompañan a las vistas globales de consultas y hospitalizaciones */
export function toClinicalPatient(pet: PetDetail): ClinicalPatient {
  return {
    petId: pet.id,
    name: pet.name,
    species: pet.species,
    breed: pet.breed,
    sex: pet.sex,
    weightKg: pet.weightKg,
    deceasedAt: pet.deceasedAt,
    ownerName: pet.ownerName,
  };
}
