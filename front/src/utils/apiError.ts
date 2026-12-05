/**
 * Extrae el mensaje de error que devuelve el backend (excepciones NestJS / class-validator).
 * class-validator puede devolver `message` como arreglo; se muestra el primero.
 * Si no hay un mensaje 4xx utilizable, devuelve `fallback`.
 */
export function apiErrorMessage(err: unknown, fallback: string): string {
  const e = err as { status?: number; data?: { message?: string | string[] } };
  const status = e?.status ?? 0;
  const message = e?.data?.message;
  if (status >= 400 && status < 500 && message) {
    return Array.isArray(message) ? message[0] : message;
  }
  return fallback;
}
