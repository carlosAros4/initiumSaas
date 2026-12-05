import { useEffect, useMemo, useState } from 'react';
import s from './HospitalizedPanel.module.css';
import Spinner from '../../../transversal/ui/Spinner/Spinner';
import CenterModal from '../../../transversal/modal/central/CenterModal';
import { getHospitalizations, type HospitalizationCase, type HospStatus } from '../nuevas/clinical/clinical.mock';
import HospitalizationDetail from '../nuevas/clinical/components/HospitalizationDetail';

export default function HospitalizedPanel() {
  const [cases, setCases] = useState<HospitalizationCase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [detail, setDetail] = useState<HospitalizationCase | null>(null);

  useEffect(() => {
    getHospitalizations()
      .then(setCases)
      .finally(() => setIsLoading(false));
  }, []);

  // Solo pacientes activos (no dados de alta)
  const active = useMemo(() => cases.filter((c) => c.status !== 'Alta'), [cases]);
  const criticalCount = active.filter((c) => c.status === 'Crítico').length;

  return (
    <section className={s.panel}>
      <div className={s.head}>
        <div>
          <h2 className={s.title}>🏥 Pacientes hospitalizados</h2>
          <p className={s.sub}>
            {active.length} activo{active.length === 1 ? '' : 's'}
            {criticalCount > 0 && <span className={s.critical}> · {criticalCount} crítico{criticalCount === 1 ? '' : 's'}</span>}
          </p>
        </div>
      </div>

      {isLoading ? (
        <Spinner size="md" isVisibleModule />
      ) : active.length === 0 ? (
        <div className={s.empty}>No hay pacientes hospitalizados en este momento.</div>
      ) : (
        <div className={s.grid}>
          {active.map((c) => (
            <button key={c.id} className={s.card} onClick={() => setDetail(c)}>
              <div className={s.cardTop}>
                <span className={s.pet}>
                  {c.patient.species === 'Gato' ? '🐱' : c.patient.species === 'Perro' ? '🐶' : '🐾'} {c.patient.name}
                </span>
                <span className={`${s.pill} ${statusClass(c.status, s)}`}>{c.status}</span>
              </div>
              <span className={s.meta}>{c.patient.breed} · {c.patient.ownerName}</span>
              <span className={s.meta}>🏥 {c.branch} · {c.cage}</span>
              <span className={s.reason}>{c.reason}</span>
              <span className={s.link}>Ver ficha ›</span>
            </button>
          ))}
        </div>
      )}

      <CenterModal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Ficha de hospitalización · ${detail.patient.name}` : ''}
        width="900px"
      >
        {detail && <HospitalizationDetail data={detail} />}
      </CenterModal>
    </section>
  );
}

function statusClass(status: HospStatus, s: Record<string, string>): string {
  if (status === 'Crítico') return s.pillCritical;
  if (status === 'Estable') return s.pillStable;
  return s.pillActive;
}
