// Utilidades de presentación compartidas por Consultas médicas, Hospitalización y el panel del inicio.
import { SEX_LABEL, type ClinicalPatient, type HospBoardStatus } from '../../../../types/petClinical';

export const speciesEmoji = (species: string) =>
  species === 'Gato' ? '🐱' : species === 'Perro' ? '🐶' : species === 'Ave' ? '🐦' : species === 'Conejo' ? '🐰' : '🐾';

/**
 * Opciones del filtro de sucursal: las sucursales del usuario (sesión) más las que
 * aparezcan en los datos (registros de otras sucursales de la empresa), sin repetir y ordenadas.
 */
export const branchOptions = (
  sessionBranches: { name: string }[] | null | undefined,
  dataBranches: (string | null)[],
): string[] =>
  [...new Set([...(sessionBranches ?? []).map((b) => b.name), ...dataBranches].filter((b): b is string => !!b))]
    .sort((a, b) => a.localeCompare(b, 'es'));

export const sexLabel = (sex: ClinicalPatient['sex']) => (sex ? SEX_LABEL[sex] : '—');

/** '' / espacios → null (para enviar campos opcionales al backend) */
export const orNull = (value: string | null | undefined) => {
  const v = (value ?? '').trim();
  return v === '' ? null : v;
};

/** Texto de un input numérico → número o null (acepta coma decimal) */
export const numOrNull = (value: string) => {
  const v = value.trim().replace(',', '.');
  if (v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** número o null → texto para un input */
export const numToInput = (value: number | null | undefined) => (value == null ? '' : String(value));

/** Clase de la píldora de estado de una hospitalización (`s` = Clinical.module.css o equivalente) */
export function hospStatusClass(status: HospBoardStatus, s: Record<string, string>): string {
  if (status === 'CRITICAL') return s.pillCritical;
  if (status === 'DISCHARGED') return s.pillDone;
  if (status === 'STABLE') return s.pillStable;
  return s.pillActive;
}
