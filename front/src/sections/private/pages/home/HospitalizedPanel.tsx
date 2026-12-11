import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import s from './HospitalizedPanel.module.css';
import Spinner from '../../../transversal/ui/Spinner/Spinner';
import AlertInitium from '../../../transversal/ui/Alert/Alert';
import { useCallApi } from '../../../../hooks/useCallApi';
import { useSession } from '../../../../hooks/useSession';
import {
  HOSP_BOARD_STATUS_LABEL,
  hospBoardStatus,
  type HospitalizationListItem,
} from '../../../../types/petClinical';
import { hospStatusClass, speciesEmoji } from '../clinical/clinical.utils';

/** Pacientes hospitalizados en curso; cada tarjeta abre su ficha en la página "Hospitalización". */
export default function HospitalizedPanel() {
  const { fetcher } = useCallApi();
  const { modules } = useSession();
  const navigate = useNavigate();

  const [cases, setCases] = useState<HospitalizationListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Ruta de la página de hospitalización (solo si el usuario tiene acceso a ella)
  const hospitalizationUrl = modules?.find((m) => m.module === 'Hospitalization')?.url ?? null;

  useEffect(() => {
    fetcher<HospitalizationListItem[]>({ clientType: 'InitiumSaaS-Private', path: 'hospitalizations', method: 'GET' })
      .then((data) => setCases(data ?? []))
      .catch(() => setError('No se pudieron cargar los pacientes hospitalizados'))
      .finally(() => setIsLoading(false));
  }, [fetcher]);

  const active = useMemo(() => cases.filter((c) => !c.dischargedAt), [cases]);
  const criticalCount = active.filter((c) => c.clinicalStatus === 'CRITICAL').length;

  const open = (id: number) => {
    if (hospitalizationUrl) navigate(`../${hospitalizationUrl.replace(/^\//, '')}?id=${id}`);
  };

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

      {error && <AlertInitium variant="error" message={error} />}

      {isLoading ? (
        <Spinner size="md" isVisibleModule />
      ) : active.length === 0 ? (
        <div className={s.empty}>No hay pacientes hospitalizados en este momento.</div>
      ) : (
        <div className={s.grid}>
          {active.map((c) => {
            const status = hospBoardStatus(c);
            return (
              <button key={c.id} className={s.card} onClick={() => open(c.id)} disabled={!hospitalizationUrl}>
                <div className={s.cardTop}>
                  <span className={s.pet}>{speciesEmoji(c.species)} {c.petName}</span>
                  <span className={`${s.pill} ${hospStatusClass(status, pillClasses(s))}`}>{HOSP_BOARD_STATUS_LABEL[status]}</span>
                </div>
                <span className={s.meta}>{c.breed ?? c.species} · {c.ownerName}</span>
                <span className={s.meta}>🏥 {[c.branchName, c.cage].filter(Boolean).join(' · ') || '—'}</span>
                <span className={s.reason}>{c.reason}</span>
                {hospitalizationUrl && <span className={s.link}>Ver ficha ›</span>}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

/** Este panel no tiene píldora de alta: se mapean sus clases a las que espera hospStatusClass */
const pillClasses = (s: Record<string, string>) => ({
  pillCritical: s.pillCritical,
  pillStable: s.pillStable,
  pillActive: s.pillActive,
  pillDone: s.pillActive,
});
