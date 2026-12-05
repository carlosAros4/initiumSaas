import s from '../Animals.module.css';
import ButtonInitium from '../../../../../transversal/ui/Button/ButtonInitium';
import type { Hospitalization } from '../animals.mock';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';

interface Props {
  hospitalization: Hospitalization;
  onCreatePrescription: () => void;
  onDischarge?: () => void;
}

export default function HospitalizationDetail({ hospitalization: h, onCreatePrescription, onDischarge }: Props) {
  return (
    <div className={s.detail}>
      <div className={s.detailHeader}>
        <div className={s.detailMeta}>
          <span className={s.metaItem}><EventOutlinedIcon sx={{ fontSize: 16 }} /> {h.admissionDate} → {h.dischargeDate ?? 'En curso'}</span>
          <span className={s.metaItem}><PlaceOutlinedIcon sx={{ fontSize: 16 }} /> {h.branch}</span>
          <span className={s.metaItem}><MedicalServicesOutlinedIcon sx={{ fontSize: 16 }} /> {h.vet}</span>
          <span className={`${s.statusPill} ${h.status === 'En curso' ? s.statusActive : s.statusDone}`}>{h.status}</span>
        </div>
        <div className={s.detailHeaderActions}>
          <ButtonInitium size="sm" variant="outlined" onClick={onCreatePrescription} startIcon={<ReceiptLongOutlinedIcon fontSize="small" />}>
            Hacer receta
          </ButtonInitium>
          {h.status === 'En curso' && onDischarge && (
            <ButtonInitium size="sm" onClick={onDischarge}>
              Dar de alta
            </ButtonInitium>
          )}
        </div>
      </div>

      <h3 className={s.detailReason}>{h.reason}</h3>

      <Field label="Diagnóstico" value={h.diagnosis} />
      <Field label="Plan de tratamiento" value={h.plan} />

      {/* Controles por horas */}
      <div className={s.detailSection}>
        <span className={s.detailLabel}>Controles por horas</span>
        <table className={s.table}>
          <thead>
            <tr><th>Hora</th><th>Temp.</th><th>FC</th><th>FR</th><th>Observaciones</th></tr>
          </thead>
          <tbody>
            {h.controls.map((ctrl, i) => (
              <tr key={i}>
                <td>{ctrl.time}</td>
                <td>{ctrl.temperature}</td>
                <td>{ctrl.heartRate}</td>
                <td>{ctrl.respRate}</td>
                <td>{ctrl.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Medicamentos administrados */}
      <div className={s.detailSection}>
        <span className={s.detailLabel}>Medicamentos administrados</span>
        <table className={s.table}>
          <thead>
            <tr><th>Fármaco</th><th>Dosis</th><th>Vía</th><th>Hora</th><th>Administró</th></tr>
          </thead>
          <tbody>
            {h.medications.map((m) => (
              <tr key={m.id}>
                <td>{m.drug}</td>
                <td>{m.dose}</td>
                <td><span className={s.chip}>{m.route}</span></td>
                <td>{m.time}</td>
                <td>{m.administeredBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Recetas emitidas */}
      {h.prescriptions.length > 0 && (
        <div className={s.detailSection}>
          <span className={s.detailLabel}>Recetas emitidas</span>
          {h.prescriptions.map((p) => (
            <div key={p.id} className={s.rxCard}>
              <span className={s.rxHead}>{p.date} · {p.vet}</span>
              <ul className={s.rxList}>
                {p.items.map((it, i) => (
                  <li key={i}>
                    <strong>{it.drug}</strong> — {it.dose}, {it.frequency}, {it.duration}
                  </li>
                ))}
              </ul>
              {p.notes && <span className={s.muted}>{p.notes}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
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
