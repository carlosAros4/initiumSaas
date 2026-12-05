import { useEffect, useState } from 'react';
import CenterModal from '../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import { useCallApi } from '../../../../hooks/useCallApi';
import s from './ClientProfile.module.css';

interface CreatePetModalProps {
  open: boolean;
  clientId: number;
  onClose: () => void;
  onSaved: () => void;
}

interface PetForm {
  name: string;
  species: string;
  breed: string;
  sex: 'MALE' | 'FEMALE' | '';
  birthDate: string;
  weightKg: string;
  color: string;
}

const EMPTY_FORM: PetForm = {
  name: '',
  species: '',
  breed: '',
  sex: '',
  birthDate: '',
  weightKg: '',
  color: '',
};

export default function CreatePetModal({ open, clientId, onClose, onSaved }: CreatePetModalProps) {
  const { fetcher } = useCallApi();

  const [form, setForm] = useState<PetForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Limpia el form cada vez que el modal se abre
  useEffect(() => {
    if (!open) return;
    const reset = () => {
      setForm(EMPTY_FORM);
      setError('');
    };
    reset();
  }, [open]);

  const handleClose = () => {
    setError('');
    onClose();
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setError('El nombre es obligatorio'); return; }
    if (!form.species.trim()) { setError('La especie es obligatoria'); return; }

    setSaving(true);
    setError('');
    try {
      await fetcher({
        clientType: 'InitiumSaaS-Private',
        path: 'pets',
        method: 'POST',
        body: {
          clientId,
          name: form.name.trim(),
          species: form.species.trim(),
          breed: form.breed.trim() || undefined,
          sex: form.sex || undefined,
          birthDate: form.birthDate || undefined,
          weightKg: form.weightKg ? parseFloat(form.weightKg) : undefined,
          color: form.color.trim() || undefined,
        },
      });
      onSaved();
    } catch {
      setError('No se pudo crear la mascota');
    }
    setSaving(false);
  };

  return (
    <CenterModal
      open={open}
      onClose={handleClose}
      title="Nueva mascota"
    >
      <div className={s.form}>
        <div className={s.formRow}>
          <div className={s.formField}>
            <label className={s.label}>Nombre *</label>
            <input
              className={s.input}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Nombre de la mascota"
            />
          </div>
          <div className={s.formField}>
            <label className={s.label}>Especie *</label>
            <input
              className={s.input}
              value={form.species}
              onChange={(e) => setForm((f) => ({ ...f, species: e.target.value }))}
              placeholder="Perro, Gato, Ave…"
            />
          </div>
        </div>

        <div className={s.formRow}>
          <div className={s.formField}>
            <label className={s.label}>Raza</label>
            <input
              className={s.input}
              value={form.breed}
              onChange={(e) => setForm((f) => ({ ...f, breed: e.target.value }))}
              placeholder="Labrador, Siamés…"
            />
          </div>
          <div className={s.formField}>
            <label className={s.label}>Sexo</label>
            <select
              className={s.select}
              value={form.sex}
              onChange={(e) => setForm((f) => ({ ...f, sex: e.target.value as 'MALE' | 'FEMALE' | '' }))}
              style={{ minWidth: 0 }}
            >
              <option value="">Sin especificar</option>
              <option value="MALE">Macho</option>
              <option value="FEMALE">Hembra</option>
            </select>
          </div>
        </div>

        <div className={s.formRow}>
          <div className={s.formField}>
            <label className={s.label}>Fecha de nacimiento</label>
            <input
              className={s.input}
              type="date"
              value={form.birthDate}
              onChange={(e) => setForm((f) => ({ ...f, birthDate: e.target.value }))}
            />
          </div>
          <div className={s.formField}>
            <label className={s.label}>Peso (kg)</label>
            <input
              className={s.input}
              type="number"
              min="0"
              step="0.1"
              value={form.weightKg}
              onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))}
              placeholder="4.5"
            />
          </div>
        </div>

        <div className={s.formField}>
          <label className={s.label}>Color</label>
          <input
            className={s.input}
            value={form.color}
            onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
            placeholder="Negro, Blanco, Atigrado…"
          />
        </div>

        {error && <p className={s.error}>{error}</p>}

        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={handleClose}>
            Cancelar
          </ButtonInitium>
          <ButtonInitium
            size="sm"
            onClick={handleSave}
            loading={saving}
            disabled={!form.name.trim() || !form.species.trim()}
          >
            {saving ? 'Guardando…' : 'Crear mascota'}
          </ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}
