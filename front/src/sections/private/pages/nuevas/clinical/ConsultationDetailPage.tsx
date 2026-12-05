import { useEffect, useState } from 'react';
import s from './Clinical.module.css';
import Spinner from '../../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import CenterModal from '../../../../transversal/modal/central/CenterModal';
import {
  getConsultation,
  updateConsultation,
  addConsultExam,
  addConsultPrescription,
  addConsultDocument,
  finalizeConsultation,
  BRANCHES,
  VETS,
  type Consultation,
} from './clinical.mock';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CloseIcon from '@mui/icons-material/Close';

interface Props {
  consultationId: number;
  onBack: () => void;
}

type ModalType = 'exam' | 'prescription' | 'document' | null;
const TYPES = ['General', 'Control', 'Urgencia', 'Especialidad'] as const;

export default function ConsultationDetailPage({ consultationId, onBack }: Props) {
  const [data, setData] = useState<Consultation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [modal, setModal] = useState<ModalType>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string>('');

  // Formulario clínico (editable mientras la consulta está en curso)
  const [form, setForm] = useState<Partial<Consultation>>({});

  useEffect(() => {
    setIsLoading(true);
    getConsultation(consultationId)
      .then((c) => {
        setData(c);
        if (c) {
          setForm({
            date: c.date, branch: c.branch, vet: c.vet, type: c.type,
            reason: c.reason, anamnesis: c.anamnesis, vitals: c.vitals,
            physicalExam: c.physicalExam, diagnosis: c.diagnosis,
            differentials: c.differentials, treatment: c.treatment,
            prognosis: c.prognosis, nextControl: c.nextControl,
          });
        }
      })
      .finally(() => setIsLoading(false));
  }, [consultationId]);

  if (isLoading) return <Spinner size="md" isVisibleModule />;
  if (!data) {
    return (
      <div className={s.page}>
        <button className={s.backBtn} onClick={onBack}><ArrowBackIcon fontSize="small" /> Volver</button>
        <div className={s.empty}>No se pudo cargar la consulta.</div>
      </div>
    );
  }

  const isFinished = data.status === 'Finalizada';
  const set = (k: keyof Consultation, v: unknown) => setForm((f) => ({ ...f, [k]: v }));
  const setVital = (k: keyof Consultation['vitals'], v: string) =>
    setForm((f) => ({ ...f, vitals: { ...(f.vitals as Consultation['vitals']), [k]: v } }));

  const saveClinical = async () => {
    setSaving(true);
    const u = await updateConsultation(data.id, form);
    setData(u);
    setSaving(false);
    setSavedAt(new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }));
  };

  const finalize = async () => {
    setSaving(true);
    await updateConsultation(data.id, form);
    const u = await finalizeConsultation(data.id);
    setData(u);
    setSaving(false);
    onBack();
  };

  return (
    <div className={s.page}>
      <div className={s.detailTopBar}>
        <button className={s.backBtn} onClick={onBack}><ArrowBackIcon fontSize="small" /> Consultas</button>
        <span className={`${s.statusPill} ${isFinished ? s.pillDone : s.pillActive}`}>{data.status}</span>
      </div>

      {/* ── Info del paciente ── */}
      <section className={s.patientHero}>
        <div className={s.patientAvatar}>
          {data.patient.species === 'Gato' ? '🐱' : data.patient.species === 'Perro' ? '🐶' : '🐾'}
        </div>
        <div className={s.patientHeroInfo}>
          <h1 className={s.patientHeroName}>{data.patient.name}</h1>
          <span className={s.patientHeroOwner}><PersonOutlinedIcon sx={{ fontSize: 17 }} /> {data.patient.ownerName}</span>
          <div className={s.patientHeroGrid}>
            <div><span className={s.k}>Especie</span><span className={s.v}>{data.patient.species}</span></div>
            <div><span className={s.k}>Raza</span><span className={s.v}>{data.patient.breed}</span></div>
            <div><span className={s.k}>Sexo</span><span className={s.v}>{data.patient.sex}</span></div>
            <div><span className={s.k}>Fecha</span><span className={s.v}>{data.date}</span></div>
          </div>
        </div>
      </section>

      {/* ── Datos de la atención ── */}
      <section className={s.dataPanel}>
        <div className={s.dataPanelHead}><h3 className={s.dataPanelTitle}>Datos de la atención</h3></div>
        <div className={s.form}>
          <div className={s.formRow}>
            <div className={s.formField}><label className={s.label}>Fecha</label>
              <input type="date" className={s.input} value={form.date ?? ''} disabled={isFinished} onChange={(e) => set('date', e.target.value)} /></div>
            <div className={s.formField}><label className={s.label}>Sucursal</label>
              <select className={s.input} value={form.branch ?? ''} disabled={isFinished} onChange={(e) => set('branch', e.target.value)}>
                {BRANCHES.map((b) => <option key={b}>{b}</option>)}
              </select></div>
            <div className={s.formField}><label className={s.label}>Veterinario</label>
              <select className={s.input} value={form.vet ?? ''} disabled={isFinished} onChange={(e) => set('vet', e.target.value)}>
                {VETS.map((v) => <option key={v}>{v}</option>)}
              </select></div>
            <div className={s.formField}><label className={s.label}>Tipo</label>
              <select className={s.input} value={form.type ?? 'General'} disabled={isFinished} onChange={(e) => set('type', e.target.value)}>
                {TYPES.map((t) => <option key={t}>{t}</option>)}
              </select></div>
          </div>
          <div className={s.formField}><label className={s.label}>Motivo de consulta</label>
            <input className={s.input} value={form.reason ?? ''} disabled={isFinished} onChange={(e) => set('reason', e.target.value)} placeholder="Motivo principal" /></div>
          <div className={s.formField}><label className={s.label}>Anamnesis</label>
            <textarea className={s.textarea} rows={2} value={form.anamnesis ?? ''} disabled={isFinished} onChange={(e) => set('anamnesis', e.target.value)} /></div>
        </div>
      </section>

      {/* ── Constantes vitales ── */}
      <section className={s.dataPanel}>
        <div className={s.dataPanelHead}><h3 className={s.dataPanelTitle}>Constantes vitales</h3></div>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>Temperatura</label><input className={s.input} value={form.vitals?.temperature ?? ''} disabled={isFinished} onChange={(e) => setVital('temperature', e.target.value)} placeholder="38.5 °C" /></div>
          <div className={s.formField}><label className={s.label}>Frec. cardíaca</label><input className={s.input} value={form.vitals?.heartRate ?? ''} disabled={isFinished} onChange={(e) => setVital('heartRate', e.target.value)} placeholder="90 lpm" /></div>
          <div className={s.formField}><label className={s.label}>Frec. respiratoria</label><input className={s.input} value={form.vitals?.respRate ?? ''} disabled={isFinished} onChange={(e) => setVital('respRate', e.target.value)} placeholder="22 rpm" /></div>
          <div className={s.formField}><label className={s.label}>Peso</label><input className={s.input} value={form.vitals?.weight ?? ''} disabled={isFinished} onChange={(e) => setVital('weight', e.target.value)} placeholder="28 kg" /></div>
          <div className={s.formField}><label className={s.label}>Cond. corporal</label><input className={s.input} value={form.vitals?.bodyCondition ?? ''} disabled={isFinished} onChange={(e) => setVital('bodyCondition', e.target.value)} placeholder="5/9" /></div>
        </div>
      </section>

      {/* ── Evaluación clínica ── */}
      <section className={s.dataPanel}>
        <div className={s.dataPanelHead}><h3 className={s.dataPanelTitle}>Evaluación clínica</h3></div>
        <div className={s.form}>
          <div className={s.formField}><label className={s.label}>Examen físico</label>
            <textarea className={s.textarea} rows={2} value={form.physicalExam ?? ''} disabled={isFinished} onChange={(e) => set('physicalExam', e.target.value)} /></div>
          <div className={s.formRow}>
            <div className={s.formField}><label className={s.label}>Diagnóstico</label><input className={s.input} value={form.diagnosis ?? ''} disabled={isFinished} onChange={(e) => set('diagnosis', e.target.value)} /></div>
            <div className={s.formField}><label className={s.label}>Diferenciales</label><input className={s.input} value={form.differentials ?? ''} disabled={isFinished} onChange={(e) => set('differentials', e.target.value)} /></div>
          </div>
          <div className={s.formField}><label className={s.label}>Tratamiento</label>
            <textarea className={s.textarea} rows={2} value={form.treatment ?? ''} disabled={isFinished} onChange={(e) => set('treatment', e.target.value)} /></div>
          <div className={s.formRow}>
            <div className={s.formField}><label className={s.label}>Pronóstico</label><input className={s.input} value={form.prognosis ?? ''} disabled={isFinished} onChange={(e) => set('prognosis', e.target.value)} /></div>
            <div className={s.formField}><label className={s.label}>Próximo control</label><input type="date" className={s.input} value={form.nextControl ?? ''} disabled={isFinished} onChange={(e) => set('nextControl', e.target.value)} /></div>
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
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('document')} disabled={isFinished} startIcon={<AttachFileIcon fontSize="small" />}>Subir documento</ButtonInitium>
        {!isFinished && <ButtonInitium size="sm" loading={saving} onClick={finalize} startIcon={<CheckCircleOutlinedIcon fontSize="small" />}>Finalizar consulta</ButtonInitium>}
      </div>

      {/* ── Exámenes ── */}
      <Panel title="Exámenes" count={data.exams.length}>
        {data.exams.length === 0 ? <p className={s.muted}>Sin exámenes.</p> : (
          <table className={s.table}>
            <thead><tr><th>Examen</th><th>Resultado</th><th>Estado</th></tr></thead>
            <tbody>{data.exams.map((e) => (
              <tr key={e.id}><td>{e.name}</td><td>{e.result || '—'}</td><td><span className={s.chip}>{e.status}</span></td></tr>
            ))}</tbody>
          </table>
        )}
      </Panel>

      {/* ── Recetas ── */}
      <Panel title="Recetas emitidas" count={data.prescriptions.length}>
        {data.prescriptions.length === 0 ? <p className={s.muted}>Sin recetas.</p> : (
          data.prescriptions.map((p) => (
            <div key={p.id} className={s.rxCard}>
              <span className={s.rxHead}>{p.date} · {p.vet}</span>
              <ul className={s.rxList}>{p.items.map((it, i) => (
                <li key={i}><strong>{it.drug}</strong> — {it.dose}, {it.frequency}, {it.duration}</li>
              ))}</ul>
              {p.notes && <span className={s.muted}>{p.notes}</span>}
            </div>
          ))
        )}
      </Panel>

      {/* ── Documentos ── */}
      <Panel title="Documentos" count={data.documents.length}>
        {data.documents.length === 0 ? <p className={s.muted}>Sin documentos.</p> : (
          <table className={s.table}>
            <thead><tr><th>Nombre</th><th>Tipo</th><th>Fecha</th></tr></thead>
            <tbody>{data.documents.map((d) => (
              <tr key={d.id}><td><a className={s.fileLink} href="#" onClick={(e) => e.preventDefault()}>⬇️ {d.name}</a></td><td>{d.type}</td><td>{d.date}</td></tr>
            ))}</tbody>
          </table>
        )}
      </Panel>

      {/* ── Modales ── */}
      <ExamModal open={modal === 'exam'} saving={saving} onClose={() => setModal(null)}
        onSave={async (e) => { setSaving(true); const u = await addConsultExam(data.id, e); setData(u); setSaving(false); setModal(null); }} />
      <PrescriptionModal open={modal === 'prescription'} vet={data.vet} saving={saving} onClose={() => setModal(null)}
        onSave={async (p) => { setSaving(true); const u = await addConsultPrescription(data.id, p); setData(u); setSaving(false); setModal(null); }} />
      <DocumentModal open={modal === 'document'} saving={saving} onClose={() => setModal(null)}
        onSave={async (d) => { setSaving(true); const u = await addConsultDocument(data.id, d); setData(u); setSaving(false); setModal(null); }} />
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
  onSave: (e: { name: string; result: string; status: 'Normal' | 'Alterado' | 'Pendiente' }) => void;
}) {
  const [f, setF] = useState({ name: '', result: '', status: 'Pendiente' as 'Normal' | 'Alterado' | 'Pendiente' });
  useEffect(() => { if (open) setF({ name: '', result: '', status: 'Pendiente' }); }, [open]);
  return (
    <CenterModal open={open} onClose={onClose} title="Registrar examen" width="560px">
      <div className={s.form}>
        <div className={s.formField}><label className={s.label}>Nombre del examen *</label><input className={s.input} value={f.name} onChange={(e) => setF((p) => ({ ...p, name: e.target.value }))} placeholder="Ej: Hemograma" /></div>
        <div className={s.formField}><label className={s.label}>Resultado</label><textarea className={s.textarea} rows={2} value={f.result} onChange={(e) => setF((p) => ({ ...p, result: e.target.value }))} /></div>
        <div className={s.formField}><label className={s.label}>Estado</label>
          <select className={s.input} value={f.status} onChange={(e) => setF((p) => ({ ...p, status: e.target.value as typeof p.status }))}>
            <option>Pendiente</option><option>Normal</option><option>Alterado</option>
          </select></div>
        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" loading={saving} disabled={!f.name.trim()} onClick={() => onSave({ name: f.name.trim(), result: f.result.trim(), status: f.status })}>Registrar</ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}

function DocumentModal({ open, saving, onClose, onSave }: {
  open: boolean; saving: boolean; onClose: () => void;
  onSave: (d: { name: string; type: 'Examen' | 'Imagen' | 'Receta' | 'Informe' | 'Consentimiento'; date: string }) => void;
}) {
  const [f, setF] = useState({ name: '', type: 'Informe' as 'Examen' | 'Imagen' | 'Receta' | 'Informe' | 'Consentimiento' });
  useEffect(() => { if (open) setF({ name: '', type: 'Informe' }); }, [open]);
  return (
    <CenterModal open={open} onClose={onClose} title="Subir documento" width="520px">
      <div className={s.form}>
        <div className={s.formField}><label className={s.label}>Nombre del archivo *</label><input className={s.input} value={f.name} onChange={(e) => setF((p) => ({ ...p, name: e.target.value }))} placeholder="informe.pdf" /></div>
        <div className={s.formField}><label className={s.label}>Tipo</label>
          <select className={s.input} value={f.type} onChange={(e) => setF((p) => ({ ...p, type: e.target.value as typeof p.type }))}>
            <option>Informe</option><option>Examen</option><option>Imagen</option><option>Receta</option><option>Consentimiento</option>
          </select></div>
        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" loading={saving} disabled={!f.name.trim()} onClick={() => onSave({ name: f.name.trim(), type: f.type, date: new Date().toISOString().slice(0, 10) })}>Subir</ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}

function PrescriptionModal({ open, vet, saving, onClose, onSave }: {
  open: boolean; vet: string; saving: boolean; onClose: () => void;
  onSave: (p: { date: string; vet: string; items: { drug: string; dose: string; frequency: string; duration: string }[]; notes: string }) => void;
}) {
  const empty = { drug: '', dose: '', frequency: '', duration: '' };
  const [items, setItems] = useState([{ ...empty }]);
  const [notes, setNotes] = useState('');
  useEffect(() => { if (open) { setItems([{ ...empty }]); setNotes(''); } }, [open]);
  const upd = (i: number, k: keyof typeof empty, v: string) => setItems((p) => p.map((it, idx) => idx === i ? { ...it, [k]: v } : it));
  const add = () => setItems((p) => [...p, { ...empty }]);
  const rm = (i: number) => setItems((p) => p.length === 1 ? p : p.filter((_, idx) => idx !== i));
  const valid = items.some((it) => it.drug.trim());
  return (
    <CenterModal open={open} onClose={onClose} title="Crear receta" width="760px">
      <div className={s.form}>
        {items.map((it, i) => (
          <div key={i} className={s.rxRow}>
            <div className={s.formField}><label className={s.label}>Medicamento *</label><input className={s.input} value={it.drug} onChange={(e) => upd(i, 'drug', e.target.value)} placeholder="Amoxicilina 250 mg" /></div>
            <div className={s.formField}><label className={s.label}>Dosis</label><input className={s.input} value={it.dose} onChange={(e) => upd(i, 'dose', e.target.value)} placeholder="1 comp." /></div>
            <div className={s.formField}><label className={s.label}>Frecuencia</label><input className={s.input} value={it.frequency} onChange={(e) => upd(i, 'frequency', e.target.value)} placeholder="Cada 12h" /></div>
            <div className={s.formField}><label className={s.label}>Duración</label><input className={s.input} value={it.duration} onChange={(e) => upd(i, 'duration', e.target.value)} placeholder="7 días" /></div>
            <button type="button" className={s.rxRemove} onClick={() => rm(i)} disabled={items.length === 1} title="Quitar" aria-label="Quitar"><CloseIcon sx={{ fontSize: 16 }} /></button>
          </div>
        ))}
        <button type="button" className={s.rxAdd} onClick={add}>+ Agregar medicamento</button>
        <div className={s.formField}><label className={s.label}>Indicaciones</label><textarea className={s.textarea} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" loading={saving} disabled={!valid} onClick={() => onSave({ date: new Date().toISOString().slice(0, 10), vet, items: items.filter((it) => it.drug.trim()), notes: notes.trim() })}>Emitir receta</ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}
