import { useEffect, useState } from 'react';
import CenterModal from '../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import { useCallApi } from '../../../../hooks/useCallApi';
import s from './ClientProfile.module.css';
import { useSpeciesCatalog } from '../../../../hooks/useSpeciesCatalog';
import { BreedSelect, SpeciesSelect, breedBelongsTo } from '../settings/module/species/components/SpeciesSelects';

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
  const species = useSpeciesCatalog();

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
    // Con el catálogo disponible, la especie y la raza deben venir de la lista (o crearse desde el selector)
    if (!species.error && !species.loading) {
      if (!species.findSpecies(form.species)) { setError('Elige la especie de la lista o créala con «Crear especie»'); return; }
      if (!breedBelongsTo(species, form.species, form.breed)) { setError('Elige la raza de la lista o créala con «Crear raza»'); return; }
    }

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
            <label className={s.label} htmlFor="new-pet-species">Especie *</label>
            <SpeciesSelect
              id="new-pet-species"
              catalog={species}
              value={form.species}
              onChange={(v) => setForm((f) => ({
                ...f,
                species: v,
                // si la raza elegida no es de la nueva especie, se limpia
                breed: breedBelongsTo(species, v, f.breed) ? f.breed : '',
              }))}
            />
          </div>
        </div>

        <div className={s.formRow}>
          <div className={s.formField}>
            <label className={s.label} htmlFor="new-pet-breed">Raza</label>
            <BreedSelect
              id="new-pet-breed"
              catalog={species}
              species={form.species}
              value={form.breed}
              onChange={(v) => setForm((f) => ({ ...f, breed: v }))}
              onSpeciesChange={(v) => setForm((f) => ({ ...f, species: v }))}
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
