import { useEffect, useState } from 'react';
import s from './Clinical.module.css';
import Spinner from '../../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import CenterModal from '../../../../transversal/modal/central/CenterModal';
import {
  getHospitalization,
  dischargeHospitalization,
  addEvolutionNote,
  addMedication,
  addVitalSign,
  addExam,
  addPrescription,
  type HospitalizationCase,
  type HospStatus,
} from './clinical.mock';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import AddIcon from '@mui/icons-material/Add';
import MedicationOutlinedIcon from '@mui/icons-material/MedicationOutlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import CloseIcon from '@mui/icons-material/Close';

interface Props {
  hospitalizationId: number;
  onBack: () => void;
}

type ModalType =
  | 'evolution'
  | 'medication'
  | 'vitals'
  | 'exam'
  | 'viewExams'
  | 'prescription'
  | 'discharge'
  | null;

const now = () => new Date().toISOString().slice(0, 16).replace('T', ' ');

export default function HospitalizationDetailPage({ hospitalizationId, onBack }: Props) {
  const [data, setData] = useState<HospitalizationCase | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [modal, setModal] = useState<ModalType>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setIsLoading(true);
    getHospitalization(hospitalizationId)
      .then(setData)
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitalizationId]);

  if (isLoading) return <Spinner size="md" isVisibleModule />;
  if (!data) {
    return (
      <div className={s.page}>
        <button className={s.backBtn} onClick={onBack}><ArrowBackIcon fontSize="small" /> Volver</button>
        <div className={s.empty}>No se pudo cargar el paciente.</div>
      </div>
    );
  }

  const isDischarged = data.status === 'Alta';

  const confirmDischarge = async () => {
    setSaving(true);
    await dischargeHospitalization(data.id, now());
    setSaving(false);
    setModal(null);
    onBack();
  };

  return (
    <div className={s.page}>
      <div className={s.detailTopBar}>
        <button className={s.backBtn} onClick={onBack}><ArrowBackIcon fontSize="small" /> Hospitalizados</button>
        <span className={`${s.statusPill} ${statusClass(data.status, s)}`}>{data.status}</span>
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
            <div><span className={s.k}>Peso</span><span className={s.v}>{data.weightKg} kg</span></div>
            <div><span className={s.k}>Sucursal</span><span className={s.v}>{data.branch} · {data.cage}</span></div>
            <div><span className={s.k}>Veterinario</span><span className={s.v}>{data.vet}</span></div>
            <div><span className={s.k}>Ingreso</span><span className={s.v}>{data.admissionDate}</span></div>
            {data.dischargeDate && <div><span className={s.k}>Alta</span><span className={s.v}>{data.dischargeDate}</span></div>}
          </div>
        </div>
      </section>

      {/* Motivo / diagnóstico / plan */}
      <div className={s.caseBox}>
        <Field label="Motivo de ingreso" value={data.reason} />
        <Field label="Diagnóstico" value={data.diagnosis} />
        <Field label="Plan de tratamiento" value={data.plan} />
        <Field label="Dieta indicada" value={data.diet} />
      </div>

      {/* ── Barra de acciones del médico ── */}
      <div className={s.actionBar}>
        <ButtonInitium size="sm" onClick={() => setModal('evolution')} disabled={isDischarged} startIcon={<AddIcon fontSize="small" />}>Registro / evolución</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('medication')} disabled={isDischarged} startIcon={<MedicationOutlinedIcon fontSize="small" />}>Dar medicamento</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('vitals')} disabled={isDischarged} startIcon={<MonitorHeartOutlinedIcon fontSize="small" />}>Signos / saturación</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('exam')} disabled={isDischarged} startIcon={<ScienceOutlinedIcon fontSize="small" />}>Registrar examen</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('viewExams')} startIcon={<FolderOpenOutlinedIcon fontSize="small" />}>Ver exámenes</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('prescription')} disabled={isDischarged} startIcon={<ReceiptLongOutlinedIcon fontSize="small" />}>Crear receta</ButtonInitium>
        {!isDischarged && (
          <ButtonInitium size="sm" onClick={() => setModal('discharge')} startIcon={<AssignmentTurnedInOutlinedIcon fontSize="small" />}>Dar de alta</ButtonInitium>
        )}
      </div>

      {/* ── Signos vitales / saturación ── */}
      <Panel title="Signos vitales y saturación" count={data.vitalsLog.length}>
        {data.vitalsLog.length === 0 ? (
          <p className={s.muted}>Sin registros de signos vitales.</p>
        ) : (
          <table className={s.table}>
            <thead><tr><th>Hora</th><th>SpO₂</th><th>Temp.</th><th>FC</th><th>FR</th><th>Presión</th><th>Glucosa</th><th>Resp.</th></tr></thead>
            <tbody>
              {data.vitalsLog.map((v) => (
                <tr key={v.id}>
                  <td>{v.time}</td><td><strong>{v.spo2}</strong></td><td>{v.temperature}</td><td>{v.heartRate}</td>
                  <td>{v.respRate}</td><td>{v.bloodPressure}</td><td>{v.glucose}</td><td>{v.by}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      {/* ── Medicamentos ── */}
      <Panel title="Medicamentos administrados" count={data.medications.length}>
        {data.medications.length === 0 ? (
          <p className={s.muted}>Sin medicamentos registrados.</p>
        ) : (
          <table className={s.table}>
            <thead><tr><th>Fármaco</th><th>Dosis</th><th>Vía</th><th>Hora</th><th>Administró</th><th>Estado</th></tr></thead>
            <tbody>
              {data.medications.map((m) => (
                <tr key={m.id}>
                  <td>{m.drug}</td><td>{m.dose}</td><td><span className={s.chip}>{m.route}</span></td>
                  <td>{m.time}</td><td>{m.administeredBy}</td>
                  <td><span className={`${s.chip} ${medClass(m.status, s)}`}>{m.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      {/* ── Exámenes ── */}
      <Panel title="Exámenes" count={data.exams.length}>
        {data.exams.length === 0 ? (
          <p className={s.muted}>Sin exámenes registrados.</p>
        ) : (
          <table className={s.table}>
            <thead><tr><th>Examen</th><th>Tipo</th><th>Solicitado</th><th>Estado</th><th>Resultado</th><th>Archivo</th></tr></thead>
            <tbody>
              {data.exams.map((e) => (
                <tr key={e.id}>
                  <td>{e.name}</td><td>{e.type}</td><td>{e.requestedAt}</td>
                  <td><span className={`${s.chip} ${examClass(e.status, s)}`}>{e.status}</span></td>
                  <td>{e.result || '—'}</td>
                  <td>{e.fileName ? <a className={s.fileLink} href="#" onClick={(ev) => ev.preventDefault()}>⬇️ {e.fileName}</a> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      {/* ── Notas de evolución ── */}
      <Panel title="Notas de evolución" count={data.evolution.length}>
        {data.evolution.length === 0 ? (
          <p className={s.muted}>Sin notas de evolución.</p>
        ) : (
          <div className={s.timeline}>
            {data.evolution.map((e) => (
              <div key={e.id} className={s.timelineItem}>
                <span className={s.timelineDot} />
                <div className={s.timelineBody}>
                  <span className={s.timelineHead}>{e.datetime} · {e.vet}</span>
                  <p className={s.timelineText}>{e.note}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {/* ── Recetas ── */}
      <Panel title="Recetas emitidas" count={data.prescriptions.length}>
        {data.prescriptions.length === 0 ? (
          <p className={s.muted}>Sin recetas emitidas.</p>
        ) : (
          data.prescriptions.map((p) => (
            <div key={p.id} className={s.rxCard}>
              <span className={s.rxHead}>{p.date} · {p.vet}</span>
              <ul className={s.rxList}>
                {p.items.map((it, i) => (
                  <li key={i}><strong>{it.drug}</strong> — {it.dose}, {it.frequency}, {it.duration}</li>
                ))}
              </ul>
              {p.notes && <span className={s.muted}>{p.notes}</span>}
            </div>
          ))
        )}
      </Panel>

      {/* ── Modales de acción ── */}
      <EvolutionModal open={modal === 'evolution'} vet={data.vet} saving={saving}
        onClose={() => setModal(null)}
        onSave={async (note) => { setSaving(true); const u = await addEvolutionNote(data.id, note); setData(u); setSaving(false); setModal(null); }}
      />
      <MedicationModal open={modal === 'medication'} saving={saving}
        onClose={() => setModal(null)}
        onSave={async (m) => { setSaving(true); const u = await addMedication(data.id, m); setData(u); setSaving(false); setModal(null); }}
      />
      <VitalsModal open={modal === 'vitals'} vet={data.vet} saving={saving}
        onClose={() => setModal(null)}
        onSave={async (v) => { setSaving(true); const u = await addVitalSign(data.id, v); setData(u); setSaving(false); setModal(null); }}
      />
      <ExamModal open={modal === 'exam'} saving={saving}
        onClose={() => setModal(null)}
        onSave={async (e) => { setSaving(true); const u = await addExam(data.id, e); setData(u); setSaving(false); setModal(null); }}
      />
      <PrescriptionModal open={modal === 'prescription'} vet={data.vet} saving={saving}
        onClose={() => setModal(null)}
        onSave={async (p) => { setSaving(true); const u = await addPrescription(data.id, p); setData(u); setSaving(false); setModal(null); }}
      />

      {/* Ver exámenes (solo lectura, foco en resultados/archivos) */}
      <CenterModal open={modal === 'viewExams'} onClose={() => setModal(null)} title="Exámenes del paciente" width="760px">
        {data.exams.length === 0 ? (
          <p className={s.muted}>No hay exámenes registrados.</p>
        ) : (
          <table className={s.table}>
            <thead><tr><th>Examen</th><th>Tipo</th><th>Estado</th><th>Resultado</th><th>Archivo</th></tr></thead>
            <tbody>
              {data.exams.map((e) => (
                <tr key={e.id}>
                  <td>{e.name}</td><td>{e.type}</td>
                  <td><span className={`${s.chip} ${examClass(e.status, s)}`}>{e.status}</span></td>
                  <td>{e.result || '—'}</td>
                  <td>{e.fileName ? <a className={s.fileLink} href="#" onClick={(ev) => ev.preventDefault()}>⬇️ {e.fileName}</a> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CenterModal>

      {/* Dar de alta */}
      <CenterModal open={modal === 'discharge'} onClose={() => setModal(null)} title="Dar de alta" width="440px">
        <div className={s.confirmBox}>
          <p>¿Confirmas dar de alta a <strong>{data.patient.name}</strong>? Se registrará la fecha y hora de alta y dejará de aparecer en el listado de hospitalizados.</p>
          <div className={s.modalActions}>
            <ButtonInitium variant="outlined" size="sm" onClick={() => setModal(null)}>Cancelar</ButtonInitium>
            <ButtonInitium size="sm" loading={saving} onClick={confirmDischarge}>Confirmar alta</ButtonInitium>
          </div>
        </div>
      </CenterModal>
    </div>
  );
}

/* ───────────────── Subcomponentes de UI ───────────────── */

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

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className={s.detailSection}>
      <span className={s.detailLabel}>{label}</span>
      <p className={s.detailText}>{value}</p>
    </div>
  );
}

/* ───────────────── Modales de formulario ───────────────── */

function EvolutionModal({ open, vet, saving, onClose, onSave }: {
  open: boolean; vet: string; saving: boolean; onClose: () => void;
  onSave: (n: { datetime: string; vet: string; note: string }) => void;
}) {
  const [note, setNote] = useState('');
  const [v, setV] = useState(vet);
  useEffect(() => { if (open) { setNote(''); setV(vet); } }, [open, vet]);
  return (
    <CenterModal open={open} onClose={onClose} title="Nuevo registro / evolución" width="560px">
      <div className={s.form}>
        <div className={s.formField}>
          <label className={s.label}>Veterinario</label>
          <input className={s.input} value={v} onChange={(e) => setV(e.target.value)} />
        </div>
        <div className={s.formField}>
          <label className={s.label}>Nota de evolución *</label>
          <textarea className={s.textarea} rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Evolución, indicaciones, observaciones…" />
        </div>
        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" loading={saving} disabled={!note.trim()}
            onClick={() => onSave({ datetime: now(), vet: v.trim() || 'Veterinario', note: note.trim() })}>
            Guardar
          </ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}

function MedicationModal({ open, saving, onClose, onSave }: {
  open: boolean; saving: boolean; onClose: () => void;
  onSave: (m: { drug: string; dose: string; route: string; time: string; administeredBy: string; status: 'Administrado' | 'Pendiente' | 'Suspendido' }) => void;
}) {
  const [f, setF] = useState({ drug: '', dose: '', route: 'IV', administeredBy: '', status: 'Administrado' as 'Administrado' | 'Pendiente' | 'Suspendido' });
  useEffect(() => { if (open) setF({ drug: '', dose: '', route: 'IV', administeredBy: '', status: 'Administrado' }); }, [open]);
  const set = (k: keyof typeof f, val: string) => setF((p) => ({ ...p, [k]: val }));
  return (
    <CenterModal open={open} onClose={onClose} title="Dar medicamento" width="620px">
      <div className={s.form}>
        <div className={s.formField}>
          <label className={s.label}>Fármaco *</label>
          <input className={s.input} value={f.drug} onChange={(e) => set('drug', e.target.value)} placeholder="Ej: Maropitant" />
        </div>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>Dosis</label><input className={s.input} value={f.dose} onChange={(e) => set('dose', e.target.value)} placeholder="28 mg" /></div>
          <div className={s.formField}><label className={s.label}>Vía</label>
            <select className={s.input} value={f.route} onChange={(e) => set('route', e.target.value)}>
              <option>IV</option><option>IM</option><option>SC</option><option>Oral</option><option>Tópica</option>
            </select>
          </div>
          <div className={s.formField}><label className={s.label}>Estado</label>
            <select className={s.input} value={f.status} onChange={(e) => set('status', e.target.value)}>
              <option>Administrado</option><option>Pendiente</option><option>Suspendido</option>
            </select>
          </div>
        </div>
        <div className={s.formField}><label className={s.label}>Administró</label><input className={s.input} value={f.administeredBy} onChange={(e) => set('administeredBy', e.target.value)} placeholder="TM Ríos" /></div>
        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" loading={saving} disabled={!f.drug.trim()}
            onClick={() => onSave({ ...f, drug: f.drug.trim(), dose: f.dose.trim() || '—', administeredBy: f.administeredBy.trim() || '—', time: now() })}>
            Registrar
          </ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}

function VitalsModal({ open, vet, saving, onClose, onSave }: {
  open: boolean; vet: string; saving: boolean; onClose: () => void;
  onSave: (v: { time: string; spo2: string; temperature: string; heartRate: string; respRate: string; bloodPressure: string; glucose: string; by: string }) => void;
}) {
  const [f, setF] = useState({ spo2: '', temperature: '', heartRate: '', respRate: '', bloodPressure: '', glucose: '', by: vet });
  useEffect(() => { if (open) setF({ spo2: '', temperature: '', heartRate: '', respRate: '', bloodPressure: '', glucose: '', by: vet }); }, [open, vet]);
  const set = (k: keyof typeof f, val: string) => setF((p) => ({ ...p, [k]: val }));
  return (
    <CenterModal open={open} onClose={onClose} title="Registrar signos vitales / saturación" width="680px">
      <div className={s.form}>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>SpO₂ (saturación) *</label><input className={s.input} value={f.spo2} onChange={(e) => set('spo2', e.target.value)} placeholder="98%" /></div>
          <div className={s.formField}><label className={s.label}>Temperatura</label><input className={s.input} value={f.temperature} onChange={(e) => set('temperature', e.target.value)} placeholder="38.5 °C" /></div>
          <div className={s.formField}><label className={s.label}>Frec. cardíaca</label><input className={s.input} value={f.heartRate} onChange={(e) => set('heartRate', e.target.value)} placeholder="90 lpm" /></div>
        </div>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>Frec. respiratoria</label><input className={s.input} value={f.respRate} onChange={(e) => set('respRate', e.target.value)} placeholder="22 rpm" /></div>
          <div className={s.formField}><label className={s.label}>Presión arterial</label><input className={s.input} value={f.bloodPressure} onChange={(e) => set('bloodPressure', e.target.value)} placeholder="120/80" /></div>
          <div className={s.formField}><label className={s.label}>Glucosa</label><input className={s.input} value={f.glucose} onChange={(e) => set('glucose', e.target.value)} placeholder="95 mg/dL" /></div>
        </div>
        <div className={s.formField}><label className={s.label}>Registrado por</label><input className={s.input} value={f.by} onChange={(e) => set('by', e.target.value)} /></div>
        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" loading={saving} disabled={!f.spo2.trim()}
            onClick={() => onSave({
              time: now(),
              spo2: f.spo2.trim(),
              temperature: f.temperature.trim() || '—',
              heartRate: f.heartRate.trim() || '—',
              respRate: f.respRate.trim() || '—',
              bloodPressure: f.bloodPressure.trim() || '—',
              glucose: f.glucose.trim() || '—',
              by: f.by.trim() || '—',
            })}>
            Registrar
          </ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}

function ExamModal({ open, saving, onClose, onSave }: {
  open: boolean; saving: boolean; onClose: () => void;
  onSave: (e: { name: string; type: 'Laboratorio' | 'Imagenología' | 'Otro'; requestedAt: string; status: 'Solicitado' | 'En proceso' | 'Listo'; result: string; fileName: string | null }) => void;
}) {
  const [f, setF] = useState({ name: '', type: 'Laboratorio' as 'Laboratorio' | 'Imagenología' | 'Otro', status: 'Solicitado' as 'Solicitado' | 'En proceso' | 'Listo', result: '', fileName: '' });
  useEffect(() => { if (open) setF({ name: '', type: 'Laboratorio', status: 'Solicitado', result: '', fileName: '' }); }, [open]);
  const set = (k: keyof typeof f, val: string) => setF((p) => ({ ...p, [k]: val }));
  return (
    <CenterModal open={open} onClose={onClose} title="Registrar examen" width="620px">
      <div className={s.form}>
        <div className={s.formField}><label className={s.label}>Nombre del examen *</label><input className={s.input} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Ej: Hemograma completo" /></div>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>Tipo</label>
            <select className={s.input} value={f.type} onChange={(e) => set('type', e.target.value)}>
              <option>Laboratorio</option><option>Imagenología</option><option>Otro</option>
            </select>
          </div>
          <div className={s.formField}><label className={s.label}>Estado</label>
            <select className={s.input} value={f.status} onChange={(e) => set('status', e.target.value)}>
              <option>Solicitado</option><option>En proceso</option><option>Listo</option>
            </select>
          </div>
        </div>
        <div className={s.formField}><label className={s.label}>Resultado</label><textarea className={s.textarea} rows={2} value={f.result} onChange={(e) => set('result', e.target.value)} placeholder="Hallazgos / interpretación (si está listo)" /></div>
        <div className={s.formField}><label className={s.label}>Archivo adjunto (nombre)</label><input className={s.input} value={f.fileName} onChange={(e) => set('fileName', e.target.value)} placeholder="examen.pdf" /></div>
        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cancelar</ButtonInitium>
          <ButtonInitium size="sm" loading={saving} disabled={!f.name.trim()}
            onClick={() => onSave({ name: f.name.trim(), type: f.type, status: f.status, result: f.result.trim(), requestedAt: now(), fileName: f.fileName.trim() || null })}>
            Registrar
          </ButtonInitium>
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
          <ButtonInitium size="sm" loading={saving} disabled={!valid}
            onClick={() => onSave({ date: new Date().toISOString().slice(0, 10), vet, items: items.filter((it) => it.drug.trim()), notes: notes.trim() })}>
            Emitir receta
          </ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}

/* ───────────────── helpers de clases ───────────────── */

function statusClass(status: HospStatus, s: Record<string, string>): string {
  if (status === 'Crítico') return s.pillCritical;
  if (status === 'Alta') return s.pillDone;
  if (status === 'Estable') return s.pillStable;
  return s.pillActive;
}
function medClass(status: string, s: Record<string, string>): string {
  if (status === 'Pendiente') return s.chipWarn;
  if (status === 'Suspendido') return s.chipDanger;
  return s.chipOk;
}
function examClass(status: string, s: Record<string, string>): string {
  if (status === 'Listo') return s.chipOk;
  if (status === 'En proceso') return s.chipWarn;
  return s.chip;
}
