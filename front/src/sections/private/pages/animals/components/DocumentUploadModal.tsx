import { useEffect, useRef, useState, type DragEvent } from 'react';
import a from '../Animals.module.css';
import s from './PetHealth.module.css';
import c from './Clinical.module.css';
import CenterModal from '../../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../../transversal/ui/Alert/Alert';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import { useCallApi } from '../../../../../hooks/useCallApi';
import { apiErrorMessage } from '../../../../../utils/apiError';
import { formatDate } from '../../../../../utils/date';
import {
  ALLOWED_DOCUMENT_MIME,
  DOCUMENT_TYPE_LABEL,
  MAX_DOCUMENT_BYTES,
  type DocumentType,
  type PetConsultation,
  type PetDocument,
  type PetDocumentBody,
  type PetHospitalization,
} from '../../../../../types/petClinical';

/** Destino del documento (fijo según desde dónde se abre): 'c:<id>' consulta · 'h:<id>' hospitalización · '' ficha general */
export type DocumentLink = '' | `c:${number}` | `h:${number}`;

interface Props {
  open: boolean;
  petId: number;
  consultations: PetConsultation[];
  hospitalizations: PetHospitalization[];
  /** Desde la consulta → la consulta; desde la hospitalización → la hospitalización; desde la ficha → general. */
  link?: DocumentLink;
  onClose: () => void;
  onSaved: (doc: PetDocument) => void;
  /** Se invoca si la subida falla (además del error que se muestra dentro del modal) */
  onError?: (message: string) => void;
}

const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx,.xls,.xlsx,.txt';

/** Tipo de documento sugerido según el archivo */
const guessType = (mime: string): DocumentType => (mime.startsWith('image/') ? 'IMAGE' : 'EXAM');

/** Lee el archivo como base64 (sin el prefijo data:) */
function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default function DocumentUploadModal({
  open, petId, consultations, hospitalizations, link = '', onClose, onSaved, onError,
}: Props) {
  const { fetcher } = useCallApi();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<DocumentType>('EXAM');
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<{ file?: string; name?: string }>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const reset = () => {
      setFile(null); setName(''); setType('EXAM');
      setErrors({}); setError(''); setDragging(false);
    };
    reset();
  }, [open]);

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    if (!ALLOWED_DOCUMENT_MIME.includes(f.type)) {
      setErrors({ file: 'Formato no permitido (PDF, imagen, Word, Excel o texto)' });
      return;
    }
    if (f.size > MAX_DOCUMENT_BYTES) {
      setErrors({ file: 'El archivo supera el máximo de 5 MB' });
      return;
    }
    setFile(f);
    setErrors({});
    setType(guessType(f.type));
    if (!name.trim()) setName(f.name.replace(/\.[^.]+$/, ''));
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files?.[0]);
  };

  // Texto de solo lectura con el destino del documento.
  const linkLabel = (() => {
    if (link.startsWith('c:')) {
      const x = consultations.find((k) => k.id === Number(link.slice(2)));
      return x ? `Consulta · ${formatDate(x.consultedAt)}${x.reason ? ` · ${x.reason}` : ''}` : 'Consulta médica';
    }
    if (link.startsWith('h:')) {
      const x = hospitalizations.find((k) => k.id === Number(link.slice(2)));
      return x ? `Hospitalización · ${formatDate(x.admittedAt)}${x.reason ? ` · ${x.reason}` : ''}` : 'Hospitalización';
    }
    return 'Ficha general';
  })();

  const handleSave = async () => {
    const found: { file?: string; name?: string } = {};
    if (!file) found.file = 'Selecciona un archivo';
    if (!name.trim()) found.name = 'El nombre es obligatorio';
    setErrors(found);
    if (!file || found.name) return;

    setSaving(true);
    setError('');
    try {
      const body: PetDocumentBody = {
        name: name.trim(),
        type,
        fileName: file.name,
        mimeType: file.type,
        contentBase64: await readBase64(file),
        consultationId: link.startsWith('c:') ? Number(link.slice(2)) : null,
        hospitalizationId: link.startsWith('h:') ? Number(link.slice(2)) : null,
      };
      const doc = await fetcher<PetDocument>({
        clientType: 'InitiumSaaS-Private',
        path: `pets/${petId}/documents`,
        method: 'POST',
        body,
      });
      onSaved(doc);
    } catch (err) {
      const message = apiErrorMessage(err, 'No se pudo subir el documento');
      setError(message);
      onError?.(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterModal open={open} onClose={onClose} title="Agregar documento" width="640px">
      {error && <AlertInitium variant="error" message={error} />}
      <div className={s.form}>
        <div
          className={`${c.drop} ${dragging ? c.dropActive : ''}`}
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <UploadFileOutlinedIcon />
          {file ? (
            <>
              <span className={c.dropFile}>{file.name}</span>
              <span>{formatSize(file.size)} · clic para cambiar</span>
            </>
          ) : (
            <>
              <span>Arrastra un archivo o haz clic para seleccionarlo</span>
              <span>PDF, imagen, Word, Excel o texto · máx. 5 MB</span>
            </>
          )}
          <input ref={inputRef} className={c.hiddenInput} type="file" accept={ACCEPT}
            onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        {errors.file && <span className={s.fieldError}>{errors.file}</span>}

        <div className={s.formGrid}>
          <div className={`${s.field} ${s.fieldFull}`}>
            <label className={s.label}>Nombre *</label>
            <input className={`${a.input}${errors.name ? ` ${s.inputError}` : ''}`} value={name} maxLength={200}
              placeholder="Radiografía de tórax, hemograma…"
              onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: undefined })); }} />
            {errors.name && <span className={s.fieldError}>{errors.name}</span>}
          </div>
          <div className={s.field}>
            <label className={s.label}>Tipo</label>
            <select className={a.select} value={type} onChange={(e) => setType(e.target.value as DocumentType)}>
              {(Object.keys(DOCUMENT_TYPE_LABEL) as DocumentType[]).map((k) => (
                <option key={k} value={k}>{DOCUMENT_TYPE_LABEL[k]}</option>
              ))}
            </select>
          </div>
          <div className={s.field}>
            <label className={s.label}>Asociar a</label>
            <input className={a.input} value={linkLabel} readOnly disabled title={linkLabel} />
          </div>
        </div>

        <div className={a.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose} disabled={saving}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" onClick={handleSave} loading={saving}>Subir documento</ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}
