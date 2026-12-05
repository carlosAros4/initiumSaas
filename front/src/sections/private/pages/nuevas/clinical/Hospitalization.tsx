import { useEffect, useMemo, useState } from 'react';
import s from './Clinical.module.css';
import Spinner from '../../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import {
  getHospitalizations,
  BRANCHES,
  type HospitalizationCase,
  type HospStatus,
} from './clinical.mock';
import HospitalizationDetailPage from './HospitalizationDetailPage';
import PageHeader from '../../../../transversal/ui/PageHeader/PageHeader';
import StatCard from '../../../../transversal/ui/StatCard/StatCard';
import EmptyState from '../../../../transversal/ui/EmptyState/EmptyState';
import { formatDate } from '../../../../../utils/date';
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
const STATUS_FILTERS: (HospStatus | 'Activos')[] = ['Activos', 'Crítico', 'Estable', 'En curso', 'Alta'];

export default function Hospitalization() {
  const [cases, setCases] = useState<HospitalizationCase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('Activos');
  const [branchFilter, setBranchFilter] = useState<string>(ALL);
  const [search, setSearch] = useState('');

  const [selectedId, setSelectedId] = useState<number | null>(null);

  const load = () => {
    setIsLoading(true);
    getHospitalizations()
      .then(setCases)
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return cases.filter((c) => {
      const matchStatus =
        statusFilter === 'Activos' ? c.status !== 'Alta' : c.status === statusFilter;
      const matchBranch = branchFilter === ALL || c.branch === branchFilter;
      const term = search.trim().toLowerCase();
      const matchSearch =
        !term ||
        c.patient.name.toLowerCase().includes(term) ||
        c.patient.ownerName.toLowerCase().includes(term);
      return matchStatus && matchBranch && matchSearch;
    });
  }, [cases, statusFilter, branchFilter, search]);

  const activeCount = cases.filter((c) => c.status !== 'Alta').length;
  const criticalCount = cases.filter((c) => c.status === 'Crítico').length;

  // Drill-down: si hay paciente seleccionado, mostramos la ficha completa
  if (selectedId !== null) {
    return (
      <HospitalizationDetailPage
        hospitalizationId={selectedId}
        onBack={() => { setSelectedId(null); load(); }}
      />
    );
  }

  if (isLoading) return <Spinner size="md" isVisibleModule />;

  const countFor = (st: (typeof STATUS_FILTERS)[number]) =>
    st === "Activos" ? activeCount : cases.filter((c) => c.status === st).length;

  return (
    <div className={s.page}>
      <PageHeader
        icon={<LocalHospitalOutlinedIcon />}
        title={<>Hospitalización <span className={s.mockBadge}>Mock</span></>}
        subtitle="Pacientes hospitalizados, monitoreo y altas."
      />

      {/* KPIs */}
      <div className={s.kpis}>
        <StatCard icon={<HotelOutlinedIcon />} label="Hospitalizados" value={activeCount} tone="primary"
          onClick={() => setStatusFilter("Activos")} active={statusFilter === "Activos"} />
        <StatCard icon={<MonitorHeartOutlinedIcon />} label="Críticos" value={criticalCount} tone="danger"
          hint={criticalCount > 0 ? "Requieren monitoreo constante" : "Sin pacientes críticos"}
          onClick={() => setStatusFilter("Crítico")} active={statusFilter === "Crítico"} />
        <StatCard icon={<CheckCircleOutlineIcon />} label="Alta reciente" value={cases.filter((c) => c.status === "Alta").length} tone="success"
          onClick={() => setStatusFilter("Alta")} active={statusFilter === "Alta"} />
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
          {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      </div>

      {/* Chips de estado */}
      <div className={s.statusChips}>
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            className={`${s.statusChip} ${statusFilter === st ? s.statusChipActive : ""}`}
            onClick={() => setStatusFilter(st)}
          >
            {st} <span className={s.chipCount}>{countFor(st)}</span>
          </button>
        ))}
      </div>

      {/* Tablero de pacientes */}
      {filtered.length === 0 ? (
        <EmptyState icon={<HotelOutlinedIcon />} title="Sin pacientes" description="No hay pacientes para los filtros seleccionados." />
      ) : (
        <div className={s.cardGrid}>
          {filtered.map((c) => (
            <article key={c.id} className={`${s.hospCard} ${cardTone(c.status, s)}`}>
              <div className={s.hospCardTop}>
                <span className={s.hospPet}>
                  <span className={s.hospAvatar}>{c.patient.species === "Gato" ? "🐱" : c.patient.species === "Perro" ? "🐶" : "🐾"}</span>
                  <span className={s.hospName}>
                    <b>{c.patient.name}</b>
                    <span>{c.patient.breed} · {c.patient.sex}</span>
                  </span>
                </span>
                <span className={`${s.statusPill} ${statusClass(c.status, s)}`}>{c.status}</span>
              </div>
              <p className={s.hospReason}>{c.reason}</p>
              <div className={s.hospCardMeta}>
                <span><PersonOutlinedIcon />{c.patient.ownerName}</span>
                <span><MeetingRoomOutlinedIcon />{c.branch} · {c.cage}</span>
                <span><EventOutlinedIcon />Ingreso {formatDate(c.admissionDate)}</span>
                <span><MedicalServicesOutlinedIcon />{c.vet}</span>
              </div>
              <div className={s.hospCardActions}>
                <ButtonInitium size="sm" variant="outlined" endIcon={<ArrowForwardIcon fontSize="small" />} onClick={() => setSelectedId(c.id)}>
                  Abrir ficha
                </ButtonInitium>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function cardTone(status: HospStatus, s: Record<string, string>): string {
  if (status === "Crítico") return s.hospCritical;
  if (status === "Alta") return s.hospDone;
  if (status === "Estable") return s.hospStable;
  return "";
}

function statusClass(status: HospStatus, s: Record<string, string>): string {
  if (status === 'Crítico') return s.pillCritical;
  if (status === 'Alta') return s.pillDone;
  if (status === 'Estable') return s.pillStable;
  return s.pillActive;
}
