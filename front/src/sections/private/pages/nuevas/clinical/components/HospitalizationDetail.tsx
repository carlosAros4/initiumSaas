import s from '../Clinical.module.css';
import ButtonInitium from '../../../../../transversal/ui/Button/ButtonInitium';
import type { HospitalizationCase } from '../clinical.mock';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import MonitorWeightOutlinedIcon from '@mui/icons-material/MonitorWeightOutlined';

interface Props {
  data: HospitalizationCase;
  onDischarge?: () => void;
}

export default function HospitalizationDetail({ data: h, onDischarge }: Props) {
  return (
    <div className={s.detail}>
      {/* Resumen */}
      <div className={s.detailHeader}>
        <div className={s.detailMeta}>
          <span className={s.metaItem}><EventOutlinedIcon sx={{ fontSize: 16 }} /> {h.admissionDate} → {h.dischargeDate ?? 'En curso'}</span>
          <span className={s.metaItem}><PlaceOutlinedIcon sx={{ fontSize: 16 }} /> {h.branch} · {h.cage}</span>
          <span className={s.metaItem}><MedicalServicesOutlinedIcon sx={{ fontSize: 16 }} /> {h.vet}</span>
          <span className={s.metaItem}><MonitorWeightOutlinedIcon sx={{ fontSize: 16 }} /> {h.weightKg} kg</span>
        </div>
        {h.status !== 'Alta' && onDischarge && (
          <ButtonInitium size="sm" onClick={onDischarge}>Dar de alta</ButtonInitium>
        )}
      </div>

      <div className={s.patientLine}>
        <strong>{h.patient.name}</strong> · {h.patient.species} {h.patient.breed} · {h.patient.sex} · Tutor: {h.patient.ownerName}
      </div>

      <Field label="Motivo de ingreso" value={h.reason} />
      <Field label="Diagnóstico" value={h.diagnosis} />
      <Field label="Plan de tratamiento" value={h.plan} />
      <Field label="Dieta indicada" value={h.diet} />

      {/* Controles por horas */}
      <Section title="Controles por horas">
        <table className={s.table}>
          <thead>
            <tr><th>Hora</th><th>Temp.</th><th>FC</th><th>FR</th><th>Mucosas</th><th>Dolor</th><th>Obs.</th><th>Resp.</th></tr>
          </thead>
          <tbody>
            {h.controls.map((c) => (
              <tr key={c.id}>
                <td>{c.time}</td><td>{c.temperature}</td><td>{c.heartRate}</td><td>{c.respRate}</td>
                <td>{c.mucous}</td><td>{c.painScale}</td><td>{c.notes}</td><td>{c.by}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      {/* Medicamentos */}
      <Section title="Medicamentos registrados">
        <table className={s.table}>
          <thead>
            <tr><th>Fármaco</th><th>Dosis</th><th>Vía</th><th>Hora</th><th>Administró</th><th>Estado</th></tr>
          </thead>
          <tbody>
            {h.medications.map((m) => (
              <tr key={m.id}>
                <td>{m.drug}</td><td>{m.dose}</td><td><span className={s.chip}>{m.route}</span></td>
                <td>{m.time}</td><td>{m.administeredBy}</td>
                <td><span className={`${s.chip} ${medClass(m.status, s)}`}>{m.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      {/* Fluidoterapia */}
      {h.fluids.length > 0 && (
        <Section title="Fluidoterapia">
          <table className={s.table}>
            <thead><tr><th>Solución</th><th>Tasa</th><th>Inicio</th><th>Volumen</th></tr></thead>
            <tbody>
              {h.fluids.map((f) => (
                <tr key={f.id}><td>{f.solution}</td><td>{f.rate}</td><td>{f.startTime}</td><td>{f.volume}</td></tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}

      {/* Notas de evolución */}
      <Section title="Notas de evolución">
        <div className={s.timeline}>
          {h.evolution.map((e) => (
            <div key={e.id} className={s.timelineItem}>
              <span className={s.timelineDot} />
              <div className={s.timelineBody}>
                <span className={s.timelineHead}>{e.datetime} · {e.vet}</span>
                <p className={s.timelineText}>{e.note}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Recetas emitidas */}
      {h.prescriptions.length > 0 && (
        <Section title="Recetas emitidas">
          {h.prescriptions.map((p) => (
            <div key={p.id} className={s.rxCard}>
              <span className={s.rxHead}>{p.date} · {p.vet}</span>
              <ul className={s.rxList}>
                {p.items.map((it, i) => (
                  <li key={i}><strong>{it.drug}</strong> — {it.dose}, {it.frequency}, {it.duration}</li>
                ))}
              </ul>
              {p.notes && <span className={s.muted}>{p.notes}</span>}
            </div>
          ))}
        </Section>
      )}
    </div>
  );
}

function medClass(status: string, s: Record<string, string>): string {
  if (status === 'Pendiente') return s.chipWarn;
  if (status === 'Suspendido') return s.chipDanger;
  return s.chipOk;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className={s.detailSection}>
      <span className={s.detailLabel}>{label}</span>
      <p className={s.detailText}>{value}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={s.detailSection}>
      <span className={s.detailLabel}>{title}</span>
      {children}
    </div>
  );
}
