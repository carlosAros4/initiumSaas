import { useEffect, useState } from 'react';
import a from '../Animals.module.css';
import s from './PetHealth.module.css';
import CenterModal from '../../../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../../../transversal/ui/Alert/Alert';
import { useCallApi } from '../../../../../../hooks/useCallApi';
import { apiErrorMessage } from '../../../../../../utils/apiError';
import { todayIso } from '../../../../../../utils/date';
import type { PetDetail, PetSex, UpdatePetBody } from '../../../../../../types/pet';
import { useSpeciesCatalog } from '../../../../../../hooks/useSpeciesCatalog';
import { BreedSelect, SpeciesSelect, breedBelongsTo } from '../../../settings/module/species/components/SpeciesSelects';

interface EditPetModalProps {
  open: boolean;
  pet: PetDetail;
  onClose: () => void;
  onSaved: () => void;
}

interface PetForm {
  name: string;
  species: string;
  breed: string;
  sex: PetSex | '';
  birthDate: string;
  weightKg: string;
  color: string;
  neutered: boolean;
  microchip: string;
  nationalRegistry: string;
  diet: string;
  distinctiveMarks: string;
  alertNote: string;
  deceased: boolean;
  deceasedAt: string;
  deceasedReason: string;
}

type FormErrors = Partial<Record<keyof PetForm, string>>;

const toForm = (p: PetDetail): PetForm => ({
  name: p.name,
  species: p.species,
  breed: p.breed ?? '',
  sex: p.sex ?? '',
  birthDate: p.birthDate ?? '',
  weightKg: p.weightKg != null ? String(p.weightKg) : '',
  color: p.color ?? '',
  neutered: p.neutered,
  microchip: p.microchip ?? '',
  nationalRegistry: p.nationalRegistry ?? '',
  diet: p.diet ?? '',
  distinctiveMarks: p.distinctiveMarks ?? '',
  alertNote: p.alertNote ?? '',
  deceased: !!p.deceasedAt,
  deceasedAt: p.deceasedAt ?? '',
  deceasedReason: p.deceasedReason ?? '',
});

const orNull = (v: string) => (v.trim() === '' ? null : v.trim());

function validate(f: PetForm): FormErrors {
  const errors: FormErrors = {};
  const today = todayIso();
  if (!f.name.trim()) errors.name = 'El nombre es obligatorio';
  if (!f.species.trim()) errors.species = 'La especie es obligatoria';
  if (f.birthDate && f.birthDate > today) errors.birthDate = 'No puede ser una fecha futura';
  if (f.weightKg && !(Number(f.weightKg) > 0)) errors.weightKg = 'Debe ser mayor a 0';
  if (f.microchip.trim() && !/^[0-9]{9,15}$/.test(f.microchip.trim())) {
    errors.microchip = 'Entre 9 y 15 dígitos';
  }
  if (f.deceased) {
    if (!f.deceasedAt) errors.deceasedAt = 'Indica la fecha';
    else if (f.deceasedAt > today) errors.deceasedAt = 'No puede ser una fecha futura';
    else if (f.birthDate && f.deceasedAt < f.birthDate) errors.deceasedAt = 'Es anterior al nacimiento';
  }
  return errors;
}

export default function EditPetModal({ open, pet, onClose, onSaved }: EditPetModalProps) {
  const { fetcher } = useCallApi();
  const [form, setForm] = useState<PetForm>(() => toForm(pet));
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const species = useSpeciesCatalog();

  // Recarga el formulario con los datos actuales cada vez que se abre
  useEffect(() => {
    if (!open) return;
    const reset = () => {
      setForm(toForm(pet));
      setErrors({});
      setError('');
    };
    reset();
  }, [open, pet]);

  const set = <K extends keyof PetForm>(key: K, value: PetForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const handleSave = async () => {
    const found = validate(form);
    // Si cambió la especie o la raza, debe venir del catálogo (o crearse desde el selector).
    // Los valores antiguos sin cambios se respetan aunque no estén en el catálogo.
    if (!species.error && !species.loading) {
      const speciesChanged = form.species.trim() !== pet.species;
      const breedChanged = form.breed.trim() !== (pet.breed ?? '');
      if (!found.species && speciesChanged && !species.findSpecies(form.species)) {
        found.species = 'Elige la especie de la lista o créala';
      }
      if ((speciesChanged || breedChanged) && !breedBelongsTo(species, form.species, form.breed)) {
        found.breed = 'Elige la raza de la lista o créala';
      }
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: UpdatePetBody = {
      name: form.name.trim(),
      species: form.species.trim(),
      breed: orNull(form.breed),
      sex: form.sex || null,
      birthDate: form.birthDate || null,
      weightKg: form.weightKg ? Number(form.weightKg) : null,
      color: orNull(form.color),
      neutered: form.neutered,
      microchip: orNull(form.microchip),
      nationalRegistry: orNull(form.nationalRegistry),
      diet: orNull(form.diet),
      distinctiveMarks: orNull(form.distinctiveMarks),
      alertNote: orNull(form.alertNote),
      deceasedAt: form.deceased ? form.deceasedAt : null,
      deceasedReason: form.deceased ? orNull(form.deceasedReason) : null,
    };

    setSaving(true);
    setError('');
    try {
      await fetcher<{ message: string }>({
        clientType: 'InitiumSaaS-Private',
        path: `pets/${pet.id}`,
        method: 'PUT',
        body,
      });
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo guardar la ficha de la mascota'));
    } finally {
      setSaving(false);
    }
  };

  const inputCls = (key: keyof PetForm) => `${a.input}${errors[key] ? ` ${s.inputError}` : ''}`;
  const fieldError = (key: keyof PetForm) =>
    errors[key] ? <span className={s.fieldError}>{errors[key]}</span> : null;

  return (
    <CenterModal open={open} onClose={onClose} title="Editar ficha de la mascota" width="680px">
      <div className={s.form}>
        {error && <AlertInitium variant="error" message={error} />}

        <p className={s.groupTitle}>Identificación</p>
        <div className={s.formGrid}>
          <div className={s.field}>
            <label className={s.label}>Nombre *</label>
            <input className={inputCls('name')} value={form.name} maxLength={150}
              onChange={(e) => set('name', e.target.value)} />
            {fieldError('name')}
          </div>
          <div className={s.field}>
            <label className={s.label} htmlFor="edit-pet-species">Especie *</label>
            <SpeciesSelect
              id="edit-pet-species"
              catalog={species}
              value={form.species}
              invalid={!!errors.species}
              onChange={(v) => {
                set('species', v);
                // si la raza elegida no es de la nueva especie, se limpia
                if (!breedBelongsTo(species, v, form.breed)) set('breed', '');
              }}
            />
            {fieldError('species')}
          </div>
          <div className={s.field}>
            <label className={s.label} htmlFor="edit-pet-breed">Raza</label>
            <BreedSelect
              id="edit-pet-breed"
              catalog={species}
              species={form.species}
              value={form.breed}
              onChange={(v) => set('breed', v)}
              onSpeciesChange={(v) => set('species', v)}
            />
            {fieldError('breed')}
          </div>
          <div className={s.field}>
            <label className={s.label}>Sexo</label>
            <select className={a.input} value={form.sex}
              onChange={(e) => set('sex', e.target.value as PetSex | '')}>
              <option value="">Sin especificar</option>
              <option value="MALE">Macho</option>
              <option value="FEMALE">Hembra</option>
            </select>
          </div>
          <div className={s.field}>
            <label className={s.label}>Microchip</label>
            <input className={inputCls('microchip')} value={form.microchip} inputMode="numeric"
              maxLength={15} placeholder="981000012345678"
              onChange={(e) => set('microchip', e.target.value.replace(/\D/g, ''))} />
            {fieldError('microchip')}
          </div>
          <div className={s.field}>
            <label className={s.label}>N.º Registro Nacional</label>
            <input className={a.input} value={form.nationalRegistry} maxLength={20}
              onChange={(e) => set('nationalRegistry', e.target.value)} />
          </div>
        </div>

        <p className={s.groupTitle}>Datos físicos</p>
        <div className={s.formGrid3}>
          <div className={s.field}>
            <label className={s.label}>Fecha de nacimiento</label>
            <input className={inputCls('birthDate')} type="date" max={todayIso()} value={form.birthDate}
              onChange={(e) => set('birthDate', e.target.value)} />
            {fieldError('birthDate')}
          </div>
          <div className={s.field}>
            <label className={s.label}>Peso (kg)</label>
            <input className={inputCls('weightKg')} type="number" min="0" step="0.1" value={form.weightKg}
              onChange={(e) => set('weightKg', e.target.value)} />
            {fieldError('weightKg')}
          </div>
          <div className={s.field}>
            <label className={s.label}>Color</label>
            <input className={a.input} value={form.color} maxLength={100}
              onChange={(e) => set('color', e.target.value)} />
          </div>
          <div className={`${s.field} ${s.fieldFull}`}>
            <label className={s.label}>Señas particulares</label>
            <input className={a.input} value={form.distinctiveMarks} maxLength={255}
              placeholder="Mancha blanca en el pecho, oreja cortada…"
              onChange={(e) => set('distinctiveMarks', e.target.value)} />
          </div>
        </div>
        <label className={s.checkRow}>
          <input type="checkbox" checked={form.neutered}
            onChange={(e) => set('neutered', e.target.checked)} />
          Esterilizado(a)
        </label>

        <p className={s.groupTitle}>Cuidados y alertas</p>
        <div className={s.formGrid}>
          <div className={`${s.field} ${s.fieldFull}`}>
            <label className={s.label}>Dieta</label>
            <input className={a.input} value={form.diet} maxLength={255}
              placeholder="Alimento seco adulto, 2 raciones/día"
              onChange={(e) => set('diet', e.target.value)} />
          </div>
          <div className={`${s.field} ${s.fieldFull}`}>
            <label className={s.label}>Alerta para el equipo</label>
            <input className={a.input} value={form.alertNote} maxLength={255}
              placeholder="Agresivo, usar bozal…"
              onChange={(e) => set('alertNote', e.target.value)} />
          </div>
        </div>

        <label className={s.checkRow}>
          <input type="checkbox" checked={form.deceased}
            onChange={(e) => set('deceased', e.target.checked)} />
          Mascota fallecida
        </label>
        {form.deceased && (
          <div className={s.formGrid}>
            <div className={s.field}>
              <label className={s.label}>Fecha de fallecimiento *</label>
              <input className={inputCls('deceasedAt')} type="date" max={todayIso()} value={form.deceasedAt}
                onChange={(e) => set('deceasedAt', e.target.value)} />
              {fieldError('deceasedAt')}
            </div>
            <div className={s.field}>
              <label className={s.label}>Motivo</label>
              <input className={a.input} value={form.deceasedReason} maxLength={255}
                onChange={(e) => set('deceasedReason', e.target.value)} />
            </div>
          </div>
        )}

        <div className={a.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose} disabled={saving}>
            Cancelar
          </ButtonInitium>
          <ButtonInitium size="sm" onClick={handleSave} loading={saving}>
            Guardar ficha
          </ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}
