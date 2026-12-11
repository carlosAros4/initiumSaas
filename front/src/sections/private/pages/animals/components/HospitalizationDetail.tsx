import { useEffect, useState } from 'react';
import s from '../Animals.module.css';
import h from './PetHealth.module.css';
import c from './Clinical.module.css';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../../transversal/ui/Alert/Alert';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import AddIcon from '@mui/icons-material/Add';
import { useCallApi } from '../../../../../hooks/useCallApi';
import { apiErrorMessage } from '../../../../../utils/apiError';
import { formatDateTime, nowLocalIso } from '../../../../../utils/date';
import type { PetDocument, PetHospitalization } from '../../../../../types/petClinical';
import PrescriptionCard from './PrescriptionCard';
import LinkedDocuments from './LinkedDocuments';
import type { PetDownloads } from './usePetDownloads';

interface Props {
  petId: number;
  hospitalization: PetHospitalization;
  documents: PetDocument[];
  downloads: PetDownloads;
  canPrescribe: boolean;
  onEdit: () => void;
  onCreatePrescription: () => void;
  onAttach: () => void;
  /** Hospitalización actualizada tras registrar un control, medicamento o el alta */
  onChanged: (updated: PetHospitalization) => void;
}

const ROUTES = ['IV', 'IM', 'SC', 'Oral', 'Tópica', 'Inhalatoria', 'Otra'];
const emptyControl = () => ({ recordedAt: nowLocalIso(), temperatureC: '', heartRate: '', respRate: '', notes: '' });
const emptyMed = () => ({ drug: '', dose: '', route: 'IV', administeredAt: nowLocalIso(), notes: '' });
const numOrNull = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));
const orNull = (v: string) => (v.trim() === '' ? null : v.trim());

export default function HospitalizationDetail({
  petId, hospitalization: x, documents, downloads, canPrescribe, onEdit, onCreatePrescription, onAttach, onChanged,
}: Props) {
  const { fetcher } = useCallApi();
  const active = !x.dischargedAt;
  const base = `pets/${petId}/hospitalizations/${x.id}`;

  const [control, setControl] = useState(emptyControl);
  const [med, setMed] = useState(emptyMed);
  const [showDischarge, setShowDischarge] = useState(false);
  const [discharge, setDischarge] = useState({ dischargedAt: nowLocalIso(), dischargeNotes: '' });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Al cambiar de hospitalización se limpian los formularios
  useEffect(() => {
    const reset = () => {
      setControl(emptyControl()); setMed(emptyMed()); setShowDischarge(false); setError('');
    };
    reset();
  }, [x.id]);

  const call = async (key: string, run: () => Promise<PetHospitalization | void>, fallback: string) => {
    setBusy(key);
    setError('');
    try {
      const updated = await run();
      if (updated) onChanged(updated);
      return true;
    } catch (err) {
      setError(apiErrorMessage(err, fallback));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const addControl = async () => {
    const body = {
      recordedAt: control.recordedAt || null,
      temperatureC: numOrNull(control.temperatureC),
      heartRate: numOrNull(control.heartRate),
      respRate: numOrNull(control.respRate),
      notes: orNull(control.notes),
    };
    if (body.temperatureC == null && body.heartRate == null && body.respRate == null && !body.notes) {
      setError('Registra al menos un signo vital u observación');
      return;
    }
    if ([body.temperatureC, body.heartRate, body.respRate].some((n) => n != null && Number.isNaN(n))) {
      setError('Los signos vitales deben ser numéricos');
      return;
    }
    const ok = await call('control', () => fetcher<PetHospitalization>({
      clientType: 'InitiumSaaS-Private', path: `${base}/controls`, method: 'POST', body,
    }), 'No se pudo registrar el control');
    if (ok) setControl(emptyControl());
  };

  const addMedication = async () => {
    if (!med.drug.trim()) {
      setError('Indica el fármaco administrado');
      return;
    }
    const ok = await call('med', () => fetcher<PetHospitalization>({
      clientType: 'InitiumSaaS-Private',
      path: `${base}/medications`,
      method: 'POST',
      body: {
        drug: med.drug.trim(), dose: orNull(med.dose), route: orNull(med.route),
        administeredAt: med.administeredAt || null, notes: orNull(med.notes),
      },
    }), 'No se pudo registrar el medicamento');
    if (ok) setMed(emptyMed());
  };

  /** Borra un control o medicamento y recarga desde el padre (la API devuelve solo un mensaje) */
  const removeRow = (kind: 'controls' | 'medications', rowId: number) =>
    call(`${kind}${rowId}`, async () => {
      await fetcher<{ message: string }>({ clientType: 'InitiumSaaS-Private', path: `${base}/${kind}/${rowId}`, method: 'DELETE' });
      onChanged({
        ...x,
        controls: kind === 'controls' ? x.controls.filter((r) => r.id !== rowId) : x.controls,
        medications: kind === 'medications' ? x.medications.filter((r) => r.id !== rowId) : x.medications,
      });
    }, 'No se pudo eliminar el registro');

  const doDischarge = () =>
    call('discharge', () => fetcher<PetHospitalization>({
      clientType: 'InitiumSaaS-Private',
      path: `${base}/discharge`,
      method: 'PUT',
      body: { dischargedAt: discharge.dischargedAt || null, dischargeNotes: orNull(discharge.dischargeNotes) },
    }), 'No se pudo dar de alta');

  return (
    <div className={s.detail}>
      <div className={s.detailHeader}>
        <div className={s.detailMeta}>
          <span className={s.metaItem}>
            <EventOutlinedIcon sx={{ fontSize: 16 }} /> {formatDateTime(x.admittedAt)} → {x.dischargedAt ? formatDateTime(x.dischargedAt) : 'En curso'}
          </span>
          {x.branchName && <span className={s.metaItem}><PlaceOutlinedIcon sx={{ fontSize: 16 }} /> {x.branchName}</span>}
          {x.vetName && <span className={s.metaItem}><MedicalServicesOutlinedIcon sx={{ fontSize: 16 }} /> {x.vetName}</span>}
          {x.cage && <span className={s.chip}>{x.cage}</span>}
          <span className={`${s.statusPill} ${active ? s.statusActive : s.statusDone}`}>{active ? 'En curso' : 'Alta'}</span>
        </div>
        <div className={s.detailHeaderActions}>
          <ButtonInitium size="sm" variant="outlined" onClick={onEdit} startIcon={<EditOutlinedIcon fontSize="small" />}>
            Editar
          </ButtonInitium>
          <ButtonInitium size="sm" variant="outlined" onClick={onAttach} startIcon={<AttachFileIcon fontSize="small" />}>
            Adjuntar
          </ButtonInitium>
          {canPrescribe && (
            <ButtonInitium size="sm" variant="outlined" onClick={onCreatePrescription} startIcon={<ReceiptLongOutlinedIcon fontSize="small" />}>
              Hacer receta
            </ButtonInitium>
          )}
          {active && !showDischarge && (
            <ButtonInitium size="sm" onClick={() => { setDischarge({ dischargedAt: nowLocalIso(), dischargeNotes: '' }); setShowDischarge(true); }}>
              Dar de alta
            </ButtonInitium>
          )}
        </div>
      </div>

      {error && <AlertInitium variant="error" message={error} onClose={() => setError('')} />}

      {showDischarge && active && (
        <div className={`${c.inlineForm} ${c.inlineFormDischarge}`}>
          <div className={c.inlineField}>
            <label>Fecha y hora de alta</label>
            <input className={s.input} type="datetime-local" value={discharge.dischargedAt} min={x.admittedAt}
              max={nowLocalIso()} onChange={(e) => setDischarge((d) => ({ ...d, dischargedAt: e.target.value }))} />
          </div>
          <div className={c.inlineField}>
            <label>Indicaciones de alta</label>
            <input className={s.input} value={discharge.dischargeNotes} maxLength={5000}
              placeholder="Tratamiento en casa, próximo control…"
              onChange={(e) => setDischarge((d) => ({ ...d, dischargeNotes: e.target.value }))} />
          </div>
          <ButtonInitium size="sm" variant="outlined" onClick={() => setShowDischarge(false)} disabled={busy === 'discharge'}>
            Cancelar
          </ButtonInitium>
          <ButtonInitium size="sm" onClick={doDischarge} loading={busy === 'discharge'}>Confirmar alta</ButtonInitium>
        </div>
      )}

      <h3 className={s.detailReason}>{x.reason}</h3>

      <Field label="Diagnóstico" value={x.diagnosis} />
      <Field label="Plan de tratamiento" value={x.plan} />
      <Field label="Indicaciones de alta" value={x.dischargeNotes} />

      {/* Controles de signos vitales */}
      <div className={s.detailSection}>
        <span className={s.detailLabel}>Controles de signos vitales</span>
        {active && (
          <div className={c.inlineForm}>
            <div className={c.inlineField}>
              <label>Hora</label>
              <input className={s.input} type="datetime-local" value={control.recordedAt} min={x.admittedAt}
                max={nowLocalIso()} onChange={(e) => setControl((v) => ({ ...v, recordedAt: e.target.value }))} />
            </div>
            <div className={c.inlineField}>
              <label>Temp. (°C)</label>
              <input className={s.input} inputMode="decimal" value={control.temperatureC} placeholder="38.5"
                onChange={(e) => setControl((v) => ({ ...v, temperatureC: e.target.value }))} />
            </div>
            <div className={c.inlineField}>
              <label>FC (lpm)</label>
              <input className={s.input} inputMode="numeric" value={control.heartRate}
                onChange={(e) => setControl((v) => ({ ...v, heartRate: e.target.value }))} />
            </div>
            <div className={c.inlineField}>
              <label>FR (rpm)</label>
              <input className={s.input} inputMode="numeric" value={control.respRate}
                onChange={(e) => setControl((v) => ({ ...v, respRate: e.target.value }))} />
            </div>
            <div className={c.inlineField}>
              <label>Observaciones</label>
              <input className={s.input} value={control.notes} maxLength={500}
                onChange={(e) => setControl((v) => ({ ...v, notes: e.target.value }))} />
            </div>
            <ButtonInitium size="sm" onClick={addControl} loading={busy === 'control'} startIcon={<AddIcon fontSize="small" />}>
              Registrar
            </ButtonInitium>
          </div>
        )}
        {x.controls.length === 0 ? (
          <p className={s.muted}>Sin controles registrados.</p>
        ) : (
          <table className={s.table}>
            <thead><tr><th>Hora</th><th>Temp.</th><th>FC</th><th>FR</th><th>Observaciones</th><th>Registró</th>{active && <th />}</tr></thead>
            <tbody>
              {x.controls.map((r) => (
                <tr key={r.id}>
                  <td>{formatDateTime(r.recordedAt)}</td>
                  <td>{r.temperatureC != null ? `${r.temperatureC} °C` : '—'}</td>
                  <td>{r.heartRate ?? '—'}</td>
                  <td>{r.respRate ?? '—'}</td>
                  <td>{r.notes ?? '—'}</td>
                  <td>{r.userName ?? '—'}</td>
                  {active && (
                    <td className={h.actionsCell}>
                      <button type="button" className={`${c.iconAction} ${c.iconActionDanger}`} title="Eliminar control"
                        aria-label="Eliminar control" disabled={busy === `controls${r.id}`} onClick={() => removeRow('controls', r.id)}>
                        <DeleteOutlinedIcon fontSize="small" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Medicamentos administrados */}
      <div className={s.detailSection}>
        <span className={s.detailLabel}>Medicamentos administrados</span>
        {active && (
          <div className={`${c.inlineForm} ${c.inlineFormMed}`}>
            <div className={c.inlineField}>
              <label>Fármaco</label>
              <input className={s.input} value={med.drug} maxLength={150} placeholder="Metronidazol"
                onChange={(e) => setMed((v) => ({ ...v, drug: e.target.value }))} />
            </div>
            <div className={c.inlineField}>
              <label>Dosis</label>
              <input className={s.input} value={med.dose} maxLength={100} placeholder="15 mg/kg"
                onChange={(e) => setMed((v) => ({ ...v, dose: e.target.value }))} />
            </div>
            <div className={c.inlineField}>
              <label>Vía</label>
              <select className={`${s.select} ${c.selectFit}`} value={med.route}
                onChange={(e) => setMed((v) => ({ ...v, route: e.target.value }))}>
                {ROUTES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className={c.inlineField}>
              <label>Hora</label>
              <input className={s.input} type="datetime-local" value={med.administeredAt} min={x.admittedAt}
                max={nowLocalIso()} onChange={(e) => setMed((v) => ({ ...v, administeredAt: e.target.value }))} />
            </div>
            <div className={c.inlineField}>
              <label>Observaciones</label>
              <input className={s.input} value={med.notes} maxLength={500}
                onChange={(e) => setMed((v) => ({ ...v, notes: e.target.value }))} />
            </div>
            <ButtonInitium size="sm" onClick={addMedication} loading={busy === 'med'} startIcon={<AddIcon fontSize="small" />}>
              Registrar
            </ButtonInitium>
          </div>
        )}
        {x.medications.length === 0 ? (
          <p className={s.muted}>Sin medicamentos registrados.</p>
        ) : (
          <table className={s.table}>
            <thead><tr><th>Fármaco</th><th>Dosis</th><th>Vía</th><th>Hora</th><th>Administró</th>{active && <th />}</tr></thead>
            <tbody>
              {x.medications.map((m) => (
                <tr key={m.id}>
                  <td>{m.drug}{m.notes && <div className={s.muted}>{m.notes}</div>}</td>
                  <td>{m.dose ?? '—'}</td>
                  <td>{m.route ? <span className={s.chip}>{m.route}</span> : '—'}</td>
                  <td>{formatDateTime(m.administeredAt)}</td>
                  <td>{m.userName ?? '—'}</td>
                  {active && (
                    <td className={h.actionsCell}>
                      <button type="button" className={`${c.iconAction} ${c.iconActionDanger}`} title="Eliminar registro"
                        aria-label="Eliminar medicamento" disabled={busy === `medications${m.id}`} onClick={() => removeRow('medications', m.id)}>
                        <DeleteOutlinedIcon fontSize="small" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {x.prescriptions.length > 0 && (
        <div className={s.detailSection}>
          <span className={s.detailLabel}>Recetas emitidas</span>
          <div className={c.linkedList}>
            {x.prescriptions.map((rx) => (
              <PrescriptionCard key={rx.id} prescription={rx} downloading={downloads.busyKey === `rx${rx.id}`}
                onDownload={() => downloads.downloadPrescription(rx)} />
            ))}
          </div>
        </div>
      )}

      <LinkedDocuments documents={documents} downloads={downloads} />
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className={s.detailSection}>
      <span className={s.detailLabel}>{label}</span>
      <p className={`${s.detailText} ${c.preWrap}`}>{value}</p>
    </div>
  );
}
