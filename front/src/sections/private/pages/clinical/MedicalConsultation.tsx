import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import s from './Clinical.module.css';
import Spinner from '../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../transversal/ui/Alert/Alert';
import ConsultationDetailPage from './ConsultationDetailPage';
import SelectPatientModal from './components/SelectPatientModal';
import PageHeader from '../../../transversal/ui/PageHeader/PageHeader';
import StatCard from '../../../transversal/ui/StatCard/StatCard';
import EmptyState from '../../../transversal/ui/EmptyState/EmptyState';
import { useCallApi } from '../../../../hooks/useCallApi';
import { useSession } from '../../../../hooks/useSession';
import { apiErrorMessage } from '../../../../utils/apiError';
import { todayIso } from '../../../../utils/date';
import {
  CONSULTATION_STATUS_LABEL,
  CONSULTATION_TYPE_LABEL,
  type ConsultationDetail,
  type ConsultationListItem,
  type ConsultationType,
} from '../../../../types/petClinical';
import { branchOptions, speciesEmoji } from './clinical.utils';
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
const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const TYPES = Object.keys(CONSULTATION_TYPE_LABEL) as ConsultationType[];

/** Valores distintos (sin vacíos) ordenados, para armar los filtros desde los datos */
const distinct = (values: (string | null)[]) =>
  [...new Set(values.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, 'es'));

export default function MedicalConsultation() {
  const { fetcher } = useCallApi();
  const { access, branches: sessionBranches } = useSession();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState<ConsultationListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>(ALL);
  const [vetFilter, setVetFilter] = useState<string>(ALL);
  const [typeFilter, setTypeFilter] = useState<string>(ALL);
  const [onlyMine, setOnlyMine] = useState(false);

  // ?id=<consulta> abre la ficha directo (lo usa "Nueva consulta" del perfil de la mascota)
  const paramId = Number(searchParams.get('id'));
  const [selectedId, setSelectedId] = useState<number | null>(Number.isInteger(paramId) && paramId > 0 ? paramId : null);
  const [selectOpen, setSelectOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const load = useCallback(() => {
    setIsLoading(true);
    setError('');
    fetcher<ConsultationListItem[]>({ clientType: 'InitiumSaaS-Private', path: 'consultations', method: 'GET' })
      .then((data) => setItems(data ?? []))
      .catch(() => setError('No se pudieron cargar las consultas'))
      .finally(() => setIsLoading(false));
  }, [fetcher]);

  useEffect(() => {
    const run = () => { load(); };
    run();
  }, [load]);

  const branches = useMemo(() => branchOptions(sessionBranches, items.map((c) => c.branchName)), [sessionBranches, items]);
  const vets = useMemo(() => distinct(items.map((c) => c.vetName)), [items]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((c) => {
      const matchSearch =
        !term ||
        c.petName.toLowerCase().includes(term) ||
        c.ownerName.toLowerCase().includes(term) ||
        c.reason.toLowerCase().includes(term);
      const matchBranch = branchFilter === ALL || c.branchName === branchFilter;
      const matchVet = vetFilter === ALL || c.vetName === vetFilter;
      const matchType = typeFilter === ALL || c.type === typeFilter;
      const matchMine = !onlyMine || c.mine;
      return matchSearch && matchBranch && matchVet && matchType && matchMine;
    });
  }, [items, search, branchFilter, vetFilter, typeFilter, onlyMine]);

  const handleSelectPatient = async (petId: number) => {
    setCreating(true);
    setCreateError('');
    try {
      const consultation = await fetcher<ConsultationDetail>({
        clientType: 'InitiumSaaS-Private',
        path: 'consultations',
        method: 'POST',
        body: { petId },
      });
      setSelectOpen(false);
      setSelectedId(consultation.id); // entra directo a la ficha de la consulta
    } catch (err) {
      setCreateError(apiErrorMessage(err, 'No se pudo abrir la consulta'));
      setSelectOpen(false);
    } finally {
      setCreating(false);
    }
  };

  // Drill-down: ver / completar la consulta en página completa
  if (selectedId !== null) {
    return (
      <ConsultationDetailPage
        consultationId={selectedId}
        onBack={() => {
          setSelectedId(null);
          if (searchParams.has('id')) {
            searchParams.delete('id');
            setSearchParams(searchParams, { replace: true });
          }
          load();
        }}
      />
    );
  }

  if (isLoading) return <Spinner size="md" isVisibleModule />;

  const inProgress = items.filter((c) => c.status === 'IN_PROGRESS').length;
  const today = todayIso();
  const todayCount = items.filter((c) => c.consultedAt.slice(0, 10) === today).length;

  return (
    <div className={s.page}>
      <PageHeader
        icon={<MedicalServicesOutlinedIcon />}
        title="Consultas médicas"
        subtitle="Registro y seguimiento de atenciones clínicas (en curso y últimos 90 días)."
        actions={
          access('medicalConsultation.new') && (
            <ButtonInitium loading={creating} startIcon={<AddIcon fontSize="small" />} onClick={() => setSelectOpen(true)}>
              Nueva consulta
            </ButtonInitium>
          )
        }
      />

      {error && <AlertInitium variant="error" message={error} />}
      {createError && <AlertInitium variant="error" message={createError} />}

      <div className={s.kpis}>
        <StatCard icon={<EventNoteOutlinedIcon />} label="Consultas registradas" value={items.length} tone="primary" />
        <StatCard icon={<PendingActionsOutlinedIcon />} label="En curso" value={inProgress} tone="warning" />
        <StatCard icon={<TodayOutlinedIcon />} label="Hoy" value={todayCount} tone="info" />
      </div>

      {/* Filtros */}
      <div className={s.toolbar}>
        <div className={s.segment} role="tablist" aria-label="Consultas a mostrar">
          <button type="button" role="tab" aria-selected={!onlyMine}
            className={`${s.segmentBtn} ${!onlyMine ? s.segmentBtnActive : ''}`} onClick={() => setOnlyMine(false)}>
            Todas
          </button>
          <button type="button" role="tab" aria-selected={onlyMine}
            className={`${s.segmentBtn} ${onlyMine ? s.segmentBtnActive : ''}`} onClick={() => setOnlyMine(true)}>
            Mis consultas <span className={s.chipCount}>{items.filter((c) => c.mine).length}</span>
          </button>
        </div>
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
          {branches.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select className={s.select} value={vetFilter} onChange={(e) => setVetFilter(e.target.value)}>
          <option value={ALL}>Todos los veterinarios</option>
          {vets.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select className={s.select} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value={ALL}>Todos los tipos</option>
          {TYPES.map((t) => <option key={t} value={t}>{CONSULTATION_TYPE_LABEL[t]}</option>)}
        </select>
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <EmptyState icon={<EventNoteOutlinedIcon />} title="No se encontraron consultas" description="Prueba con otros filtros o crea una nueva consulta." />
      ) : (
        <div className={s.list}>
          {filtered.map((c) => {
            const [y, m, d] = c.consultedAt.slice(0, 10).split('-');
            return (
              <button key={c.id} className={s.rowCard} onClick={() => setSelectedId(c.id)}>
                <span className={s.dateBox}>
                  <b>{d}</b>
                  <span>{MONTHS[Number(m) - 1]} {y?.slice(2)}</span>
                </span>
                <div className={s.rowMain}>
                  <span className={s.rowTitle}>
                    {speciesEmoji(c.species)} {c.petName}
                    <span className={s.chip}>{CONSULTATION_TYPE_LABEL[c.type]}</span>
                    <span className={`${s.statusPill} ${c.status === 'IN_PROGRESS' ? s.pillActive : s.pillDone}`}>
                      {CONSULTATION_STATUS_LABEL[c.status]}
                    </span>
                  </span>
                  <span className={s.rowSub}>{c.reason || 'Consulta sin motivo registrado'}</span>
                  <span className={s.rowMeta}>
                    <span><PersonOutlinedIcon />{c.ownerName}</span>
                    <span><MedicalServicesOutlinedIcon />{c.vetName ?? '—'}</span>
                    <span><PlaceOutlinedIcon />{c.branchName ?? '—'}</span>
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
        busy={creating}
        onClose={() => setSelectOpen(false)}
        onSelect={handleSelectPatient}
      />
    </div>
  );
}
