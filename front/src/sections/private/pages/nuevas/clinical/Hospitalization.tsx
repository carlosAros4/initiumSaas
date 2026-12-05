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

  return (
    <div className={s.page}>
      <div className={s.header}>
        <div>
          <h1 className={s.title}>Hospitalización <span className={s.mockBadge}>Esta página es un mock</span></h1>
          <p className={s.subtitle}>Pacientes hospitalizados, monitoreo y altas.</p>
        </div>
      </div>

      {/* KPIs */}
      <div className={s.kpis}>
        <div className={s.kpi}>
          <span className={s.kpiNum}>{activeCount}</span>
          <span className={s.kpiLabel}>Hospitalizados</span>
        </div>
        <div className={`${s.kpi} ${s.kpiDanger}`}>
          <span className={s.kpiNum}>{criticalCount}</span>
          <span className={s.kpiLabel}>Críticos</span>
        </div>
        <div className={s.kpi}>
          <span className={s.kpiNum}>{cases.filter((c) => c.status === 'Alta').length}</span>
          <span className={s.kpiLabel}>Alta reciente</span>
        </div>
      </div>

      {/* Filtros */}
      <div className={s.toolbar}>
        <div className={s.searchBox}>
          <span className={s.searchIcon}>🔍</span>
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
            className={`${s.statusChip} ${statusFilter === st ? s.statusChipActive : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Tablero de pacientes */}
      {filtered.length === 0 ? (
        <div className={s.empty}>No hay pacientes para los filtros seleccionados.</div>
      ) : (
        <div className={s.cardGrid}>
          {filtered.map((c) => (
            <div key={c.id} className={s.hospCard}>
              <div className={s.hospCardTop}>
                <span className={s.hospPet}>
                  {c.patient.species === 'Gato' ? '🐱' : c.patient.species === 'Perro' ? '🐶' : '🐾'} {c.patient.name}
                </span>
                <span className={`${s.statusPill} ${statusClass(c.status, s)}`}>{c.status}</span>
              </div>
              <div className={s.hospCardMeta}>
                <span>{c.patient.breed} · {c.patient.sex}</span>
                <span>👤 {c.patient.ownerName}</span>
                <span>🏥 {c.branch} · {c.cage}</span>
                <span>📅 Ingreso: {c.admissionDate}</span>
                <span>👨‍⚕️ {c.vet}</span>
              </div>
              <p className={s.hospReason}>{c.reason}</p>
              <div className={s.hospCardActions}>
                <ButtonInitium size="sm" onClick={() => setSelectedId(c.id)}>
                  Abrir ficha completa
                </ButtonInitium>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function statusClass(status: HospStatus, s: Record<string, string>): string {
  if (status === 'Crítico') return s.pillCritical;
  if (status === 'Alta') return s.pillDone;
  if (status === 'Estable') return s.pillStable;
  return s.pillActive;
}
