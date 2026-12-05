import s from '../Animals.module.css';
import ButtonInitium from '../../../../../transversal/ui/Button/ButtonInitium';
import type { Consultation } from '../animals.mock';

interface Props {
  consultation: Consultation;
  onCreatePrescription: () => void;
}

export default function ConsultationDetail({ consultation: c, onCreatePrescription }: Props) {
  return (
    <div className={s.detail}>
      <div className={s.detailHeader}>
        <div className={s.detailMeta}>
          <span>📅 {c.date}</span>
          <span>🏥 {c.branch}</span>
          <span>👨‍⚕️ {c.vet}</span>
        </div>
        <ButtonInitium size="sm" variant="outlined" onClick={onCreatePrescription}>
          📝 Hacer receta
        </ButtonInitium>
      </div>

      <h3 className={s.detailReason}>{c.reason}</h3>

      {/* Constantes vitales */}
      <div className={s.vitals}>
        <div className={s.vital}><span className={s.vitalK}>Temperatura</span><span className={s.vitalV}>{c.vitals.temperature}</span></div>
        <div className={s.vital}><span className={s.vitalK}>Frec. cardíaca</span><span className={s.vitalV}>{c.vitals.heartRate}</span></div>
        <div className={s.vital}><span className={s.vitalK}>Frec. respiratoria</span><span className={s.vitalV}>{c.vitals.respRate}</span></div>
        <div className={s.vital}><span className={s.vitalK}>Peso</span><span className={s.vitalV}>{c.vitals.weight}</span></div>
      </div>

      <Field label="Anamnesis" value={c.anamnesis} />
      <Field label="Examen físico" value={c.physicalExam} />
      <Field label="Diagnóstico" value={c.diagnosis} />
      <Field label="Tratamiento" value={c.treatment} />
      <Field label="Pronóstico" value={c.prognosis} />

      {/* Exámenes */}
      <div className={s.detailSection}>
        <span className={s.detailLabel}>Exámenes complementarios</span>
        {c.exams.length === 0 ? (
          <p className={s.muted}>No se realizaron exámenes.</p>
        ) : (
          <table className={s.table}>
            <thead><tr><th>Examen</th><th>Resultado</th><th>Estado</th></tr></thead>
            <tbody>
              {c.exams.map((e) => (
                <tr key={e.id}>
                  <td>{e.name}</td>
                  <td>{e.result}</td>
                  <td><span className={s.chip}>{e.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Recetas emitidas */}
      {c.prescriptions.length > 0 && (
        <div className={s.detailSection}>
          <span className={s.detailLabel}>Recetas emitidas</span>
          {c.prescriptions.map((p) => (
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
