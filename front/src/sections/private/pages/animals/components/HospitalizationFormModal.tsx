import { useEffect, useState } from 'react';
import a from '../Animals.module.css';
import s from './PetHealth.module.css';
import CenterModal from '../../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../../transversal/ui/Alert/Alert';
import { useCallApi } from '../../../../../hooks/useCallApi';
import { apiErrorMessage } from '../../../../../utils/apiError';
import { nowLocalIso } from '../../../../../utils/date';
import type { PetHospitalization, PetHospitalizationBody } from '../../../../../types/petClinical';

interface Props {
  open: boolean;
  petId: number;
  /** null = nuevo ingreso */
  hospitalization: PetHospitalization | null;
  onClose: () => void;
  onSaved: (hospitalization: PetHospitalization) => void;
}

interface Form { admittedAt: string; reason: string; diagnosis: string; plan: string; cage: string }
type Errors = Partial<Record<keyof Form, string>>;

const orNull = (v: string) => (v.trim() === '' ? null : v.trim());

const toForm = (h: PetHospitalization | null): Form => ({
  admittedAt: h?.admittedAt ?? nowLocalIso(),
  reason: h?.reason ?? '',
  diagnosis: h?.diagnosis ?? '',
  plan: h?.plan ?? '',
  cage: h?.cage ?? '',
});

export default function HospitalizationFormModal({ open, petId, hospitalization, onClose, onSaved }: Props) {
  const { fetcher } = useCallApi();
  const [form, setForm] = useState<Form>(() => toForm(null));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const reset = () => { setForm(toForm(hospitalization)); setErrors({}); setError(''); };
    reset();
  }, [open, hospitalization]);

  const set = (key: keyof Form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const handleSave = async () => {
    const found: Errors = {};
    if (!form.reason.trim()) found.reason = 'El motivo es obligatorio';
    if (!form.admittedAt) found.admittedAt = 'La fecha de ingreso es obligatoria';
    else if (form.admittedAt.slice(0, 10) > nowLocalIso().slice(0, 10)) found.admittedAt = 'No puede ser futura';
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    const body: PetHospitalizationBody = {
      admittedAt: form.admittedAt,
      reason: form.reason.trim(),
      diagnosis: orNull(form.diagnosis),
      plan: orNull(form.plan),
      cage: orNull(form.cage),
    };

    setSaving(true);
    setError('');
    try {
      const saved = await fetcher<PetHospitalization>({
        clientType: 'InitiumSaaS-Private',
        path: hospitalization ? `pets/${petId}/hospitalizations/${hospitalization.id}` : `pets/${petId}/hospitalizations`,
        method: hospitalization ? 'PUT' : 'POST',
        body,
      });
      onSaved(saved);
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo guardar la hospitalización'));
    } finally {
      setSaving(false);
    }
  };

  const inputCls = (key: keyof Form) => `${a.input}${errors[key] ? ` ${s.inputError}` : ''}`;

  return (
    <CenterModal open={open} onClose={onClose} title={hospitalization ? 'Editar hospitalización' : 'Hospitalizar'} width="720px">
      {error && <AlertInitium variant="error" message={error} />}
      <div className={s.form}>
        <div className={s.formGrid}>
          <div className={s.field}>
            <label className={s.label}>Fecha y hora de ingreso *</label>
            <input className={inputCls('admittedAt')} type="datetime-local" value={form.admittedAt}
              max={nowLocalIso()} onChange={(e) => set('admittedAt', e.target.value)} />
            {errors.admittedAt && <span className={s.fieldError}>{errors.admittedAt}</span>}
          </div>
          <div className={s.field}>
            <label className={s.label}>Jaula / box</label>
            <input className={a.input} value={form.cage} maxLength={50} placeholder="Box 3"
              onChange={(e) => set('cage', e.target.value)} />
          </div>
          <div className={`${s.field} ${s.fieldFull}`}>
            <label className={s.label}>Motivo de hospitalización *</label>
            <input className={inputCls('reason')} value={form.reason} maxLength={255}
              placeholder="Gastroenteritis aguda, post operatorio…" onChange={(e) => set('reason', e.target.value)} />
            {errors.reason && <span className={s.fieldError}>{errors.reason}</span>}
          </div>
          <div className={`${s.field} ${s.fieldFull}`}>
            <label className={s.label}>Diagnóstico</label>
            <textarea className={a.textarea} rows={3} maxLength={5000} value={form.diagnosis}
              onChange={(e) => set('diagnosis', e.target.value)} />
          </div>
          <div className={`${s.field} ${s.fieldFull}`}>
            <label className={s.label}>Plan de tratamiento</label>
            <textarea className={a.textarea} rows={3} maxLength={5000} value={form.plan}
              placeholder="Fluidoterapia, ayuno, controles cada 4 horas…" onChange={(e) => set('plan', e.target.value)} />
          </div>
        </div>
        {!hospitalization && <p className={s.hint}>La sucursal y el veterinario se registran con tu sesión actual.</p>}
        <div className={a.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose} disabled={saving}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" onClick={handleSave} loading={saving}>
            {hospitalization ? 'Guardar cambios' : 'Hospitalizar'}
          </ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}
