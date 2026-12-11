/** Fecha de hoy en formato YYYY-MM-DD (hora local), útil como `max` de inputs type="date" */
export function todayIso(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${mm}-${dd}`;
}

/** YYYY-MM-DD → DD-MM-YYYY para mostrar; '—' si no hay fecha */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '—';
  const [y, m, d] = date.slice(0, 10).split('-');
  return `${d}-${m}-${y}`;
}

/** Edad legible a partir de la fecha de nacimiento (hasta `until` si se indica, ej. fallecimiento) */
export function ageFrom(birthDate: string | null, until?: string | null): string {
  if (!birthDate) return '—';
  const birth = new Date(`${birthDate.slice(0, 10)}T00:00:00`);
  const end = until ? new Date(`${until.slice(0, 10)}T00:00:00`) : new Date();
  let years = end.getFullYear() - birth.getFullYear();
  let months = end.getMonth() - birth.getMonth();
  if (end.getDate() < birth.getDate()) months -= 1;
  if (months < 0) { years -= 1; months += 12; }
  if (years <= 0) return `${months} ${months === 1 ? 'mes' : 'meses'}`;
  return `${years} ${years === 1 ? 'año' : 'años'}`;
}

/** Suma meses a una fecha YYYY-MM-DD (ej. para sugerir la próxima dosis) */
export function addMonths(date: string, months: number): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00`);
  d.setMonth(d.getMonth() + months);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** true si la fecha (YYYY-MM-DD) ya pasó o es hoy */
export function isDue(date: string | null): boolean {
  return !!date && date.slice(0, 10) <= todayIso();
}

/** Fecha-hora local actual en formato YYYY-MM-DDTHH:mm (valor de inputs type="datetime-local") */
export function nowLocalIso(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');
  return `${todayIso()}T${hh}:${mi}`;
}

/** YYYY-MM-DDTHH:mm → DD-MM-YYYY HH:mm; '—' si no hay valor */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const time = value.slice(11, 16);
  return time ? `${formatDate(value)} ${time}` : formatDate(value);
}
