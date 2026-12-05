import { useEffect, useMemo, useState } from 'react';
import s from './Clinical.module.css';
import Spinner from '../../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import {
  getConsultations,
  createConsultation,
  BRANCHES,
  VETS,
  type Consultation,
  type PatientRef,
} from './clinical.mock';
import ConsultationDetailPage from './ConsultationDetailPage';
import SelectPatientModal from './components/SelectPatientModal';
import PageHeader from '../../../../transversal/ui/PageHeader/PageHeader';
import StatCard from '../../../../transversal/ui/StatCard/StatCard';
import EmptyState from '../../../../transversal/ui/EmptyState/EmptyState';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import AddIcon from '@mui/icons-material/Add';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import TodayOutlinedIcon from '@mui/icons-material/TodayOutlined';
import SearchIcon from '@mui/icons-material/Search';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

const ALL = '__all__';
const MONTHS = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
const TYPES = ['General', 'Control', 'Urgencia', 'Especialidad'] as const;

export default function MedicalConsultation() {
  const [items, setItems] = useState<Consultation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>(ALL);
  const [vetFilter, setVetFilter] = useState<string>(ALL);
  const [typeFilter, setTypeFilter] = useState<string>(ALL);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectOpen, setSelectOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = () => {
    setIsLoading(true);
    getConsultations()
      .then(setItems)
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return items.filter((c) => {
      const term = search.trim().toLowerCase();
      const matchSearch =
        !term ||
        c.patient.name.toLowerCase().includes(term) ||
        c.patient.ownerName.toLowerCase().includes(term) ||
        c.reason.toLowerCase().includes(term);
      const matchBranch = branchFilter === ALL || c.branch === branchFilter;
      const matchVet = vetFilter === ALL || c.vet === vetFilter;
      const matchType = typeFilter === ALL || c.type === typeFilter;
      return matchSearch && matchBranch && matchVet && matchType;
    });
  }, [items, search, branchFilter, vetFilter, typeFilter]);

  const handleSelectPatient = async (patient: PatientRef) => {
    setCreating(true);
    const consultation = await createConsultation(patient, VETS[0], BRANCHES[0]);
    setCreating(false);
    setSelectOpen(false);
    setSelectedId(consultation.id); // entra directo a la ficha de la consulta
  };

  // Drill-down: ver / crear consulta en página completa
  if (selectedId !== null) {
    return (
      <ConsultationDetailPage
        consultationId={selectedId}
        onBack={() => { setSelectedId(null); load(); }}
      />
    );
  }

  if (isLoading) return <Spinner size="md" isVisibleModule />;

  const inProgress = items.filter((c) => c.status === "En curso").length;
  const today = new Date().toISOString().slice(0, 10);
  const todayCount = items.filter((c) => c.date.slice(0, 10) === today).length;

  return (
    <div className={s.page}>
      <PageHeader
        icon={<MedicalServicesOutlinedIcon />}
        title={<>Consultas médicas <span className={s.mockBadge}>Mock</span></>}
        subtitle="Registro y seguimiento de atenciones clínicas."
        actions={
          <ButtonInitium loading={creating} startIcon={<AddIcon fontSize="small" />} onClick={() => setSelectOpen(true)}>
            Nueva consulta
          </ButtonInitium>
        }
      />

      <div className={s.kpis}>
        <StatCard icon={<EventNoteOutlinedIcon />} label="Consultas registradas" value={items.length} tone="primary" />
        <StatCard icon={<PendingActionsOutlinedIcon />} label="En curso" value={inProgress} tone="warning" />
        <StatCard icon={<TodayOutlinedIcon />} label="Hoy" value={todayCount} tone="info" />
      </div>

      {/* Filtros */}
      <div className={s.toolbar}>
        <div className={s.searchBox}>
          <span className={s.searchIcon}><SearchIcon /></span>
          <input
            className={s.searchInput}
            placeholder="Buscar por paciente, tutor o motivo…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className={s.select} value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
          <option value={ALL}>Todas las sucursales</option>
          {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select className={s.select} value={vetFilter} onChange={(e) => setVetFilter(e.target.value)}>
          <option value={ALL}>Todos los veterinarios</option>
          {VETS.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select className={s.select} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value={ALL}>Todos los tipos</option>
          {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <EmptyState icon={<EventNoteOutlinedIcon />} title="No se encontraron consultas" description="Prueba con otros filtros o crea una nueva consulta." />
      ) : (
        <div className={s.list}>
          {filtered.map((c) => {
            const [y, m, d] = c.date.slice(0, 10).split("-");
            return (
              <button key={c.id} className={s.rowCard} onClick={() => setSelectedId(c.id)}>
                <span className={s.dateBox}>
                  <b>{d}</b>
                  <span>{MONTHS[Number(m) - 1]} {y?.slice(2)}</span>
                </span>
                <div className={s.rowMain}>
                  <span className={s.rowTitle}>
                    {c.patient.species === "Gato" ? "🐱" : c.patient.species === "Perro" ? "🐶" : "🐾"} {c.patient.name}
                    <span className={s.chip}>{c.type}</span>
                    <span className={`${s.statusPill} ${c.status === "En curso" ? s.pillActive : s.pillDone}`}>{c.status}</span>
                  </span>
                  <span className={s.rowSub}>{c.reason || "Consulta sin motivo registrado"}</span>
                  <span className={s.rowMeta}>
                    <span><PersonOutlinedIcon />{c.patient.ownerName}</span>
                    <span><MedicalServicesOutlinedIcon />{c.vet}</span>
                    <span><PlaceOutlinedIcon />{c.branch}</span>
                  </span>
                </div>
                <span className={s.rowArrow}><ChevronRightIcon /></span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selector de paciente para nueva consulta */}
      <SelectPatientModal
        open={selectOpen}
        onClose={() => setSelectOpen(false)}
        onSelect={handleSelectPatient}
      />
    </div>
  );
}
