import { useEffect, useState } from 'react';
import s from '../Animals.module.css';
import c from './Clinical.module.css';
import CenterModal from '../../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../../transversal/ui/Alert/Alert';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import { useCallApi } from '../../../../../hooks/useCallApi';
import { apiErrorMessage } from '../../../../../utils/apiError';
import type {
  PetPrescription,
  PetPrescriptionBody,
  PrescriptionOrigin,
} from '../../../../../types/petClinical';

interface Props {
  open: boolean;
  petId: number;
  origin: PrescriptionOrigin | null;
  downloading: boolean;
  onClose: () => void;
  /** Se llama al emitir la receta (para recargar listas) */
  onSaved: (prescription: PetPrescription) => void;
  onDownload: (prescription: PetPrescription) => void;
}

interface ItemForm { drug: string; dose: string; frequency: string; duration: string }

const emptyItem = (): ItemForm => ({ drug: '', dose: '', frequency: '', duration: '' });
const orNull = (v: string) => (v.trim() === '' ? null : v.trim());

/** Emite una receta (general, de consulta u hospitalización) y permite descargar su PDF */
export default function PrescriptionModal({ open, petId, origin, downloading, onClose, onSaved, onDownload }: Props) {
  const { fetcher } = useCallApi();
  const [items, setItems] = useState<ItemForm[]>([emptyItem()]);
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [issued, setIssued] = useState<PetPrescription | null>(null);

  // Reinicia el formulario cada vez que se abre
  useEffect(() => {
    if (!open) return;
    const reset = () => {
      setItems([emptyItem()]);
      setDiagnosis(origin?.diagnosis ?? '');
      setNotes('');
      setError('');
      setIssued(null);
    };
    reset();
  }, [open, origin]);

  const updateItem = (index: number, key: keyof ItemForm, value: string) =>
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [key]: value } : it)));

  const removeItem = (index: number) =>
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));

  const handleSave = async () => {
    const valid = items.filter((it) => it.drug.trim());
    if (valid.length === 0) {
      setError('Agrega al menos un medicamento con nombre.');
      return;
    }
    const body: PetPrescriptionBody = {
      consultationId: origin?.consultationId ?? null,
      hospitalizationId: origin?.hospitalizationId ?? null,
      diagnosis: orNull(diagnosis),
      notes: orNull(notes),
      items: valid.map((it) => ({
        drug: it.drug.trim(),
        dose: orNull(it.dose),
        frequency: orNull(it.frequency),
        duration: orNull(it.duration),
      })),
    };

    setSaving(true);
    setError('');
    try {
      const rx = await fetcher<PetPrescription>({
        clientType: 'InitiumSaaS-Private',
        path: `pets/${petId}/prescriptions`,
        method: 'POST',
        body,
      });
      setIssued(rx);
      onSaved(rx);
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo emitir la receta'));
    } finally {
      setSaving(false);
    }
  };

  if (issued) {
    return (
      <CenterModal open={open} onClose={onClose} title="Receta emitida" width="480px">
        <div className={c.successBox}>
          <CheckCircleIcon className={c.successIcon} sx={{ fontSize: 44 }} />
          <p>La receta quedó registrada en la ficha con {issued.items.length} medicamento{issued.items.length > 1 ? 's' : ''}.</p>
          <div className={s.modalActions}>
            <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cerrar</ButtonInitium>
            <ButtonInitium size="sm" loading={downloading} startIcon={<PictureAsPdfOutlinedIcon fontSize="small" />}
              onClick={() => onDownload(issued)}>
              Descargar PDF
            </ButtonInitium>
          </div>
        </div>
      </CenterModal>
    );
  }

  return (
    <CenterModal open={open} onClose={onClose} title="Nueva receta" width="760px">
      <div className={s.rxForm}>
        {origin?.label && <p className={s.rxContext}>{origin.label}</p>}
        {error && <AlertInitium variant="error" message={error} />}

        <div className={s.rxField}>
          <label className={s.detailLabel}>Diagnóstico</label>
          <input className={s.input} value={diagnosis} maxLength={500}
            onChange={(e) => setDiagnosis(e.target.value)} placeholder="Aparece en la receta impresa" />
        </div>

        {items.map((it, i) => (
          <div key={i} className={s.rxRow}>
            <div className={s.rxField}>
              <label className={s.detailLabel}>Medicamento *</label>
              <input className={s.input} value={it.drug} maxLength={150}
                onChange={(e) => updateItem(i, 'drug', e.target.value)} placeholder="Ej: Amoxicilina 250 mg" />
            </div>
            <div className={s.rxField}>
              <label className={s.detailLabel}>Dosis</label>
              <input className={s.input} value={it.dose} maxLength={100}
                onChange={(e) => updateItem(i, 'dose', e.target.value)} placeholder="1 comprimido" />
            </div>
            <div className={s.rxField}>
              <label className={s.detailLabel}>Frecuencia</label>
              <input className={s.input} value={it.frequency} maxLength={100}
                onChange={(e) => updateItem(i, 'frequency', e.target.value)} placeholder="Cada 12h" />
            </div>
            <div className={s.rxField}>
              <label className={s.detailLabel}>Duración</label>
              <input className={s.input} value={it.duration} maxLength={100}
                onChange={(e) => updateItem(i, 'duration', e.target.value)} placeholder="7 días" />
            </div>
            <button type="button" className={s.rxRemove} onClick={() => removeItem(i)}
              disabled={items.length === 1} title="Quitar medicamento">
              ✕
            </button>
          </div>
        ))}

        <button type="button" className={s.rxAdd} onClick={() => setItems((prev) => [...prev, emptyItem()])}>
          + Agregar medicamento
        </button>

        <div className={s.rxField}>
          <label className={s.detailLabel}>Indicaciones generales</label>
          <textarea className={s.textarea} value={notes} maxLength={1000} rows={3}
            onChange={(e) => setNotes(e.target.value)} placeholder="Indicaciones, recomendaciones, control…" />
        </div>

        <p className={s.muted}>El veterinario y la sucursal se registran con tu sesión. La firma sale de Configuración → Firma.</p>

        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose} disabled={saving}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" onClick={handleSave} loading={saving}>Emitir receta</ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}
