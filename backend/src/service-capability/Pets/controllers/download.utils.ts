/**
 * Content-Disposition de descarga con nombre seguro: versión ASCII (`filename`)
 * y versión UTF-8 (`filename*`, RFC 5987) para nombres con tildes o ñ.
 */
export function contentDisposition(fileName: string): string {
  const ascii = fileName.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/["\\]/g, '') || 'archivo';
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

/**
 * Nombre de descarga de un documento: el nombre que le dio el usuario + la extensión del archivo original.
 * Ej.: name "Hemograma control", fileName "IMG_2034.PDF" → "Hemograma control.pdf".
 */
export function documentDownloadName(name: string, fileName: string): string {
  const ext = /\.([a-z0-9]{1,10})$/i.exec(fileName)?.[1]?.toLowerCase() ?? '';
  // Sin separadores de ruta ni caracteres de control
  const base = name.replace(/[\u0000-\u001f\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim() || 'documento';
  if (!ext || base.toLowerCase().endsWith(`.${ext}`)) return base;
  return `${base}.${ext}`;
}
