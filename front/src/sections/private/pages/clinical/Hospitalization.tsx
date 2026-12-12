import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import s from './Clinical.module.css';
import Spinner from '../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../transversal/ui/Alert/Alert';
import HospitalizationDetailPage from './HospitalizationDetailPage';
import PageHeader from '../../../transversal/ui/PageHeader/PageHeader';
import StatCard from '../../../transversal/ui/StatCard/StatCard';
import EmptyState from '../../../transversal/ui/EmptyState/EmptyState';
import { useCallApi } from '../../../../hooks/useCallApi';
import { useSession } from '../../../../hooks/useSession';
import { formatDate } from '../../../../utils/date';
import {
  HOSP_BOARD_STATUS_LABEL,
  hospBoardStatus,
  type HospBoardStatus,
  type HospitalizationListItem,
} from '../../../../types/petClinical';
import { branchOptions, hospStatusClass, sexLabel, speciesEmoji } from './clinical.utils';
import LocalHospitalOutlinedIcon from '@mui/icons-material/LocalHospitalOutlined';
import HotelOutlinedIcon from '@mui/icons-material/HotelOutlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import SearchIcon from '@mui/icons-material/Search';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import MeetingRoomOutlinedIcon from '@mui/icons-material/MeetingRoomOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

const ALL = '__all__';
type StatusFilter = 'ACTIVE' | HospBoardStatus;
const STATUS_FILTERS: StatusFilter[] = ['ACTIVE', 'CRITICAL', 'STABLE', 'OBSERVATION', 'DISCHARGED'];
const FILTER_LABEL: Record<StatusFilter, string> = { ACTIVE: 'Activos', ...HOSP_BOARD_STATUS_LABEL };

export default function Hospitalization() {
  const { fetcher } = useCallApi();
  const { branches: sessionBranches } = useSession();
  const [searchParams, setSearchParams] = useSearchParams();

  const [cases, setCases] = useState<HospitalizationListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ACTIVE');
  const [branchFilter, setBranchFilter] = useState<string>(ALL);
  const [search, setSearch] = useState('');

  // ?id=<hospitalización> abre la ficha directo (lo usa el panel del inicio)
  const paramId = Number(searchParams.get('id'));
  const [selectedId, setSelectedId] = useState<number | null>(Number.isInteger(paramId) && paramId > 0 ? paramId : null);

  const load = useCallback(() => {
    setIsLoading(true);
    setError('');
    fetcher<HospitalizationListItem[]>({ clientType: 'InitiumSaaS-Private', path: 'hospitalizations', method: 'GET' })
      .then((data) => setCases(data ?? []))
      .catch(() => setError('No se pudieron cargar las hospitalizaciones'))
      .finally(() => setIsLoading(false));
  }, [fetcher]);

  useEffect(() => {
    const run = () => { load(); };
    run();
  }, [load]);

  const branches = useMemo(
    () => branchOptions(sessionBranches, cases.map((c) => c.branchName)),
    [sessionBranches, cases],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return cases.filter((c) => {
      const status = hospBoardStatus(c);
      const matchStatus = statusFilter === 'ACTIVE' ? status !== 'DISCHARGED' : status === statusFilter;
      const matchBranch = branchFilter === ALL || c.branchName === branchFilter;
      const matchSearch = !term || c.petName.toLowerCase().includes(term) || c.ownerName.toLowerCase().includes(term);
      return matchStatus && matchBranch && matchSearch;
    });
  }, [cases, statusFilter, branchFilter, search]);

  const closeDetail = () => {
    setSelectedId(null);
    if (searchParams.has('id')) {
      searchParams.delete('id');
      setSearchParams(searchParams, { replace: true });
    }
    load();
  };

  // Drill-down: si hay paciente seleccionado, mostramos la ficha completa
  if (selectedId !== null) {
    return <HospitalizationDetailPage hospitalizationId={selectedId} onBack={closeDetail} />;
  }

  if (isLoading) return <Spinner size="md" isVisibleModule />;

  const countFor = (st: StatusFilter) =>
    cases.filter((c) => (st === 'ACTIVE' ? hospBoardStatus(c) !== 'DISCHARGED' : hospBoardStatus(c) === st)).length;

  return (
    <div className={s.page}>
      <PageHeader
        icon={<LocalHospitalOutlinedIcon />}
        title="Hospitalización"
        subtitle="Pacientes hospitalizados, monitoreo y altas (altas de los últimos 30 días)."
      />

      {error && <AlertInitium variant="error" message={error} />}

      {/* KPIs */}
      <div className={s.kpis}>
        <StatCard icon={<HotelOutlinedIcon />} label="Hospitalizados" value={countFor('ACTIVE')} tone="primary"
          onClick={() => setStatusFilter('ACTIVE')} active={statusFilter === 'ACTIVE'} />
        <StatCard icon={<MonitorHeartOutlinedIcon />} label="Críticos" value={countFor('CRITICAL')} tone="danger"
          hint={countFor('CRITICAL') > 0 ? 'Requieren monitoreo constante' : 'Sin pacientes críticos'}
          onClick={() => setStatusFilter('CRITICAL')} active={statusFilter === 'CRITICAL'} />
        <StatCard icon={<CheckCircleOutlineIcon />} label="Alta reciente" value={countFor('DISCHARGED')} tone="success"
          onClick={() => setStatusFilter('DISCHARGED')} active={statusFilter === 'DISCHARGED'} />
      </div>

      {/* Filtros */}
      <div className={s.toolbar}>
        <div className={s.searchBox}>
          <span className={s.searchIcon}><SearchIcon /></span>
          <input
            className={s.searchInput}
            placeholder="Buscar por paciente o tutor…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className={s.select} value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
          <option value={ALL}>Todas las sucursales</option>
          {branches.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      </div>

      {/* Chips de estado */}
      <div className={s.statusChips}>
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            className={`${s.statusChip} ${statusFilter === st ? s.statusChipActive : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {FILTER_LABEL[st]} <span className={s.chipCount}>{countFor(st)}</span>
          </button>
        ))}
      </div>

      {/* Tablero de pacientes */}
      {filtered.length === 0 ? (
        <EmptyState icon={<HotelOutlinedIcon />} title="Sin pacientes" description="No hay pacientes para los filtros seleccionados. Se hospitaliza desde la ficha de la mascota." />
      ) : (
        <div className={s.cardGrid}>
          {filtered.map((c) => {
            const status = hospBoardStatus(c);
            return (
              <article key={c.id} className={`${s.hospCard} ${cardTone(status, s)}`}>
                <div className={s.hospCardTop}>
                  <span className={s.hospPet}>
                    <span className={s.hospAvatar}>{speciesEmoji(c.species)}</span>
                    <span className={s.hospName}>
                      <b>{c.petName}</b>
                      <span>{c.breed ?? c.species} · {sexLabel(c.sex)}</span>
                    </span>
                  </span>
                  <span className={`${s.statusPill} ${hospStatusClass(status, s)}`}>{HOSP_BOARD_STATUS_LABEL[status]}</span>
                </div>
                <p className={s.hospReason}>{c.reason}</p>
                <div className={s.hospCardMeta}>
                  <span><PersonOutlinedIcon />{c.ownerName}</span>
                  <span><MeetingRoomOutlinedIcon />{[c.branchName, c.cage].filter(Boolean).join(' · ') || '—'}</span>
                  <span><EventOutlinedIcon />Ingreso {formatDate(c.admittedAt)}</span>
                  <span><MedicalServicesOutlinedIcon />{c.vetName ?? '—'}</span>
                </div>
                <div className={s.hospCardActions}>
                  <ButtonInitium size="sm" variant="outlined" endIcon={<ArrowForwardIcon fontSize="small" />} onClick={() => setSelectedId(c.id)}>
                    Abrir ficha
                  </ButtonInitium>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function cardTone(status: HospBoardStatus, s: Record<string, string>): string {
  if (status === 'CRITICAL') return s.hospCritical;
  if (status === 'DISCHARGED') return s.hospDone;
  if (status === 'STABLE') return s.hospStable;
  return '';
}
