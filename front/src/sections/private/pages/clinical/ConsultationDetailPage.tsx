import { useCallback, useEffect, useMemo, useState } from 'react';
import s from './Clinical.module.css';
import Spinner from '../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../transversal/ui/Alert/Alert';
import CenterModal from '../../../transversal/modal/central/CenterModal';
import PrescriptionModal from '../animals/components/PrescriptionModal';
import PrescriptionCard from '../animals/components/PrescriptionCard';
import DocumentUploadModal from '../animals/components/DocumentUploadModal';
import { usePetDownloads } from '../animals/components/usePetDownloads';
import { useCallApi } from '../../../../hooks/useCallApi';
import { useSession } from '../../../../hooks/useSession';
import { apiErrorMessage } from '../../../../utils/apiError';
import { formatDateTime } from '../../../../utils/date';
import {
  CONSULTATION_STATUS_LABEL,
  CONSULTATION_TYPE_LABEL,
  DOCUMENT_TYPE_LABEL,
  EXAM_STATUS_LABEL,
  type ConsultationDetail,
  type ConsultationExam,
  type ConsultationType,
  type ExamStatus,
  type PetDocument,
  type PrescriptionOrigin,
} from '../../../../types/petClinical';
import { numOrNull, numToInput, orNull, sexLabel, speciesEmoji } from './clinical.utils';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';

interface Props {
  consultationId: number;
  onBack: () => void;
}

type ModalType = 'exam' | 'prescription' | 'document' | null;
const TYPES = Object.keys(CONSULTATION_TYPE_LABEL) as ConsultationType[];

/** Campos editables de la consulta (los números van como texto mientras se editan) */
interface ConsultationForm {
  consultedAt: string;
  type: ConsultationType;
  reason: string;
  anamnesis: string;
  temperatureC: string;
  heartRate: string;
  respRate: string;
  weightKg: string;
  bodyCondition: string;
  physicalExam: string;
  diagnosis: string;
  differentials: string;
  treatment: string;
  prognosis: string;
  nextControlAt: string;
}

type FormErrors = Partial<Record<keyof ConsultationForm, string>>;

const toForm = (c: ConsultationDetail): ConsultationForm => ({
  consultedAt: c.consultedAt,
  type: c.type,
  reason: c.reason,
  anamnesis: c.anamnesis ?? '',
  temperatureC: numToInput(c.temperatureC),
  heartRate: numToInput(c.heartRate),
  respRate: numToInput(c.respRate),
  weightKg: numToInput(c.weightKg),
  bodyCondition: c.bodyCondition ?? '',
  physicalExam: c.physicalExam ?? '',
  diagnosis: c.diagnosis ?? '',
  differentials: c.differentials ?? '',
  treatment: c.treatment ?? '',
  prognosis: c.prognosis ?? '',
  nextControlAt: c.nextControlAt ?? '',
});

const examBody = (e: ConsultationExam) => ({ name: e.name, result: e.result, status: e.status });

export default function ConsultationDetailPage({ consultationId, onBack }: Props) {
  const { fetcher } = useCallApi();
  const { access } = useSession();

  const [data, setData] = useState<ConsultationDetail | null>(null);
  const [documents, setDocuments] = useState<PetDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modal, setModal] = useState<ModalType>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState<ConsultationForm | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  const petId = data?.patient.petId ?? 0;
  const downloads = usePetDownloads(petId, data?.patient.name ?? 'mascota');

  const loadDocuments = useCallback((pid: number) => {
    fetcher<PetDocument[]>({ clientType: 'InitiumSaaS-Private', path: `pets/${pid}/documents`, method: 'GET' })
      .then((docs) => setDocuments((docs ?? []).filter((d) => d.consultationId === consultationId)))
      .catch(() => setDocuments([]));
  }, [fetcher, consultationId]);

  useEffect(() => {
    const load = () => {
      setIsLoading(true);
      setLoadError('');
      fetcher<ConsultationDetail>({ clientType: 'InitiumSaaS-Private', path: `consultations/${consultationId}`, method: 'GET' })
        .then((c) => {
          setData(c);
          setForm(toForm(c));
          loadDocuments(c.patient.petId);
        })
        .catch((err) => setLoadError(apiErrorMessage(err, 'No se pudo cargar la consulta')))
        .finally(() => setIsLoading(false));
    };
    load();
  }, [fetcher, consultationId, loadDocuments]);

  const prescriptionOrigin = useMemo<PrescriptionOrigin | null>(
    () => (data ? { label: `Consulta: ${data.reason || 'en curso'}`, consultationId: data.id, diagnosis: data.diagnosis } : null),
    [data],
  );

  if (isLoading) return <Spinner size="md" isVisibleModule />;
  if (!data || !form) {
    return (
      <div className={s.page}>
        <button className={s.backBtn} onClick={onBack}><ArrowBackIcon fontSize="small" /> Volver</button>
        <AlertInitium inline variant="error" message={loadError || 'No se pudo cargar la consulta'} />
      </div>
    );
  }

  const isFinished = data.status === 'FINISHED';
  const set = (k: keyof ConsultationForm, v: string) => {
    setForm((f) => (f ? { ...f, [k]: v } : f));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  /** Valida localmente y arma el body del PUT; null si hay errores */
  const buildBody = (requireReason: boolean) => {
    const e: FormErrors = {};
    if (requireReason && !form.reason.trim()) e.reason = 'El motivo es obligatorio para finalizar';
    if (!form.consultedAt) e.consultedAt = 'La fecha es obligatoria';
    const nums = {
      temperatureC: numOrNull(form.temperatureC),
      heartRate: numOrNull(form.heartRate),
      respRate: numOrNull(form.respRate),
      weightKg: numOrNull(form.weightKg),
    };
    (Object.keys(nums) as (keyof typeof nums)[]).forEach((k) => {
      if (form[k].trim() && nums[k] === null) e[k] = 'Debe ser un número';
    });
    if (form.heartRate.trim() && nums.heartRate !== null && !Number.isInteger(nums.heartRate)) e.heartRate = 'Debe ser un entero';
    if (form.respRate.trim() && nums.respRate !== null && !Number.isInteger(nums.respRate)) e.respRate = 'Debe ser un entero';
    if (form.nextControlAt && form.nextControlAt < form.consultedAt.slice(0, 10)) {
      e.nextControlAt = 'No puede ser anterior a la consulta';
    }
    setErrors(e);
    if (Object.keys(e).length > 0) return null;
    return {
      consultedAt: form.consultedAt,
      type: form.type,
      reason: form.reason.trim(),
      anamnesis: orNull(form.anamnesis),
      ...nums,
      bodyCondition: orNull(form.bodyCondition),
      physicalExam: orNull(form.physicalExam),
      diagnosis: orNull(form.diagnosis),
      differentials: orNull(form.differentials),
      treatment: orNull(form.treatment),
      prognosis: orNull(form.prognosis),
      nextControlAt: form.nextControlAt || null,
    };
  };

  const consultationPath = `pets/${petId}/consultations/${data.id}`;

  /** Mantiene el paciente (el PUT devuelve la consulta sin él) */
  const applyUpdate = (updated: Omit<ConsultationDetail, 'patient'>) => {
    const next = { ...updated, patient: data.patient };
    setData(next);
    setForm(toForm(next));
  };

  const saveClinical = async (): Promise<boolean> => {
    const body = buildBody(false);
    if (!body) return false;
    setSaving(true);
    setError('');
    try {
      const updated = await fetcher<ConsultationDetail>({ clientType: 'InitiumSaaS-Private', path: consultationPath, method: 'PUT', body });
      applyUpdate(updated);
      setSavedAt(new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }));
      return true;
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudieron guardar los cambios'));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const finalize = async () => {
    const body = buildBody(true);
    if (!body) return;
    setSaving(true);
    setError('');
    try {
      await fetcher({ clientType: 'InitiumSaaS-Private', path: consultationPath, method: 'PUT', body });
      await fetcher({ clientType: 'InitiumSaaS-Private', path: `${consultationPath}/finalize`, method: 'PUT' });
      onBack();
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo finalizar la consulta'));
      setSaving(false);
    }
  };

  /** Los exámenes se guardan reemplazando la lista completa de la consulta */
  const addExam = async (exam: ConsultationExam) => {
    setSaving(true);
    setError('');
    try {
      const updated = await fetcher<ConsultationDetail>({
        clientType: 'InitiumSaaS-Private',
        path: consultationPath,
        method: 'PUT',
        body: { exams: [...data.exams.map(examBody), examBody(exam)] },
      });
      setData({ ...updated, patient: data.patient });
      setModal(null);
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo registrar el examen'));
    } finally {
      setSaving(false);
    }
  };

  const reloadPrescriptions = () =>
    fetcher<ConsultationDetail>({ clientType: 'InitiumSaaS-Private', path: `consultations/${data.id}`, method: 'GET' })
      .then((c) => setData((prev) => (prev ? { ...prev, prescriptions: c.prescriptions } : prev)))
      .catch(() => undefined);

  const field = (k: keyof ConsultationForm) => ({
    value: form[k],
    disabled: isFinished,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(k, e.target.value),
  });
  const err = (k: keyof ConsultationForm) => errors[k] && <span className={s.error}>{errors[k]}</span>;

  return (
    <div className={s.page}>
      <div className={s.detailTopBar}>
        <button className={s.backBtn} onClick={onBack}><ArrowBackIcon fontSize="small" /> Consultas</button>
        <span className={`${s.statusPill} ${isFinished ? s.pillDone : s.pillActive}`}>{CONSULTATION_STATUS_LABEL[data.status]}</span>
      </div>

      {/* ── Info del paciente ── */}
      <section className={s.patientHero}>
        <div className={s.patientAvatar}>{speciesEmoji(data.patient.species)}</div>
        <div className={s.patientHeroInfo}>
          <h1 className={s.patientHeroName}>{data.patient.name}</h1>
          <span className={s.patientHeroOwner}><PersonOutlinedIcon sx={{ fontSize: 17 }} /> {data.patient.ownerName}</span>
          <div className={s.patientHeroGrid}>
            <div><span className={s.k}>Especie</span><span className={s.v}>{data.patient.species}</span></div>
            <div><span className={s.k}>Raza</span><span className={s.v}>{data.patient.breed ?? '—'}</span></div>
            <div><span className={s.k}>Sexo</span><span className={s.v}>{sexLabel(data.patient.sex)}</span></div>
            <div><span className={s.k}>Sucursal</span><span className={s.v}>{data.branchName ?? '—'}</span></div>
            <div><span className={s.k}>Veterinario</span><span className={s.v}>{data.vetName ?? '—'}</span></div>
            {data.finishedAt && <div><span className={s.k}>Finalizada</span><span className={s.v}>{formatDateTime(data.finishedAt)}</span></div>}
          </div>
        </div>
      </section>

      {error && <AlertInitium variant="error" message={error} />}

      {/* ── Datos de la atención ── */}
      <section className={s.dataPanel}>
        <div className={s.dataPanelHead}><h3 className={s.dataPanelTitle}>Datos de la atención</h3></div>
        <div className={s.form}>
          <div className={s.formRow}>
            <div className={s.formField}><label className={s.label}>Fecha y hora</label>
              <input type="datetime-local" className={s.input} {...field('consultedAt')} />{err('consultedAt')}</div>
            <div className={s.formField}><label className={s.label}>Tipo</label>
              <select className={s.input} {...field('type')}>
                {TYPES.map((t) => <option key={t} value={t}>{CONSULTATION_TYPE_LABEL[t]}</option>)}
              </select></div>
          </div>
          <div className={s.formField}><label className={s.label}>Motivo de consulta {!isFinished && '(obligatorio para finalizar)'}</label>
            <input className={s.input} maxLength={255} {...field('reason')} placeholder="Motivo principal" />{err('reason')}</div>
          <div className={s.formField}><label className={s.label}>Anamnesis</label>
            <textarea className={s.textarea} rows={2} {...field('anamnesis')} /></div>
        </div>
      </section>

      {/* ── Constantes vitales ── */}
      <section className={s.dataPanel}>
        <div className={s.dataPanelHead}><h3 className={s.dataPanelTitle}>Constantes vitales</h3></div>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>Temperatura (°C)</label><input inputMode="decimal" className={s.input} {...field('temperatureC')} placeholder="38.5" />{err('temperatureC')}</div>
          <div className={s.formField}><label className={s.label}>Frec. cardíaca (lpm)</label><input inputMode="numeric" className={s.input} {...field('heartRate')} placeholder="90" />{err('heartRate')}</div>
          <div className={s.formField}><label className={s.label}>Frec. respiratoria (rpm)</label><input inputMode="numeric" className={s.input} {...field('respRate')} placeholder="22" />{err('respRate')}</div>
          <div className={s.formField}><label className={s.label}>Peso (kg)</label><input inputMode="decimal" className={s.input} {...field('weightKg')} placeholder="28" />{err('weightKg')}</div>
          <div className={s.formField}><label className={s.label}>Cond. corporal</label><input className={s.input} maxLength={10} {...field('bodyCondition')} placeholder="5/9" /></div>
        </div>
      </section>

      {/* ── Evaluación clínica ── */}
      <section className={s.dataPanel}>
        <div className={s.dataPanelHead}><h3 className={s.dataPanelTitle}>Evaluación clínica</h3></div>
        <div className={s.form}>
          <div className={s.formField}><label className={s.label}>Examen físico</label>
            <textarea className={s.textarea} rows={2} {...field('physicalExam')} /></div>
          <div className={s.formRow}>
            <div className={s.formField}><label className={s.label}>Diagnóstico</label><input className={s.input} {...field('diagnosis')} /></div>
            <div className={s.formField}><label className={s.label}>Diferenciales</label><input className={s.input} {...field('differentials')} /></div>
          </div>
          <div className={s.formField}><label className={s.label}>Tratamiento</label>
            <textarea className={s.textarea} rows={2} {...field('treatment')} /></div>
          <div className={s.formRow}>
            <div className={s.formField}><label className={s.label}>Pronóstico</label><input className={s.input} maxLength={255} {...field('prognosis')} /></div>
            <div className={s.formField}><label className={s.label}>Próximo control</label><input type="date" className={s.input} {...field('nextControlAt')} />{err('nextControlAt')}</div>
          </div>
          {!isFinished && (
            <div className={s.saveRow}>
              {savedAt && <span className={s.savedHint}>Guardado a las {savedAt}</span>}
              <ButtonInitium size="sm" variant="outlined" loading={saving} onClick={saveClinical}>Guardar cambios</ButtonInitium>
            </div>
          )}
        </div>
      </section>

      {/* ── Acciones ── */}
      <div className={s.actionBar}>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('exam')} disabled={isFinished} startIcon={<ScienceOutlinedIcon fontSize="small" />}>Registrar examen</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('prescription')} disabled={isFinished} startIcon={<ReceiptLongOutlinedIcon fontSize="small" />}>Crear receta</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('document')} startIcon={<AttachFileIcon fontSize="small" />}>Subir documento</ButtonInitium>
        {!isFinished && access('medicalConsultation.finalize') && (
          <ButtonInitium size="sm" loading={saving} onClick={finalize} startIcon={<CheckCircleOutlinedIcon fontSize="small" />}>Finalizar consulta</ButtonInitium>
        )}
      </div>

      {downloads.downloadError && <AlertInitium variant="error" message={downloads.downloadError} />}

      {/* ── Exámenes ── */}
      <Panel title="Exámenes" count={data.exams.length}>
        {data.exams.length === 0 ? <p className={s.muted}>Sin exámenes.</p> : (
          <table className={s.table}>
            <thead><tr><th>Examen</th><th>Resultado</th><th>Estado</th></tr></thead>
            <tbody>{data.exams.map((e, i) => (
              <tr key={e.id ?? i}>
                <td>{e.name}</td><td>{e.result || '—'}</td>
                <td><span className={`${s.chip} ${examClass(e.status, s)}`}>{EXAM_STATUS_LABEL[e.status]}</span></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Panel>

      {/* ── Recetas ── */}
      <Panel title="Recetas emitidas" count={data.prescriptions.length}>
        {data.prescriptions.length === 0 ? <p className={s.muted}>Sin recetas.</p> : (
          data.prescriptions.map((p) => (
            <PrescriptionCard key={p.id} prescription={p} downloading={downloads.busyKey === `rx${p.id}`}
              onDownload={() => downloads.downloadPrescription(p)} />
          ))
        )}
      </Panel>

      {/* ── Documentos ── */}
      <Panel title="Documentos" count={documents.length}>
        {documents.length === 0 ? <p className={s.muted}>Sin documentos.</p> : (
          <table className={s.table}>
            <thead><tr><th>Nombre</th><th>Tipo</th><th>Fecha</th></tr></thead>
            <tbody>{documents.map((d) => (
              <tr key={d.id}>
                <td>
                  <button type="button" className={s.fileLink} disabled={downloads.busyKey === `doc${d.id}`}
                    onClick={() => downloads.downloadDocument(d)}>⬇️ {d.name}</button>
                </td>
                <td>{DOCUMENT_TYPE_LABEL[d.type]}</td><td>{formatDateTime(d.createdAt)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Panel>

      {/* ── Modales ── */}
      <ExamModal open={modal === 'exam'} saving={saving} onClose={() => setModal(null)} onSave={addExam} />
      <PrescriptionModal
        open={modal === 'prescription'}
        petId={petId}
        origin={prescriptionOrigin}
        downloading={downloads.busyKey?.startsWith('rx') ?? false}
        onClose={() => setModal(null)}
        onSaved={() => { reloadPrescriptions(); }}
        onDownload={(rx) => downloads.downloadPrescription(rx)}
      />
      <DocumentUploadModal
        open={modal === 'document'}
        petId={petId}
        consultations={[data]}
        hospitalizations={[]}
        defaultLink={`c:${data.id}`}
        onClose={() => setModal(null)}
        onSaved={() => { setModal(null); loadDocuments(petId); }}
      />
    </div>
  );
}

function Panel({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <section className={s.dataPanel}>
      <div className={s.dataPanelHead}>
        <h3 className={s.dataPanelTitle}>{title}</h3>
        <span className={s.dataPanelCount}>{count}</span>
      </div>
      {children}
    </section>
  );
}

function ExamModal({ open, saving, onClose, onSave }: {
  open: boolean; saving: boolean; onClose: () => void;
  onSave: (e: ConsultationExam) => void;
}) {
  const [f, setF] = useState<{ name: string; result: string; status: ExamStatus }>({ name: '', result: '', status: 'PENDING' });
  useEffect(() => {
    if (!open) return;
    const reset = () => setF({ name: '', result: '', status: 'PENDING' });
    reset();
  }, [open]);
  return (
    <CenterModal open={open} onClose={onClose} title="Registrar examen" width="560px">
      <div className={s.form}>
        <div className={s.formField}><label className={s.label}>Nombre del examen *</label><input className={s.input} maxLength={150} value={f.name} onChange={(e) => setF((p) => ({ ...p, name: e.target.value }))} placeholder="Ej: Hemograma" /></div>
        <div className={s.formField}><label className={s.label}>Resultado</label><textarea className={s.textarea} rows={2} maxLength={500} value={f.result} onChange={(e) => setF((p) => ({ ...p, result: e.target.value }))} /></div>
        <div className={s.formField}><label className={s.label}>Estado</label>
          <select className={s.input} value={f.status} onChange={(e) => setF((p) => ({ ...p, status: e.target.value as ExamStatus }))}>
            {(Object.keys(EXAM_STATUS_LABEL) as ExamStatus[]).map((st) => <option key={st} value={st}>{EXAM_STATUS_LABEL[st]}</option>)}
          </select></div>
        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" loading={saving} disabled={!f.name.trim()}
            onClick={() => onSave({ name: f.name.trim(), result: orNull(f.result), status: f.status })}>Registrar</ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}

function examClass(status: ExamStatus, s: Record<string, string>): string {
  if (status === 'NORMAL') return s.chipOk;
  if (status === 'ALTERED') return s.chipDanger;
  return s.chipWarn;
}
