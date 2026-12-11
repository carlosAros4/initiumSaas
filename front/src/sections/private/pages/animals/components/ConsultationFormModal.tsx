import { useEffect, useState } from 'react';
import a from '../Animals.module.css';
import s from './PetHealth.module.css';
import c from './Clinical.module.css';
import CenterModal from '../../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../../transversal/ui/Alert/Alert';
import { useCallApi } from '../../../../../hooks/useCallApi';
import { apiErrorMessage } from '../../../../../utils/apiError';
import { nowLocalIso } from '../../../../../utils/date';
import {
  EXAM_STATUS_LABEL,
  type ConsultationExam,
  type ExamStatus,
  type PetConsultation,
  type PetConsultationBody,
} from '../../../../../types/petClinical';

interface Props {
  open: boolean;
  petId: number;
  /** null = nueva consulta */
  consultation: PetConsultation | null;
  onClose: () => void;
  onSaved: (consultation: PetConsultation) => void;
}

interface ExamForm { name: string; result: string; status: ExamStatus }

interface Form {
  consultedAt: string;
  reason: string;
  anamnesis: string;
  temperatureC: string;
  heartRate: string;
  respRate: string;
  weightKg: string;
  physicalExam: string;
  diagnosis: string;
  treatment: string;
  prognosis: string;
  exams: ExamForm[];
}

type Errors = Partial<Record<keyof Form, string>>;

const str = (v: string | number | null | undefined) => (v == null ? '' : String(v));
const orNull = (v: string) => (v.trim() === '' ? null : v.trim());
const numOrNull = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));

const toForm = (x: PetConsultation | null): Form => ({
  consultedAt: x?.consultedAt ?? nowLocalIso(),
  reason: x?.reason ?? '',
  anamnesis: str(x?.anamnesis),
  temperatureC: str(x?.temperatureC),
  heartRate: str(x?.heartRate),
  respRate: str(x?.respRate),
  weightKg: str(x?.weightKg),
  physicalExam: str(x?.physicalExam),
  diagnosis: str(x?.diagnosis),
  treatment: str(x?.treatment),
  prognosis: str(x?.prognosis),
  exams: (x?.exams ?? []).map((e) => ({ name: e.name, result: str(e.result), status: e.status })),
});

function validate(f: Form): Errors {
  const e: Errors = {};
  if (!f.reason.trim()) e.reason = 'El motivo es obligatorio';
  if (!f.consultedAt) e.consultedAt = 'La fecha es obligatoria';
  else if (f.consultedAt.slice(0, 10) > nowLocalIso().slice(0, 10)) e.consultedAt = 'No puede ser futura';
  const t = numOrNull(f.temperatureC);
  if (t !== null && (Number.isNaN(t) || t < 25 || t > 45)) e.temperatureC = 'Entre 25 y 45 °C';
  const hr = numOrNull(f.heartRate);
  if (hr !== null && (!Number.isInteger(hr) || hr < 1 || hr > 400)) e.heartRate = 'Entero entre 1 y 400';
  const rr = numOrNull(f.respRate);
  if (rr !== null && (!Number.isInteger(rr) || rr < 1 || rr > 250)) e.respRate = 'Entero entre 1 y 250';
  const w = numOrNull(f.weightKg);
  if (w !== null && (Number.isNaN(w) || w <= 0)) e.weightKg = 'Debe ser mayor a 0';
  return e;
}

export default function ConsultationFormModal({ open, petId, consultation, onClose, onSaved }: Props) {
  const { fetcher } = useCallApi();
  const [form, setForm] = useState<Form>(() => toForm(null));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const reset = () => { setForm(toForm(consultation)); setErrors({}); setError(''); };
    reset();
  }, [open, consultation]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const setExam = (i: number, key: keyof ExamForm, value: string) =>
    set('exams', form.exams.map((ex, idx) => (idx === i ? { ...ex, [key]: value } : ex)));

  const handleSave = async () => {
    const found = validate(form);
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    const exams: ConsultationExam[] = form.exams
      .filter((ex) => ex.name.trim())
      .map((ex) => ({ name: ex.name.trim(), result: orNull(ex.result), status: ex.status }));
    const body: PetConsultationBody = {
      consultedAt: form.consultedAt,
      reason: form.reason.trim(),
      anamnesis: orNull(form.anamnesis),
      temperatureC: numOrNull(form.temperatureC),
      heartRate: numOrNull(form.heartRate),
      respRate: numOrNull(form.respRate),
      weightKg: numOrNull(form.weightKg),
      physicalExam: orNull(form.physicalExam),
      diagnosis: orNull(form.diagnosis),
      treatment: orNull(form.treatment),
      prognosis: orNull(form.prognosis),
      exams,
    };

    setSaving(true);
    setError('');
    try {
      const saved = await fetcher<PetConsultation>({
        clientType: 'InitiumSaaS-Private',
        path: consultation ? `pets/${petId}/consultations/${consultation.id}` : `pets/${petId}/consultations`,
        method: consultation ? 'PUT' : 'POST',
        body,
      });
      onSaved(saved);
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo guardar la consulta'));
    } finally {
      setSaving(false);
    }
  };

  const inputCls = (key: keyof Form) => `${a.input}${errors[key] ? ` ${s.inputError}` : ''}`;
  const fieldError = (key: keyof Form) => (errors[key] ? <span className={s.fieldError}>{errors[key]}</span> : null);
  const textArea = (key: 'anamnesis' | 'physicalExam' | 'diagnosis' | 'treatment', label: string, placeholder: string) => (
    <div className={`${s.field} ${s.fieldFull}`}>
      <label className={s.label}>{label}</label>
      <textarea className={a.textarea} rows={3} maxLength={5000} value={form[key]} placeholder={placeholder}
        onChange={(e) => set(key, e.target.value)} />
    </div>
  );

  return (
    <CenterModal open={open} onClose={onClose} title={consultation ? 'Editar consulta' : 'Nueva consulta médica'} width="820px">
      {error && <AlertInitium variant="error" message={error} />}
      <div className={s.form}>
        <div className={s.formGrid}>
          <div className={s.field}>
            <label className={s.label}>Fecha y hora *</label>
            <input className={inputCls('consultedAt')} type="datetime-local" value={form.consultedAt}
              max={nowLocalIso()} onChange={(e) => set('consultedAt', e.target.value)} />
            {fieldError('consultedAt')}
          </div>
          <div className={s.field}>
            <label className={s.label}>Motivo de consulta *</label>
            <input className={inputCls('reason')} value={form.reason} maxLength={255}
              placeholder="Control anual, vómitos, cojera…" onChange={(e) => set('reason', e.target.value)} />
            {fieldError('reason')}
          </div>
          {textArea('anamnesis', 'Anamnesis', 'Historia relatada por el tutor, evolución, alimentación…')}
        </div>

        <p className={s.groupTitle}>Signos vitales</p>
        <div className={c.vitalsGrid}>
          <div className={s.field}>
            <label className={s.label}>Temperatura (°C)</label>
            <input className={inputCls('temperatureC')} inputMode="decimal" value={form.temperatureC}
              placeholder="38.5" onChange={(e) => set('temperatureC', e.target.value)} />
            {fieldError('temperatureC')}
          </div>
          <div className={s.field}>
            <label className={s.label}>Frec. cardíaca (lpm)</label>
            <input className={inputCls('heartRate')} inputMode="numeric" value={form.heartRate}
              placeholder="110" onChange={(e) => set('heartRate', e.target.value)} />
            {fieldError('heartRate')}
          </div>
          <div className={s.field}>
            <label className={s.label}>Frec. respiratoria (rpm)</label>
            <input className={inputCls('respRate')} inputMode="numeric" value={form.respRate}
              placeholder="24" onChange={(e) => set('respRate', e.target.value)} />
            {fieldError('respRate')}
          </div>
          <div className={s.field}>
            <label className={s.label}>Peso (kg)</label>
            <input className={inputCls('weightKg')} inputMode="decimal" value={form.weightKg}
              placeholder="12.4" onChange={(e) => set('weightKg', e.target.value)} />
            {fieldError('weightKg')}
          </div>
        </div>
        {!consultation && <p className={s.hint}>El peso registrado actualiza el peso de la ficha.</p>}

        <div className={s.formGrid}>
          {textArea('physicalExam', 'Examen físico', 'Mucosas, hidratación, linfonodos, auscultación…')}
          {textArea('diagnosis', 'Diagnóstico', 'Diagnóstico presuntivo o definitivo')}
          {textArea('treatment', 'Tratamiento', 'Tratamiento indicado en la consulta')}
          <div className={`${s.field} ${s.fieldFull}`}>
            <label className={s.label}>Pronóstico</label>
            <input className={a.input} value={form.prognosis} maxLength={255} placeholder="Favorable, reservado…"
              onChange={(e) => set('prognosis', e.target.value)} />
          </div>
        </div>

        <div className={c.sectionHead}>
          <p className={s.groupTitle}>Exámenes complementarios</p>
          <button type="button" className={a.rxAdd}
            onClick={() => set('exams', [...form.exams, { name: '', result: '', status: 'PENDING' }])}>
            + Agregar examen
          </button>
        </div>
        {form.exams.length === 0 && <p className={s.hint}>Sin exámenes solicitados.</p>}
        {form.exams.map((ex, i) => (
          <div key={i} className={c.repeatRow}>
            <div className={s.field}>
              <label className={s.label}>Examen</label>
              <input className={a.input} value={ex.name} maxLength={150} placeholder="Hemograma, perfil bioquímico…"
                onChange={(e) => setExam(i, 'name', e.target.value)} />
            </div>
            <div className={s.field}>
              <label className={s.label}>Resultado</label>
              <input className={a.input} value={ex.result} maxLength={500}
                onChange={(e) => setExam(i, 'result', e.target.value)} />
            </div>
            <div className={s.field}>
              <label className={s.label}>Estado</label>
              <select className={`${a.select} ${c.selectFit}`} value={ex.status}
                onChange={(e) => setExam(i, 'status', e.target.value)}>
                {(Object.keys(EXAM_STATUS_LABEL) as ExamStatus[]).map((k) => (
                  <option key={k} value={k}>{EXAM_STATUS_LABEL[k]}</option>
                ))}
              </select>
            </div>
            <button type="button" className={a.rxRemove} title="Quitar examen"
              onClick={() => set('exams', form.exams.filter((_, idx) => idx !== i))}>
              ✕
            </button>
          </div>
        ))}

        {!consultation && <p className={s.hint}>La sucursal y el veterinario se registran con tu sesión actual.</p>}
        <div className={a.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose} disabled={saving}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" onClick={handleSave} loading={saving}>
            {consultation ? 'Guardar cambios' : 'Registrar consulta'}
          </ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}
