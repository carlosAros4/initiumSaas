import { useCallback, useState } from 'react';
import { useCallApi } from '../../../../../hooks/useCallApi';
import type { PetDocument, PetPrescription } from '../../../../../types/petClinical';

/**
 * Descargas de la ficha: PDF de recetas y documentos adjuntos.
 * `busyKey` identifica la descarga en curso (para deshabilitar su botón).
 */
export function usePetDownloads(petId: number, petName: string) {
  const { fetcher } = useCallApi();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState('');

  /** Sin `fileName` se usa el nombre que envía el backend (Content-Disposition) */
  const run = useCallback(async (key: string, path: string, fileName: string | undefined, fallback: string) => {
    setBusyKey(key);
    setDownloadError('');
    try {
      await fetcher<Blob>({ clientType: 'InitiumSaaS-Private', path, method: 'GET', document: true, fileName });
    } catch {
      setDownloadError(fallback);
    } finally {
      setBusyKey(null);
    }
  }, [fetcher]);

  const downloadPrescription = useCallback(
    (rx: PetPrescription) =>
      run(`rx${rx.id}`, `pets/${petId}/prescriptions/${rx.id}/pdf`, `receta_${petName}_${rx.id}.pdf`,
        'No se pudo generar el PDF de la receta'),
    [run, petId, petName],
  );

  const downloadDocument = useCallback(
    // El backend nombra el archivo con el nombre ingresado + la extensión original
    (doc: Pick<PetDocument, 'id'>) =>
      run(`doc${doc.id}`, `pets/${petId}/documents/${doc.id}/download`, undefined,
        'No se pudo descargar el documento'),
    [run, petId],
  );

  return { downloadPrescription, downloadDocument, busyKey, downloadError, clearDownloadError: () => setDownloadError('') };
}

export type PetDownloads = ReturnType<typeof usePetDownloads>;
