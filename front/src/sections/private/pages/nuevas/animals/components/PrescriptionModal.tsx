import { useEffect, useState } from 'react';
import s from '../Animals.module.css';
import CenterModal from '../../../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../../../transversal/ui/Button/ButtonInitium';
import type { Prescription } from '../animals.mock';

interface Props {
  open: boolean;
  context: string;
  vet: string;
  onClose: () => void;
  onSave: (prescription: Prescription) => void;
}

interface ItemForm {
  drug: string;
  dose: string;
  frequency: string;
  duration: string;
}

const emptyItem: ItemForm = { drug: '', dose: '', frequency: '', duration: '' };

export default function PrescriptionModal({ open, context, vet, onClose, onSave }: Props) {
  const [items, setItems] = useState<ItemForm[]>([{ ...emptyItem }]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  // Reinicia el formulario cada vez que se abre
  useEffect(() => {
    if (open) {
      setItems([{ ...emptyItem }]);
      setNotes('');
      setError('');
    }
  }, [open]);

  const updateItem = (index: number, key: keyof ItemForm, value: string) =>
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [key]: value } : it)));

  const addItem = () => setItems((prev) => [...prev, { ...emptyItem }]);
  const removeItem = (index: number) =>
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));

  const handleSave = () => {
    const valid = items.filter((it) => it.drug.trim());
    if (valid.length === 0) {
      setError('Agrega al menos un medicamento con nombre.');
      return;
    }
    onSave({
      id: Date.now(),
      date: new Date().toISOString().slice(0, 10),
      vet,
      items: valid,
      notes: notes.trim(),
    });
  };

  return (
    <CenterModal open={open} onClose={onClose} title="Nueva receta" width="720px">
      <div className={s.rxForm}>
        {context && <p className={s.rxContext}>{context}</p>}

        {items.map((it, i) => (
          <div key={i} className={s.rxRow}>
            <div className={s.rxField}>
              <label className={s.detailLabel}>Medicamento *</label>
              <input
                className={s.input}
                value={it.drug}
                onChange={(e) => updateItem(i, 'drug', e.target.value)}
                placeholder="Ej: Amoxicilina 250 mg"
              />
            </div>
            <div className={s.rxField}>
              <label className={s.detailLabel}>Dosis</label>
              <input
                className={s.input}
                value={it.dose}
                onChange={(e) => updateItem(i, 'dose', e.target.value)}
                placeholder="1 comprimido"
              />
            </div>
            <div className={s.rxField}>
              <label className={s.detailLabel}>Frecuencia</label>
              <input
                className={s.input}
                value={it.frequency}
                onChange={(e) => updateItem(i, 'frequency', e.target.value)}
                placeholder="Cada 12h"
              />
            </div>
            <div className={s.rxField}>
              <label className={s.detailLabel}>Duración</label>
              <input
                className={s.input}
                value={it.duration}
                onChange={(e) => updateItem(i, 'duration', e.target.value)}
                placeholder="7 días"
              />
            </div>
            <button
              type="button"
              className={s.rxRemove}
              onClick={() => removeItem(i)}
              disabled={items.length === 1}
              title="Quitar medicamento"
            >
              ✕
            </button>
          </div>
        ))}

        <button type="button" className={s.rxAdd} onClick={addItem}>
          + Agregar medicamento
        </button>

        <div className={s.rxField}>
          <label className={s.detailLabel}>Indicaciones generales</label>
          <textarea
            className={s.textarea}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Indicaciones, recomendaciones, control…"
            rows={3}
          />
        </div>

        {error && <p className={s.error}>{error}</p>}

        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" onClick={handleSave}>Emitir receta</ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}
