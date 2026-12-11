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
  DOCUMENT_TYPE_LABEL,
  HOSP_BOARD_STATUS_LABEL,
  HOSP_CLINICAL_STATUS_LABEL,
  HOSP_EXAM_STATUS_LABEL,
  HOSP_EXAM_TYPE_LABEL,
  MEDICATION_STATUS_LABEL,
  hospBoardStatus,
  type HospClinicalStatus,
  type HospExamStatus,
  type HospExamType,
  type HospitalizationDetail,
  type HospitalizationExam,
  type MedicationStatus,
  type PetDocument,
  type PetHospitalization,
  type PrescriptionOrigin,
} from '../../../../types/petClinical';
import { hospStatusClass, numOrNull, orNull, sexLabel, speciesEmoji } from './clinical.utils';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import MedicationOutlinedIcon from '@mui/icons-material/MedicationOutlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';

interface Props {
  hospitalizationId: number;
  onBack: () => void;
}

type ModalType = 'case' | 'note' | 'medication' | 'vitals' | 'exam' | 'prescription' | 'document' | 'discharge' | null;

const ROUTES = ['IV', 'IM', 'SC', 'Oral', 'Tópica'];

export default function HospitalizationDetailPage({ hospitalizationId, onBack }: Props) {
  const { fetcher } = useCallApi();
  const { access } = useSession();

  const [data, setData] = useState<HospitalizationDetail | null>(null);
  const [documents, setDocuments] = useState<PetDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modal, setModal] = useState<ModalType>(null);
  const [editingExam, setEditingExam] = useState<HospitalizationExam | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const petId = data?.patient.petId ?? 0;
  const downloads = usePetDownloads(petId, data?.patient.name ?? 'mascota');

  const loadDocuments = useCallback((pid: number) => {
    fetcher<PetDocument[]>({ clientType: 'InitiumSaaS-Private', path: `pets/${pid}/documents`, method: 'GET' })
      .then((docs) => setDocuments((docs ?? []).filter((d) => d.hospitalizationId === hospitalizationId)))
      .catch(() => setDocuments([]));
  }, [fetcher, hospitalizationId]);

  const load = useCallback(() => {
    setIsLoading(true);
    setLoadError('');
    fetcher<HospitalizationDetail>({ clientType: 'InitiumSaaS-Private', path: `hospitalizations/${hospitalizationId}`, method: 'GET' })
      .then((h) => {
        setData(h);
        loadDocuments(h.patient.petId);
      })
      .catch((err) => setLoadError(apiErrorMessage(err, 'No se pudo cargar la hospitalización')))
      .finally(() => setIsLoading(false));
  }, [fetcher, hospitalizationId, loadDocuments]);

  useEffect(() => {
    const run = () => { load(); };
    run();
  }, [load]);

  const prescriptionOrigin = useMemo<PrescriptionOrigin | null>(
    () => (data ? { label: `Hospitalización: ${data.reason}`, hospitalizationId: data.id, diagnosis: data.diagnosis } : null),
    [data],
  );

  if (isLoading) return <Spinner size="md" isVisibleModule />;
  if (!data) {
    return (
      <div className={s.page}>
        <button className={s.backBtn} onClick={onBack}><ArrowBackIcon fontSize="small" /> Volver</button>
        <AlertInitium inline variant="error" message={loadError || 'No se pudo cargar el paciente'} />
      </div>
    );
  }

  const isDischarged = !!data.dischargedAt;
  const status = hospBoardStatus(data);
  const basePath = `pets/${petId}/hospitalizations/${data.id}`;

  /**
   * Ejecuta una escritura sobre la hospitalización. Los endpoints devuelven la hospitalización
   * actualizada (sin el paciente), que se mezcla con el paciente ya cargado.
   */
  const mutate = async (
    path: string,
    method: 'POST' | 'PUT',
    body: unknown,
    fallback: string,
  ): Promise<boolean> => {
    setSaving(true);
    setError('');
    try {
      const updated = await fetcher<PetHospitalization>({ clientType: 'InitiumSaaS-Private', path, method, body });
      setData({ ...updated, patient: data.patient });
      setModal(null);
      setEditingExam(null);
      return true;
    } catch (err) {
      setError(apiErrorMessage(err, fallback));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = (value: string) =>
    mutate(basePath, 'PUT', { clinicalStatus: value === '' ? null : value }, 'No se pudo cambiar el estado');

  const confirmDischarge = async (dischargeNotes: string) => {
    if (await mutate(`${basePath}/discharge`, 'PUT', { dischargeNotes: orNull(dischargeNotes) }, 'No se pudo dar de alta')) {
      onBack();
    }
  };

  return (
    <div className={s.page}>
      <div className={s.detailTopBar}>
        <button className={s.backBtn} onClick={onBack}><ArrowBackIcon fontSize="small" /> Hospitalizados</button>
        {isDischarged ? (
          <span className={`${s.statusPill} ${hospStatusClass(status, s)}`}>{HOSP_BOARD_STATUS_LABEL[status]}</span>
        ) : (
          <select className={s.select} value={data.clinicalStatus ?? ''} disabled={saving}
            onChange={(e) => changeStatus(e.target.value)} aria-label="Estado clínico">
            <option value="">En observación</option>
            {(Object.keys(HOSP_CLINICAL_STATUS_LABEL) as HospClinicalStatus[]).map((k) => (
              <option key={k} value={k}>{HOSP_CLINICAL_STATUS_LABEL[k]}</option>
            ))}
          </select>
        )}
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
            <div><span className={s.k}>Peso</span><span className={s.v}>{data.patient.weightKg != null ? `${data.patient.weightKg} kg` : '—'}</span></div>
            <div><span className={s.k}>Sucursal</span><span className={s.v}>{[data.branchName, data.cage].filter(Boolean).join(' · ') || '—'}</span></div>
            <div><span className={s.k}>Veterinario</span><span className={s.v}>{data.vetName ?? '—'}</span></div>
            <div><span className={s.k}>Ingreso</span><span className={s.v}>{formatDateTime(data.admittedAt)}</span></div>
            {data.dischargedAt && <div><span className={s.k}>Alta</span><span className={s.v}>{formatDateTime(data.dischargedAt)}</span></div>}
          </div>
        </div>
      </section>

      {error && <AlertInitium variant="error" message={error} />}
      {downloads.downloadError && <AlertInitium variant="error" message={downloads.downloadError} />}

      {/* Motivo / diagnóstico / plan */}
      <div className={s.caseBox}>
        <Field label="Motivo de ingreso" value={data.reason} />
        <Field label="Diagnóstico" value={data.diagnosis} />
        <Field label="Plan de tratamiento" value={data.plan} />
        <Field label="Dieta indicada" value={data.diet} />
        {data.dischargeNotes && <Field label="Indicaciones de alta" value={data.dischargeNotes} />}
      </div>

      {/* ── Barra de acciones del médico ── */}
      <div className={s.actionBar}>
        <ButtonInitium size="sm" onClick={() => setModal('note')} disabled={isDischarged} startIcon={<AddIcon fontSize="small" />}>Registro / evolución</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('medication')} disabled={isDischarged} startIcon={<MedicationOutlinedIcon fontSize="small" />}>Dar medicamento</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('vitals')} disabled={isDischarged} startIcon={<MonitorHeartOutlinedIcon fontSize="small" />}>Signos / saturación</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => { setEditingExam(null); setModal('exam'); }} disabled={isDischarged} startIcon={<ScienceOutlinedIcon fontSize="small" />}>Registrar examen</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('prescription')} disabled={isDischarged} startIcon={<ReceiptLongOutlinedIcon fontSize="small" />}>Crear receta</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('document')} startIcon={<AttachFileIcon fontSize="small" />}>Subir documento</ButtonInitium>
        <ButtonInitium size="sm" variant="outlined" onClick={() => setModal('case')} disabled={isDischarged} startIcon={<EditOutlinedIcon fontSize="small" />}>Editar caso</ButtonInitium>
        {!isDischarged && access('hospitalization.discharge') && (
          <ButtonInitium size="sm" onClick={() => setModal('discharge')} startIcon={<AssignmentTurnedInOutlinedIcon fontSize="small" />}>Dar de alta</ButtonInitium>
        )}
      </div>

      {/* ── Signos vitales / saturación ── */}
      <Panel title="Signos vitales y saturación" count={data.controls.length}>
        {data.controls.length === 0 ? (
          <p className={s.muted}>Sin registros de signos vitales.</p>
        ) : (
          <table className={s.table}>
            <thead><tr><th>Hora</th><th>SpO₂</th><th>Temp.</th><th>FC</th><th>FR</th><th>Presión</th><th>Glucosa</th><th>Obs.</th><th>Registró</th></tr></thead>
            <tbody>
              {data.controls.map((v) => (
                <tr key={v.id}>
                  <td>{formatDateTime(v.recordedAt)}</td>
                  <td><strong>{v.spo2 != null ? `${v.spo2}%` : '—'}</strong></td>
                  <td>{v.temperatureC != null ? `${v.temperatureC} °C` : '—'}</td>
                  <td>{v.heartRate ?? '—'}</td>
                  <td>{v.respRate ?? '—'}</td>
                  <td>{v.bloodPressure ?? '—'}</td>
                  <td>{v.glucoseMgDl != null ? `${v.glucoseMgDl} mg/dL` : '—'}</td>
                  <td>{v.notes ?? '—'}</td>
                  <td>{v.userName ?? '—'}</td>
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
            <thead><tr><th>Fármaco</th><th>Dosis</th><th>Vía</th><th>Hora</th><th>Registró</th><th>Estado</th></tr></thead>
            <tbody>
              {data.medications.map((m) => (
                <tr key={m.id}>
                  <td>{m.drug}{m.notes && <span className={s.muted}> · {m.notes}</span>}</td>
                  <td>{m.dose ?? '—'}</td>
                  <td>{m.route ? <span className={s.chip}>{m.route}</span> : '—'}</td>
                  <td>{formatDateTime(m.administeredAt)}</td>
                  <td>{m.userName ?? '—'}</td>
                  <td><span className={`${s.chip} ${medClass(m.status, s)}`}>{MEDICATION_STATUS_LABEL[m.status]}</span></td>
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
            <thead><tr><th>Examen</th><th>Tipo</th><th>Solicitado</th><th>Estado</th><th>Resultado</th><th>Archivo</th><th></th></tr></thead>
            <tbody>
              {data.exams.map((e) => (
                <tr key={e.id}>
                  <td>{e.name}</td>
                  <td>{HOSP_EXAM_TYPE_LABEL[e.type]}</td>
                  <td>{formatDateTime(e.requestedAt)}</td>
                  <td><span className={`${s.chip} ${examClass(e.status, s)}`}>{HOSP_EXAM_STATUS_LABEL[e.status]}</span></td>
                  <td>{e.result || '—'}</td>
                  <td>
                    {e.documentId && e.documentFileName ? (
                      <button type="button" className={s.fileLink} disabled={downloads.busyKey === `doc${e.documentId}`}
                        onClick={() => downloads.downloadDocument({ id: e.documentId as number })}>
                        ⬇️ {e.documentFileName}
                      </button>
                    ) : '—'}
                  </td>
                  <td>
                    <button type="button" className={s.fileLink} onClick={() => { setEditingExam(e); setModal('exam'); }}>Actualizar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      {/* ── Notas de evolución ── */}
      <Panel title="Notas de evolución" count={data.notes.length}>
        {data.notes.length === 0 ? (
          <p className={s.muted}>Sin notas de evolución.</p>
        ) : (
          <div className={s.timeline}>
            {data.notes.map((n) => (
              <div key={n.id} className={s.timelineItem}>
                <span className={s.timelineDot} />
                <div className={s.timelineBody}>
                  <span className={s.timelineHead}>{formatDateTime(n.recordedAt)} · {n.userName ?? '—'}</span>
                  <p className={s.timelineText}>{n.note}</p>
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

      {/* ── Modales de acción ── */}
      <CaseModal open={modal === 'case'} data={data} saving={saving} onClose={() => setModal(null)}
        onSave={(body) => mutate(basePath, 'PUT', body, 'No se pudo actualizar el caso')} />
      <NoteModal open={modal === 'note'} saving={saving} onClose={() => setModal(null)}
        onSave={(note) => mutate(`${basePath}/notes`, 'POST', { note }, 'No se pudo registrar la nota')} />
      <MedicationModal open={modal === 'medication'} saving={saving} onClose={() => setModal(null)}
        onSave={(body) => mutate(`${basePath}/medications`, 'POST', body, 'No se pudo registrar el medicamento')} />
      <VitalsModal open={modal === 'vitals'} saving={saving} onClose={() => setModal(null)}
        onSave={(body) => mutate(`${basePath}/controls`, 'POST', body, 'No se pudieron registrar los signos vitales')} />
      <ExamModal open={modal === 'exam'} saving={saving} exam={editingExam} documents={documents}
        onClose={() => { setModal(null); setEditingExam(null); }}
        onSave={(body) => editingExam
          ? mutate(`${basePath}/exams/${editingExam.id}`, 'PUT', body, 'No se pudo actualizar el examen')
          : mutate(`${basePath}/exams`, 'POST', body, 'No se pudo registrar el examen')} />
      <PrescriptionModal
        open={modal === 'prescription'}
        petId={petId}
        origin={prescriptionOrigin}
        downloading={downloads.busyKey?.startsWith('rx') ?? false}
        onClose={() => setModal(null)}
        onSaved={() => load()}
        onDownload={(rx) => downloads.downloadPrescription(rx)}
      />
      <DocumentUploadModal
        open={modal === 'document'}
        petId={petId}
        consultations={[]}
        hospitalizations={[data]}
        defaultLink={`h:${data.id}`}
        onClose={() => setModal(null)}
        onSaved={() => { setModal(null); loadDocuments(petId); }}
      />
      <DischargeModal open={modal === 'discharge'} petName={data.patient.name} saving={saving}
        onClose={() => setModal(null)} onConfirm={confirmDischarge} />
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

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div className={s.detailSection}>
      <span className={s.detailLabel}>{label}</span>
      <p className={s.detailText}>{value || '—'}</p>
    </div>
  );
}

function ModalActions({ saving, disabled, label, onClose, onSave }: {
  saving: boolean; disabled?: boolean; label: string; onClose: () => void; onSave: () => void;
}) {
  return (
    <div className={s.modalActions}>
      <ButtonInitium variant="outlined" size="sm" onClick={onClose}>Cancelar</ButtonInitium>
      <ButtonInitium size="sm" loading={saving} disabled={disabled} onClick={onSave}>{label}</ButtonInitium>
    </div>
  );
}

/* ───────────────── Modales de formulario ───────────────── */

function CaseModal({ open, data, saving, onClose, onSave }: {
  open: boolean; data: HospitalizationDetail; saving: boolean; onClose: () => void;
  onSave: (body: { reason: string; diagnosis: string | null; plan: string | null; diet: string | null; cage: string | null }) => void;
}) {
  const [f, setF] = useState({ reason: '', diagnosis: '', plan: '', diet: '', cage: '' });
  useEffect(() => {
    if (!open) return;
    const reset = () => setF({ reason: data.reason, diagnosis: data.diagnosis ?? '', plan: data.plan ?? '', diet: data.diet ?? '', cage: data.cage ?? '' });
    reset();
  }, [open, data]);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  return (
    <CenterModal open={open} onClose={onClose} title="Editar caso" width="620px">
      <div className={s.form}>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>Motivo de ingreso *</label><input className={s.input} maxLength={255} value={f.reason} onChange={(e) => set('reason', e.target.value)} /></div>
          <div className={s.formField}><label className={s.label}>Jaula / box</label><input className={s.input} maxLength={50} value={f.cage} onChange={(e) => set('cage', e.target.value)} placeholder="Box 3" /></div>
        </div>
        <div className={s.formField}><label className={s.label}>Diagnóstico</label><textarea className={s.textarea} rows={2} value={f.diagnosis} onChange={(e) => set('diagnosis', e.target.value)} /></div>
        <div className={s.formField}><label className={s.label}>Plan de tratamiento</label><textarea className={s.textarea} rows={2} value={f.plan} onChange={(e) => set('plan', e.target.value)} /></div>
        <div className={s.formField}><label className={s.label}>Dieta indicada</label><input className={s.input} maxLength={500} value={f.diet} onChange={(e) => set('diet', e.target.value)} placeholder="Dieta blanda, agua a voluntad" /></div>
        <ModalActions saving={saving} disabled={!f.reason.trim()} label="Guardar" onClose={onClose}
          onSave={() => onSave({ reason: f.reason.trim(), diagnosis: orNull(f.diagnosis), plan: orNull(f.plan), diet: orNull(f.diet), cage: orNull(f.cage) })} />
      </div>
    </CenterModal>
  );
}

function NoteModal({ open, saving, onClose, onSave }: {
  open: boolean; saving: boolean; onClose: () => void; onSave: (note: string) => void;
}) {
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!open) return;
    const reset = () => setNote('');
    reset();
  }, [open]);
  return (
    <CenterModal open={open} onClose={onClose} title="Nuevo registro / evolución" width="560px">
      <div className={s.form}>
        <p className={s.muted}>Se registra con tu usuario y la hora actual.</p>
        <div className={s.formField}>
          <label className={s.label}>Nota de evolución *</label>
          <textarea className={s.textarea} rows={4} maxLength={5000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Evolución, indicaciones, observaciones…" />
        </div>
        <ModalActions saving={saving} disabled={!note.trim()} label="Guardar" onClose={onClose} onSave={() => onSave(note.trim())} />
      </div>
    </CenterModal>
  );
}

function MedicationModal({ open, saving, onClose, onSave }: {
  open: boolean; saving: boolean; onClose: () => void;
  onSave: (body: { drug: string; dose: string | null; route: string | null; status: MedicationStatus; notes: string | null }) => void;
}) {
  const empty = { drug: '', dose: '', route: 'IV', status: 'ADMINISTERED' as MedicationStatus, notes: '' };
  const [f, setF] = useState(empty);
  useEffect(() => {
    if (!open) return;
    const reset = () => setF({ drug: '', dose: '', route: 'IV', status: 'ADMINISTERED', notes: '' });
    reset();
  }, [open]);
  const set = (k: keyof typeof f, val: string) => setF((p) => ({ ...p, [k]: val }));
  return (
    <CenterModal open={open} onClose={onClose} title="Dar medicamento" width="620px">
      <div className={s.form}>
        <div className={s.formField}>
          <label className={s.label}>Fármaco *</label>
          <input className={s.input} maxLength={150} value={f.drug} onChange={(e) => set('drug', e.target.value)} placeholder="Ej: Maropitant" />
        </div>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>Dosis</label><input className={s.input} maxLength={100} value={f.dose} onChange={(e) => set('dose', e.target.value)} placeholder="28 mg" /></div>
          <div className={s.formField}><label className={s.label}>Vía</label>
            <select className={s.input} value={f.route} onChange={(e) => set('route', e.target.value)}>
              {ROUTES.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className={s.formField}><label className={s.label}>Estado</label>
            <select className={s.input} value={f.status} onChange={(e) => set('status', e.target.value)}>
              {(Object.keys(MEDICATION_STATUS_LABEL) as MedicationStatus[]).map((k) => <option key={k} value={k}>{MEDICATION_STATUS_LABEL[k]}</option>)}
            </select>
          </div>
        </div>
        <div className={s.formField}><label className={s.label}>Observaciones</label><input className={s.input} maxLength={500} value={f.notes} onChange={(e) => set('notes', e.target.value)} /></div>
        <ModalActions saving={saving} disabled={!f.drug.trim()} label="Registrar" onClose={onClose}
          onSave={() => onSave({ drug: f.drug.trim(), dose: orNull(f.dose), route: f.route, status: f.status, notes: orNull(f.notes) })} />
      </div>
    </CenterModal>
  );
}

interface VitalsBody {
  spo2: number | null; temperatureC: number | null; heartRate: number | null; respRate: number | null;
  bloodPressure: string | null; glucoseMgDl: number | null; notes: string | null;
}

function VitalsModal({ open, saving, onClose, onSave }: {
  open: boolean; saving: boolean; onClose: () => void; onSave: (body: VitalsBody) => void;
}) {
  const empty = { spo2: '', temperatureC: '', heartRate: '', respRate: '', bloodPressure: '', glucoseMgDl: '', notes: '' };
  const [f, setF] = useState(empty);
  const [formError, setFormError] = useState('');
  useEffect(() => {
    if (!open) return;
    const reset = () => {
      setF({ spo2: '', temperatureC: '', heartRate: '', respRate: '', bloodPressure: '', glucoseMgDl: '', notes: '' });
      setFormError('');
    };
    reset();
  }, [open]);
  const set = (k: keyof typeof f, val: string) => setF((p) => ({ ...p, [k]: val }));

  const submit = () => {
    const nums = {
      spo2: numOrNull(f.spo2),
      temperatureC: numOrNull(f.temperatureC),
      heartRate: numOrNull(f.heartRate),
      respRate: numOrNull(f.respRate),
      glucoseMgDl: numOrNull(f.glucoseMgDl),
    };
    const invalid = (Object.keys(nums) as (keyof typeof nums)[]).some((k) => f[k].trim() !== '' && nums[k] === null);
    if (invalid) return setFormError('Revisa los valores: deben ser numéricos.');
    if ([nums.spo2, nums.heartRate, nums.respRate].some((n) => n !== null && !Number.isInteger(n))) {
      return setFormError('SpO₂, frecuencia cardíaca y respiratoria deben ser enteros.');
    }
    const body: VitalsBody = { ...nums, bloodPressure: orNull(f.bloodPressure), notes: orNull(f.notes) };
    if (Object.values(body).every((v) => v === null)) return setFormError('Registra al menos un signo vital u observación.');
    setFormError('');
    onSave(body);
  };

  return (
    <CenterModal open={open} onClose={onClose} title="Registrar signos vitales / saturación" width="680px">
      <div className={s.form}>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>SpO₂ (%)</label><input inputMode="numeric" className={s.input} value={f.spo2} onChange={(e) => set('spo2', e.target.value)} placeholder="98" /></div>
          <div className={s.formField}><label className={s.label}>Temperatura (°C)</label><input inputMode="decimal" className={s.input} value={f.temperatureC} onChange={(e) => set('temperatureC', e.target.value)} placeholder="38.5" /></div>
          <div className={s.formField}><label className={s.label}>Frec. cardíaca (lpm)</label><input inputMode="numeric" className={s.input} value={f.heartRate} onChange={(e) => set('heartRate', e.target.value)} placeholder="90" /></div>
        </div>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>Frec. respiratoria (rpm)</label><input inputMode="numeric" className={s.input} value={f.respRate} onChange={(e) => set('respRate', e.target.value)} placeholder="22" /></div>
          <div className={s.formField}><label className={s.label}>Presión arterial</label><input className={s.input} maxLength={20} value={f.bloodPressure} onChange={(e) => set('bloodPressure', e.target.value)} placeholder="120/80" /></div>
          <div className={s.formField}><label className={s.label}>Glucosa (mg/dL)</label><input inputMode="decimal" className={s.input} value={f.glucoseMgDl} onChange={(e) => set('glucoseMgDl', e.target.value)} placeholder="95" /></div>
        </div>
        <div className={s.formField}><label className={s.label}>Observaciones</label><input className={s.input} maxLength={500} value={f.notes} onChange={(e) => set('notes', e.target.value)} /></div>
        {formError && <AlertInitium variant="error" message={formError} />}
        <ModalActions saving={saving} label="Registrar" onClose={onClose} onSave={submit} />
      </div>
    </CenterModal>
  );
}

interface ExamBody {
  name: string; type: HospExamType; status: HospExamStatus; result: string | null; documentId: number | null;
}

/** Registrar un examen nuevo o actualizar uno existente (`exam`) */
function ExamModal({ open, saving, exam, documents, onClose, onSave }: {
  open: boolean; saving: boolean; exam: HospitalizationExam | null; documents: PetDocument[];
  onClose: () => void; onSave: (body: ExamBody) => void;
}) {
  const [f, setF] = useState({ name: '', type: 'LAB' as HospExamType, status: 'REQUESTED' as HospExamStatus, result: '', documentId: '' });
  useEffect(() => {
    if (!open) return;
    const reset = () => setF(exam
      ? { name: exam.name, type: exam.type, status: exam.status, result: exam.result ?? '', documentId: exam.documentId ? String(exam.documentId) : '' }
      : { name: '', type: 'LAB', status: 'REQUESTED', result: '', documentId: '' });
    reset();
  }, [open, exam]);
  const set = (k: keyof typeof f, val: string) => setF((p) => ({ ...p, [k]: val }));
  return (
    <CenterModal open={open} onClose={onClose} title={exam ? 'Actualizar examen' : 'Registrar examen'} width="620px">
      <div className={s.form}>
        <div className={s.formField}><label className={s.label}>Nombre del examen *</label><input className={s.input} maxLength={150} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Ej: Hemograma completo" /></div>
        <div className={s.formRow}>
          <div className={s.formField}><label className={s.label}>Tipo</label>
            <select className={s.input} value={f.type} onChange={(e) => set('type', e.target.value)}>
              {(Object.keys(HOSP_EXAM_TYPE_LABEL) as HospExamType[]).map((k) => <option key={k} value={k}>{HOSP_EXAM_TYPE_LABEL[k]}</option>)}
            </select>
          </div>
          <div className={s.formField}><label className={s.label}>Estado</label>
            <select className={s.input} value={f.status} onChange={(e) => set('status', e.target.value)}>
              {(Object.keys(HOSP_EXAM_STATUS_LABEL) as HospExamStatus[]).map((k) => <option key={k} value={k}>{HOSP_EXAM_STATUS_LABEL[k]}</option>)}
            </select>
          </div>
        </div>
        <div className={s.formField}><label className={s.label}>Resultado</label><textarea className={s.textarea} rows={2} maxLength={2000} value={f.result} onChange={(e) => set('result', e.target.value)} placeholder="Hallazgos / interpretación (si está listo)" /></div>
        <div className={s.formField}><label className={s.label}>Archivo del resultado</label>
          <select className={s.input} value={f.documentId} onChange={(e) => set('documentId', e.target.value)}>
            <option value="">Sin archivo</option>
            {documents.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.fileName}</option>)}
          </select>
          <span className={s.muted}>Sube el archivo con «Subir documento» y luego selecciónalo aquí.</span>
        </div>
        <ModalActions saving={saving} disabled={!f.name.trim()} label={exam ? 'Guardar' : 'Registrar'} onClose={onClose}
          onSave={() => onSave({ name: f.name.trim(), type: f.type, status: f.status, result: orNull(f.result), documentId: f.documentId ? Number(f.documentId) : null })} />
      </div>
    </CenterModal>
  );
}

function DischargeModal({ open, petName, saving, onClose, onConfirm }: {
  open: boolean; petName: string; saving: boolean; onClose: () => void; onConfirm: (notes: string) => void;
}) {
  const [notes, setNotes] = useState('');
  useEffect(() => {
    if (!open) return;
    const reset = () => setNotes('');
    reset();
  }, [open]);
  return (
    <CenterModal open={open} onClose={onClose} title="Dar de alta" width="480px">
      <div className={s.confirmBox}>
        <p>¿Confirmas dar de alta a <strong>{petName}</strong>? Se registrará la fecha y hora actual y dejará de aparecer entre los hospitalizados.</p>
        <div className={s.formField}>
          <label className={s.label}>Indicaciones de alta</label>
          <textarea className={s.textarea} rows={3} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tratamiento en casa, próximo control…" />
        </div>
        <ModalActions saving={saving} label="Confirmar alta" onClose={onClose} onSave={() => onConfirm(notes)} />
      </div>
    </CenterModal>
  );
}

/* ───────────────── helpers de clases ───────────────── */

function medClass(status: MedicationStatus, s: Record<string, string>): string {
  if (status === 'PENDING') return s.chipWarn;
  if (status === 'SUSPENDED') return s.chipDanger;
  return s.chipOk;
}

function examClass(status: HospExamStatus, s: Record<string, string>): string {
  if (status === 'READY') return s.chipOk;
  if (status === 'IN_PROGRESS') return s.chipWarn;
  return s.chip;
}
