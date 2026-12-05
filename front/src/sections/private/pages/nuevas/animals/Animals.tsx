import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import s from './Animals.module.css';
import p from './AnimalProfile.module.css';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import Spinner from '../../../../transversal/ui/Spinner/Spinner';
import CenterModal from '../../../../transversal/modal/central/CenterModal';
import AlertInitium from '../../../../transversal/ui/Alert/Alert';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AddIcon from '@mui/icons-material/Add';
import CakeOutlinedIcon from '@mui/icons-material/CakeOutlined';
import MonitorWeightOutlinedIcon from '@mui/icons-material/MonitorWeightOutlined';
import MemoryIcon from '@mui/icons-material/Memory';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import VaccinesIcon from '@mui/icons-material/Vaccines';
import HealingOutlinedIcon from '@mui/icons-material/HealingOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import ContentCutIcon from '@mui/icons-material/ContentCut';
import LocalHospitalOutlinedIcon from '@mui/icons-material/LocalHospitalOutlined';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import DrawOutlinedIcon from '@mui/icons-material/DrawOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import MaleIcon from '@mui/icons-material/Male';
import FemaleIcon from '@mui/icons-material/Female';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import RestaurantOutlinedIcon from '@mui/icons-material/RestaurantOutlined';
import FingerprintOutlinedIcon from '@mui/icons-material/FingerprintOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat';
import { useCallApi } from '../../../../../hooks/useCallApi';
import { ageFrom, formatDate, isDue } from '../../../../../utils/date';
import { formatRutDv } from '../../../../../utils/rut';
import { DEWORMING_TYPE_LABEL, type PetDetail, type PetDeworming, type PetVaccine } from '../../../../../types/pet';
import {
  getAnimalProfile,
  type AnimalProfile,
  type Consultation,
  type Hospitalization,
  type VetDocument,
  type Prescription,
} from './animals.mock';
import PrescriptionModal from './components/PrescriptionModal';
import ConsultationDetail from './components/ConsultationDetail';
import HospitalizationDetail from './components/HospitalizationDetail';
import EditPetModal from './components/EditPetModal';
import VaccinesModal from './components/VaccinesModal';
import DewormingsModal from './components/DewormingsModal';

type Tab = 'timeline' | 'consultations' | 'hospitalizations' | 'documents';
// vaccines / dewormings / editPet → API real; el resto sigue siendo mock
type InfoModal = 'vaccines' | 'diseases' | 'allergies' | 'dewormings' | 'surgeries' | 'editPet' | null;
type Tone = 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'neutral';

const speciesEmoji = (species: string) => {
  const sp = species.trim().toLowerCase();
  return sp === 'perro' ? '🐶'
    : sp === 'gato' ? '🐱'
    : sp === 'ave' ? '🐦'
    : sp === 'conejo' ? '🐰'
    : '🐾';
};

const DOC_SOURCES = ['Todas', 'Consulta médica', 'Hospitalización', 'General'] as const;

const SEVERITY_TONE: Record<string, Tone> = { Leve: 'info', Moderada: 'warning', Severa: 'danger' };

/** Evento de la línea de tiempo clínica */
interface TimelineEvent {
  key: string;
  date: string; // YYYY-MM-DD (para ordenar)
  title: string;
  detail: string;
  kind: string;
  icon: ReactNode;
  tone: Tone;
  onClick?: () => void;
}

/** Último registro de cada grupo (ej. por nombre de vacuna) → su próxima dosis */
function nextDoses<T extends { appliedAt: string; nextDueAt: string | null }>(items: T[], groupBy: (i: T) => string) {
  const latest = new Map<string, T>();
  items.forEach((i) => {
    const k = groupBy(i).trim().toLowerCase();
    const prev = latest.get(k);
    if (!prev || i.appliedAt > prev.appliedAt) latest.set(k, i);
  });
  return [...latest.values()]
    .filter((i) => i.nextDueAt)
    .sort((a, b) => (a.nextDueAt! < b.nextDueAt! ? -1 : 1));
}

interface AnimalsProps {
  /** Id de la mascota a mostrar. Si no se pasa, usa 1 (mock). */
  animalId?: number;
  /** Si se entrega, muestra un botón para volver a la búsqueda. */
  onBack?: () => void;
}

export default function Animals({ animalId = 1, onBack }: AnimalsProps) {
  const { fetcher } = useCallApi();

  // ── Datos reales (API) ──
  const [pet, setPet] = useState<PetDetail | null>(null);
  const [petError, setPetError] = useState('');
  const [vaccines, setVaccines] = useState<PetVaccine[]>([]);
  const [dewormings, setDewormings] = useState<PetDeworming[]>([]);
  const [healthError, setHealthError] = useState('');

  // ── Datos mock (consultas, hospitalizaciones, documentos y resto de antecedentes) ──
  const [profile, setProfile] = useState<AnimalProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('timeline');

  const [infoModal, setInfoModal] = useState<InfoModal>(null);
  const [consultDetail, setConsultDetail] = useState<Consultation | null>(null);
  const [hospDetail, setHospDetail] = useState<Hospitalization | null>(null);

  // Receta (desde sección principal, consulta u hospitalización)
  const [prescriptionOpen, setPrescriptionOpen] = useState(false);
  const [prescriptionContext, setPrescriptionContext] = useState<string>('');

  const [docSource, setDocSource] = useState<(typeof DOC_SOURCES)[number]>('Todas');

  const loadPet = useCallback(() => {
    return fetcher<PetDetail>({
      clientType: 'InitiumSaaS-Private',
      path: `pets/${animalId}`,
      method: 'GET',
    })
      .then((data) => { setPet(data ?? null); setPetError(''); })
      .catch(() => setPetError('No se pudo cargar la ficha de la mascota'));
  }, [animalId, fetcher]);

  const loadVaccines = useCallback(() => {
    return fetcher<PetVaccine[]>({
      clientType: 'InitiumSaaS-Private',
      path: `pets/${animalId}/vaccines`,
      method: 'GET',
    })
      .then((data) => setVaccines(data ?? []))
      .catch(() => setHealthError('No se pudieron cargar las vacunas'));
  }, [animalId, fetcher]);

  const loadDewormings = useCallback(() => {
    return fetcher<PetDeworming[]>({
      clientType: 'InitiumSaaS-Private',
      path: `pets/${animalId}/dewormings`,
      method: 'GET',
    })
      .then((data) => setDewormings(data ?? []))
      .catch(() => setHealthError('No se pudieron cargar las desparasitaciones'));
  }, [animalId, fetcher]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      setHealthError('');
      const [mock] = await Promise.all([
        getAnimalProfile(animalId),
        loadPet(),
        loadVaccines(),
        loadDewormings(),
      ]);
      if (!cancelled) {
        setProfile(mock);
        setIsLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [animalId, loadPet, loadVaccines, loadDewormings]);

  const handlePetSaved = () => {
    setInfoModal(null);
    loadPet();
  };

  const filteredDocs = useMemo(() => {
    if (!profile) return [];
    if (docSource === 'Todas') return profile.documents;
    return profile.documents.filter((d) => d.source === docSource);
  }, [profile, docSource]);

  const openPrescription = (context: string) => {
    setPrescriptionContext(context);
    setPrescriptionOpen(true);
  };

  const handleSavePrescription = (rx: Prescription) => {
    // Mock: solo cerramos. Aquí iría el fetcher POST y refresh.
    console.log('Receta creada (mock):', prescriptionContext, rx);
    setPrescriptionOpen(false);
  };

  const handleDischarge = (hospId: number) => {
    // Mock: marca la hospitalización como Alta en el perfil. Aquí iría el fetcher.
    const dischargeDate = new Date().toISOString().slice(0, 16).replace('T', ' ');
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            hospitalizations: prev.hospitalizations.map((h) =>
              h.id === hospId ? { ...h, status: 'Alta', dischargeDate } : h,
            ),
          }
        : prev,
    );
    setHospDetail((d) => (d && d.id === hospId ? { ...d, status: 'Alta', dischargeDate } : d));
  };

  // ── Línea de tiempo: mezcla consultas, hospitalizaciones, cirugías (mock) y vacunas/desparasitaciones (API) ──
  const timeline = useMemo<TimelineEvent[]>(() => {
    if (!profile) return [];
    const events: TimelineEvent[] = [
      ...profile.consultations.map((c) => ({
        key: `c${c.id}`, date: c.date.slice(0, 10), kind: 'Consulta',
        title: c.reason, detail: `${c.vet} · ${c.branch}`,
        icon: <MedicalServicesOutlinedIcon fontSize="small" />, tone: 'primary' as Tone,
        onClick: () => setConsultDetail(c),
      })),
      ...profile.hospitalizations.map((h) => ({
        key: `h${h.id}`, date: h.admissionDate.slice(0, 10), kind: h.status === 'En curso' ? 'Hospitalizado' : 'Hospitalización',
        title: h.reason, detail: `${h.vet} · ${h.branch}${h.dischargeDate ? ` · alta ${formatDate(h.dischargeDate)}` : ''}`,
        icon: <LocalHospitalOutlinedIcon fontSize="small" />, tone: (h.status === 'En curso' ? 'warning' : 'danger') as Tone,
        onClick: () => setHospDetail(h),
      })),
      ...profile.surgeries.map((sg) => ({
        key: `s${sg.id}`, date: sg.date.slice(0, 10), kind: 'Cirugía',
        title: sg.name, detail: `${sg.surgeon} · ${sg.branch}`,
        icon: <ContentCutIcon fontSize="small" />, tone: 'neutral' as Tone,
        onClick: () => setInfoModal('surgeries'),
      })),
      ...vaccines.map((v) => ({
        key: `v${v.id}`, date: v.appliedAt.slice(0, 10), kind: 'Vacuna',
        title: v.name, detail: [v.vetName, v.branchName, v.lot && `Lote ${v.lot}`].filter(Boolean).join(' · ') || 'Vacuna aplicada',
        icon: <VaccinesIcon fontSize="small" />, tone: 'success' as Tone,
        onClick: () => setInfoModal('vaccines'),
      })),
      ...dewormings.map((d) => ({
        key: `d${d.id}`, date: d.appliedAt.slice(0, 10), kind: 'Desparasitación',
        title: d.product, detail: [DEWORMING_TYPE_LABEL[d.type], d.dose, d.vetName].filter(Boolean).join(' · '),
        icon: <BugReportOutlinedIcon fontSize="small" />, tone: 'info' as Tone,
        onClick: () => setInfoModal('dewormings'),
      })),
    ];
    return events.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [profile, vaccines, dewormings]);

  // ── Evolución de peso: signos vitales de consultas (mock) + desparasitaciones (API) ──
  const weightPoints = useMemo(() => {
    if (!profile) return [];
    const pts = [
      ...profile.consultations.map((c) => ({ date: c.date.slice(0, 10), kg: parseFloat(c.vitals.weight.replace(',', '.')) })),
      ...dewormings.filter((d) => d.weightKg != null).map((d) => ({ date: d.appliedAt.slice(0, 10), kg: Number(d.weightKg) })),
    ].filter((x) => !Number.isNaN(x.kg));
    return pts.sort((a, b) => (a.date < b.date ? -1 : 1));
  }, [profile, dewormings]);

  if (isLoading) return <Spinner size="md" isVisibleModule />;

  if (!pet || !profile) {
    return (
      <div className={p.page}>
        {onBack && (
          <button className={p.back} onClick={onBack}>
            <ArrowBackIcon fontSize="small" /> Volver a la búsqueda
          </button>
        )}
        <AlertInitium variant="error" message={petError || 'No se encontró la mascota'} />
      </div>
    );
  }

  const sexLabel = pet.sex === 'MALE' ? 'Macho' : pet.sex === 'FEMALE' ? 'Hembra' : 'Sexo no registrado';
  const ownerRut = pet.ownerRut && pet.ownerDv ? formatRutDv(pet.ownerRut, pet.ownerDv) : null;
  const phoneDigits = pet.ownerPhone?.replace(/\D/g, '') ?? '';
  const ownerInitials = pet.ownerName.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const activeHosp = profile.hospitalizations.find((h) => h.status === 'En curso');
  const activeDiseases = profile.diseases.filter((d) => d.status !== 'Resuelta');
  const nextVaccines = nextDoses(vaccines, (v) => v.name);
  const nextDewormings = nextDoses(dewormings, (d) => d.type);
  const deceased = !!pet.deceasedAt;

  const HISTORY: { key: Exclude<InfoModal, 'editPet' | null>; label: string; count: number; icon: ReactNode; tone: Tone }[] = [
    { key: 'vaccines', label: 'Vacunas', count: vaccines.length, icon: <VaccinesIcon fontSize="small" />, tone: 'success' },
    { key: 'dewormings', label: 'Desparasitaciones', count: dewormings.length, icon: <BugReportOutlinedIcon fontSize="small" />, tone: 'info' },
    { key: 'diseases', label: 'Enfermedades', count: profile.diseases.length, icon: <HealingOutlinedIcon fontSize="small" />, tone: 'primary' },
    { key: 'allergies', label: 'Alergias', count: profile.allergies.length, icon: <WarningAmberRoundedIcon fontSize="small" />, tone: 'warning' },
    { key: 'surgeries', label: 'Cirugías', count: profile.surgeries.length, icon: <ContentCutIcon fontSize="small" />, tone: 'neutral' },
  ];

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: 'timeline', label: 'Línea de tiempo' },
    { key: 'consultations', label: 'Consultas', count: profile.consultations.length },
    { key: 'hospitalizations', label: 'Hospitalizaciones', count: profile.hospitalizations.length },
    { key: 'documents', label: 'Documentos', count: profile.documents.length },
  ];

  return (
    <div className={p.page}>
      {/* ── Migas ── */}
      <nav className={p.crumbs}>
        {onBack && (
          <button className={p.back} onClick={onBack}>
            <ArrowBackIcon fontSize="small" /> Pacientes
          </button>
        )}
        {onBack && <span className={p.crumbSep}>/</span>}
        <span className={p.crumbCurrent}>{pet.name}</span>
      </nav>

      {healthError && <AlertInitium variant="error" message={healthError} onClose={() => setHealthError('')} />}

      {/* ── Hero (API real) ── */}
      <section className={`${p.hero} ${deceased ? p.heroDeceased : ''}`}>
        <div className={p.cover} aria-hidden="true">
          <span className={p.coverPaw}>🐾</span>
        </div>
        <div className={p.heroBody}>
          <div className={p.avatar}>
            {pet.photoUrl ? <img src={pet.photoUrl} alt={pet.name} /> : <span>{speciesEmoji(pet.species)}</span>}
            <i className={deceased ? p.dotGray : activeHosp ? p.dotWarn : p.dotOk} title={deceased ? 'Fallecido' : activeHosp ? 'Hospitalizado' : 'Activo'} />
          </div>

          <div className={p.identity}>
            <div className={p.nameRow}>
              <h1 className={p.name}>{pet.name}</h1>
              <span className={`${p.tag} ${p.tagPrimary}`}>{pet.species}</span>
              {pet.neutered && <span className={p.tag}>{pet.sex === 'FEMALE' ? 'Esterilizada' : 'Esterilizado'}</span>}
              {activeHosp && <span className={`${p.tag} ${p.tagWarning}`}>Hospitalizado</span>}
              {deceased && (
                <span className={`${p.tag} ${p.tagDanger}`} title={pet.deceasedReason ?? undefined}>
                  Fallecido · {formatDate(pet.deceasedAt)}
                </span>
              )}
            </div>
            <p className={p.subtitle}>
              {pet.breed ?? 'Raza no registrada'}
              <span className={p.sep}>•</span>
              {pet.sex === 'MALE' && <MaleIcon sx={{ fontSize: 16 }} />}
              {pet.sex === 'FEMALE' && <FemaleIcon sx={{ fontSize: 16 }} />}
              {sexLabel}
              <span className={p.sep}>•</span>
              Ficha #{pet.id}
            </p>
          </div>

          <div className={p.actions}>
            <ButtonInitium size="sm" variant="outlined" startIcon={<EditOutlinedIcon fontSize="small" />}
              onClick={() => setInfoModal('editPet')}>
              Editar ficha
            </ButtonInitium>
            <ButtonInitium size="sm" startIcon={<AddIcon fontSize="small" />}
              onClick={() => openPrescription(`Receta general · ${pet.name}`)}>
              Nueva receta
            </ButtonInitium>
          </div>
        </div>

        <div className={p.stats}>
          <Stat icon={<CakeOutlinedIcon />} label="Edad" value={ageFrom(pet.birthDate, pet.deceasedAt)}
            hint={pet.birthDate ? `Nació el ${formatDate(pet.birthDate)}` : undefined} />
          <Stat icon={<MonitorWeightOutlinedIcon />} label="Peso" value={pet.weightKg != null ? `${pet.weightKg} kg` : '—'} />
          <Stat icon={<MemoryIcon />} label="Microchip" value={pet.microchip ?? '—'} mono />
          <Stat icon={<BadgeOutlinedIcon />} label="Registro Nacional" value={pet.nationalRegistry ?? '—'} mono />
        </div>
      </section>

      {/* ── Avisos clínicos ── */}
      {(pet.alertNote || profile.allergies.length > 0 || activeHosp) && (
        <section className={p.alerts}>
          {activeHosp && (
            <button className={`${p.alert} ${p.alertWarning}`} onClick={() => setHospDetail(activeHosp)}>
              <LocalHospitalOutlinedIcon fontSize="small" />
              <span><b>Hospitalizado</b> desde {formatDate(activeHosp.admissionDate)} · {activeHosp.reason}</span>
              <ChevronRightIcon fontSize="small" className={p.alertGo} />
            </button>
          )}
          {pet.alertNote && (
            <div className={`${p.alert} ${p.alertDanger}`}>
              <WarningAmberRoundedIcon fontSize="small" />
              <span><b>Alerta:</b> {pet.alertNote}</span>
            </div>
          )}
          {profile.allergies.length > 0 && (
            <button className={`${p.alert} ${p.alertNeutral}`} onClick={() => setInfoModal('allergies')}>
              <span className={p.alertLabel}>Alergias</span>
              <span className={p.allergyRow}>
                {profile.allergies.map((a) => (
                  <span key={a.id} className={`${p.tag} ${p[`tag${cap(SEVERITY_TONE[a.severity] ?? 'neutral')}`]}`}>
                    {a.allergen} · {a.severity}
                  </span>
                ))}
              </span>
              <ChevronRightIcon fontSize="small" className={p.alertGo} />
            </button>
          )}
        </section>
      )}

      <div className={p.layout}>
        {/* ── Columna lateral ── */}
        <aside className={p.side}>
          {/* Tutor */}
          <div className={p.card}>
            <h2 className={p.cardTitle}>Tutor</h2>
            <div className={p.owner}>
              <span className={p.ownerAvatar}>{ownerInitials || '?'}</span>
              <div className={p.ownerInfo}>
                <b>{pet.ownerName}</b>
                {ownerRut && <span>{ownerRut}</span>}
              </div>
            </div>
            {pet.ownerPhone && (
              <div className={p.ownerActions}>
                <a className={p.ownerBtn} href={`tel:${pet.ownerPhone}`}>
                  <PhoneOutlinedIcon sx={{ fontSize: 18 }} /> {pet.ownerPhone}
                </a>
                <a className={`${p.ownerBtn} ${p.ownerWa}`} href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer" title="Abrir WhatsApp">
                  <WhatsAppIcon sx={{ fontSize: 18 }} />
                </a>
              </div>
            )}
          </div>

          {/* Prevención */}
          <div className={p.card}>
            <h2 className={p.cardTitle}><ShieldOutlinedIcon sx={{ fontSize: 18 }} /> Prevención</h2>
            <PreventionRow
              label="Vacunas"
              item={nextVaccines[0] ? { name: nextVaccines[0].name, date: nextVaccines[0].nextDueAt! } : null}
              empty={vaccines.length ? 'Sin próximas dosis' : 'Sin vacunas registradas'}
              deceased={deceased}
              onClick={() => setInfoModal('vaccines')}
            />
            <PreventionRow
              label="Desparasitación"
              item={nextDewormings[0] ? { name: `${nextDewormings[0].product} (${DEWORMING_TYPE_LABEL[nextDewormings[0].type].toLowerCase()})`, date: nextDewormings[0].nextDueAt! } : null}
              empty={dewormings.length ? 'Sin próximas dosis' : 'Sin desparasitaciones'}
              deceased={deceased}
              onClick={() => setInfoModal('dewormings')}
            />
          </div>

          {/* Antecedentes */}
          <div className={p.card}>
            <h2 className={p.cardTitle}>Antecedentes</h2>
            <div className={p.history}>
              {HISTORY.map((h) => (
                <button key={h.key} className={p.historyRow} onClick={() => setInfoModal(h.key)}>
                  <span className={`${p.historyIcon} ${p[`tone${cap(h.tone)}`]}`}>{h.icon}</span>
                  <span className={p.historyLabel}>{h.label}</span>
                  <span className={p.historyCount}>{h.count}</span>
                  <ChevronRightIcon sx={{ fontSize: 18 }} className={p.historyGo} />
                </button>
              ))}
            </div>
            {activeDiseases.length > 0 && (
              <div className={p.activeDiseases}>
                {activeDiseases.map((d) => <span key={d.id} className={p.tag}>{d.name} · {d.status}</span>)}
              </div>
            )}
          </div>

          {/* Ficha */}
          <div className={p.card}>
            <h2 className={p.cardTitle}>Ficha</h2>
            <dl className={p.facts}>
              <Fact icon={<PaletteOutlinedIcon sx={{ fontSize: 18 }} />} label="Color" value={pet.color} />
              <Fact icon={<RestaurantOutlinedIcon sx={{ fontSize: 18 }} />} label="Dieta" value={pet.diet} />
              <Fact icon={<FingerprintOutlinedIcon sx={{ fontSize: 18 }} />} label="Señas particulares" value={pet.distinctiveMarks} />
            </dl>
          </div>
        </aside>

        {/* ── Columna principal ── */}
        <main className={p.main}>
          {weightPoints.length >= 2 && <WeightCard points={weightPoints} />}

          <div className={p.card}>
            <div className={p.segment} role="tablist">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={activeTab === t.key}
                  className={`${p.segBtn} ${activeTab === t.key ? p.segOn : ''}`}
                  onClick={() => setActiveTab(t.key)}
                >
                  {t.key === 'timeline' && <TimelineOutlinedIcon sx={{ fontSize: 16 }} />}
                  {t.label}
                  {t.count !== undefined && <span className={p.segCount}>{t.count}</span>}
                </button>
              ))}
            </div>

            <div className={p.tabBody} key={activeTab}>
              {activeTab === 'timeline' && (
                timeline.length === 0 ? <div className={p.empty}>Aún no hay eventos clínicos.</div> : (
                  <ol className={p.timeline}>
                    {timeline.map((e, i) => {
                      const year = e.date.slice(0, 4);
                      const showYear = i === 0 || timeline[i - 1].date.slice(0, 4) !== year;
                      return (
                        <li key={e.key}>
                          {showYear && <div className={p.year}>{year}</div>}
                          <button className={p.event} onClick={e.onClick}>
                            <span className={`${p.eventIcon} ${p[`tone${cap(e.tone)}`]}`}>{e.icon}</span>
                            <span className={p.eventBody}>
                              <span className={p.eventTop}>
                                <span className={p.eventKind}>{e.kind}</span>
                                <span className={p.eventDate}>{formatDate(e.date)}</span>
                              </span>
                              <span className={p.eventTitle}>{e.title}</span>
                              <span className={p.eventDetail}>{e.detail}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )
              )}

              {activeTab === 'consultations' && (
                profile.consultations.length === 0 ? <div className={p.empty}>Sin consultas médicas registradas.</div> : (
                  <div className={p.rows}>
                    {profile.consultations.map((c) => (
                      <button key={c.id} className={p.row} onClick={() => setConsultDetail(c)}>
                        <DateBox date={c.date} />
                        <span className={p.rowMain}>
                          <span className={p.rowTitle}>{c.reason}</span>
                          <span className={p.rowMeta}>{c.vet} · {c.branch}</span>
                          <span className={p.rowChips}>
                            <span className={p.miniChip}>{c.vitals.weight}</span>
                            <span className={p.miniChip}>{c.vitals.temperature}</span>
                            {c.prescriptions.length > 0 && <span className={p.miniChip}>{c.prescriptions.length} receta{c.prescriptions.length > 1 ? 's' : ''}</span>}
                          </span>
                        </span>
                        <ChevronRightIcon className={p.rowGo} />
                      </button>
                    ))}
                  </div>
                )
              )}

              {activeTab === 'hospitalizations' && (
                profile.hospitalizations.length === 0 ? <div className={p.empty}>Sin hospitalizaciones registradas.</div> : (
                  <div className={p.rows}>
                    {profile.hospitalizations.map((h) => (
                      <button key={h.id} className={p.row} onClick={() => setHospDetail(h)}>
                        <DateBox date={h.admissionDate} />
                        <span className={p.rowMain}>
                          <span className={p.rowTitle}>
                            {h.reason}
                            <span className={`${p.tag} ${h.status === 'En curso' ? p.tagWarning : p.tagSuccess}`}>{h.status}</span>
                          </span>
                          <span className={p.rowMeta}>
                            {h.vet} · {h.branch} · {h.dischargeDate ? `alta ${formatDate(h.dischargeDate)}` : 'en curso'}
                          </span>
                        </span>
                        <ChevronRightIcon className={p.rowGo} />
                      </button>
                    ))}
                  </div>
                )
              )}

              {activeTab === 'documents' && (
                <>
                  <div className={p.chipsFilter}>
                    {DOC_SOURCES.map((src) => (
                      <button key={src} className={`${p.filterChip} ${docSource === src ? p.filterOn : ''}`} onClick={() => setDocSource(src)}>
                        {src}
                      </button>
                    ))}
                  </div>
                  {filteredDocs.length === 0 ? (
                    <div className={p.empty}>No hay documentos para este origen.</div>
                  ) : (
                    <div className={p.docGrid}>
                      {filteredDocs.map((d) => <DocumentCard key={d.id} doc={d} />)}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <p className={p.mockNote}>
            <span className={s.mockBadge}>Mock</span>
            Enfermedades, alergias, cirugías, consultas, hospitalizaciones y documentos aún usan datos de ejemplo.
          </p>
        </main>
      </div>

      {/* ── Ficha, vacunas y desparasitación (API real) ── */}
      <EditPetModal
        open={infoModal === 'editPet'}
        pet={pet}
        onClose={() => setInfoModal(null)}
        onSaved={handlePetSaved}
      />
      <VaccinesModal
        open={infoModal === 'vaccines'}
        petId={pet.id}
        petName={pet.name}
        vaccines={vaccines}
        deceasedAt={pet.deceasedAt}
        onClose={() => setInfoModal(null)}
        onChanged={loadVaccines}
      />
      <DewormingsModal
        open={infoModal === 'dewormings'}
        petId={pet.id}
        petName={pet.name}
        currentWeightKg={pet.weightKg}
        dewormings={dewormings}
        deceasedAt={pet.deceasedAt}
        onClose={() => setInfoModal(null)}
        onChanged={loadDewormings}
      />

      {/* ── Modales de antecedentes (mock) ── */}
      <CenterModal open={infoModal === 'diseases'} onClose={() => setInfoModal(null)} title="Enfermedades" width="640px">
        <table className={s.table}>
          <thead><tr><th>Enfermedad</th><th>Diagnóstico</th><th>Estado</th><th>Notas</th></tr></thead>
          <tbody>
            {profile.diseases.map((d) => (
              <tr key={d.id}><td>{d.name}</td><td>{d.diagnosedAt}</td><td><span className={s.chip}>{d.status}</span></td><td>{d.notes}</td></tr>
            ))}
          </tbody>
        </table>
      </CenterModal>

      <CenterModal open={infoModal === 'allergies'} onClose={() => setInfoModal(null)} title="Alergias" width="560px">
        <table className={s.table}>
          <thead><tr><th>Alérgeno</th><th>Reacción</th><th>Severidad</th></tr></thead>
          <tbody>
            {profile.allergies.map((a) => (
              <tr key={a.id}><td>{a.allergen}</td><td>{a.reaction}</td><td><span className={s.chip}>{a.severity}</span></td></tr>
            ))}
          </tbody>
        </table>
      </CenterModal>

      <CenterModal open={infoModal === 'surgeries'} onClose={() => setInfoModal(null)} title="Cirugías" width="640px">
        <table className={s.table}>
          <thead><tr><th>Procedimiento</th><th>Fecha</th><th>Cirujano</th><th>Sucursal</th><th>Notas</th></tr></thead>
          <tbody>
            {profile.surgeries.map((sg) => (
              <tr key={sg.id}><td>{sg.name}</td><td>{sg.date}</td><td>{sg.surgeon}</td><td>{sg.branch}</td><td>{sg.notes}</td></tr>
            ))}
          </tbody>
        </table>
      </CenterModal>

      {/* ── Detalle de consulta ── */}
      <CenterModal
        open={!!consultDetail}
        onClose={() => setConsultDetail(null)}
        title="Detalle de consulta médica"
        width="760px"
      >
        {consultDetail && (
          <ConsultationDetail
            consultation={consultDetail}
            onCreatePrescription={() => openPrescription(`Receta · consulta ${consultDetail.date}`)}
          />
        )}
      </CenterModal>

      {/* ── Detalle de hospitalización ── */}
      <CenterModal
        open={!!hospDetail}
        onClose={() => setHospDetail(null)}
        title="Detalle de hospitalización"
        width="820px"
      >
        {hospDetail && (
          <HospitalizationDetail
            hospitalization={hospDetail}
            onCreatePrescription={() => openPrescription(`Receta · hospitalización ${hospDetail.admissionDate}`)}
            onDischarge={() => handleDischarge(hospDetail.id)}
          />
        )}
      </CenterModal>

      {/* ── Modal de receta ── */}
      <PrescriptionModal
        open={prescriptionOpen}
        context={prescriptionContext}
        vet={profile.consultations[0]?.vet ?? 'Veterinario'}
        onClose={() => setPrescriptionOpen(false)}
        onSave={handleSavePrescription}
      />
    </div>
  );
}

// ─── Subcomponentes ───────────────────────────────────────────────────

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

function Stat({ icon, label, value, hint, mono }: { icon: ReactNode; label: string; value: string; hint?: string; mono?: boolean }) {
  return (
    <div className={p.stat} title={hint}>
      <span className={p.statIcon}>{icon}</span>
      <span className={p.statText}>
        <span className={p.statLabel}>{label}</span>
        <span className={`${p.statValue} ${mono ? p.mono : ''}`}>{value}</span>
      </span>
    </div>
  );
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string | null }) {
  return (
    <div className={p.fact}>
      <dt>{icon}{label}</dt>
      <dd className={value ? '' : p.factEmpty}>{value || 'Sin registrar'}</dd>
    </div>
  );
}

function DateBox({ date }: { date: string }) {
  const [y, m, d] = date.slice(0, 10).split('-');
  return (
    <span className={p.dateBox}>
      <b>{d}</b>
      <span>{MONTHS[Number(m) - 1]} {y.slice(2)}</span>
    </span>
  );
}

function PreventionRow({ label, item, empty, deceased, onClick }: {
  label: string;
  item: { name: string; date: string } | null;
  empty: string;
  deceased: boolean;
  onClick: () => void;
}) {
  const due = !!item && isDue(item.date);
  const tone = deceased || !item ? p.prevNeutral : due ? p.prevDue : p.prevOk;
  return (
    <button className={`${p.prev} ${tone}`} onClick={onClick}>
      <span className={p.prevIcon}>
        {!item || deceased ? <ScheduleOutlinedIcon sx={{ fontSize: 18 }} /> : due ? <WarningAmberRoundedIcon sx={{ fontSize: 18 }} /> : <CheckCircleIcon sx={{ fontSize: 18 }} />}
      </span>
      <span className={p.prevBody}>
        <span className={p.prevLabel}>{label}</span>
        {item ? (
          <>
            <span className={p.prevName}>{item.name}</span>
            <span className={p.prevDate}>{due ? 'Vencida el' : 'Próxima'} {formatDate(item.date)}</span>
          </>
        ) : (
          <span className={p.prevDate}>{empty}</span>
        )}
      </span>
    </button>
  );
}

function WeightCard({ points }: { points: { date: string; kg: number }[] }) {
  const W = 560;
  const H = 120;
  const PAD = 12;
  const kgs = points.map((x) => x.kg);
  const min = Math.min(...kgs);
  const max = Math.max(...kgs);
  const span = max - min || 1;
  const xy = points.map((pt, i) => ({
    x: PAD + (i * (W - PAD * 2)) / Math.max(points.length - 1, 1),
    y: PAD + (1 - (pt.kg - min) / span) * (H - PAD * 2),
    ...pt,
  }));
  const line = xy.map((pt, i) => `${i ? 'L' : 'M'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  const area = `${line} L${xy[xy.length - 1].x.toFixed(1)} ${H} L${xy[0].x.toFixed(1)} ${H} Z`;
  const last = points[points.length - 1];
  const delta = +(last.kg - points[0].kg).toFixed(1);
  const TrendIcon = delta > 0 ? TrendingUpIcon : delta < 0 ? TrendingDownIcon : TrendingFlatIcon;

  return (
    <div className={p.card}>
      <div className={p.weightHead}>
        <div>
          <h2 className={p.cardTitle}><MonitorWeightOutlinedIcon sx={{ fontSize: 18 }} /> Evolución de peso</h2>
          <div className={p.weightValue}>
            <b>{last.kg} kg</b>
            <span className={p.weightDelta}>
              <TrendIcon sx={{ fontSize: 16 }} /> {delta > 0 ? '+' : ''}{delta} kg desde {formatDate(points[0].date)}
            </span>
          </div>
        </div>
        <span className={p.weightRange}>mín {min} · máx {max} kg</span>
      </div>
      <svg className={p.weightChart} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Gráfico de evolución de peso">
        <defs>
          <linearGradient id="petWeightArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--color-primary)', stopOpacity: 0.22 }} />
            <stop offset="100%" style={{ stopColor: 'var(--color-primary)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#petWeightArea)" />
        <path d={line} className={p.weightLine} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className={p.weightDots}>
        {xy.map((pt) => (
          <span key={pt.date + pt.kg} style={{ left: `${(pt.x / W) * 100}%`, top: `${(pt.y / H) * 100}%` }} title={`${formatDate(pt.date)} · ${pt.kg} kg`} />
        ))}
      </div>
    </div>
  );
}

function DocumentCard({ doc }: { doc: VetDocument }) {
  const icon =
    doc.type === 'Imagen' ? <ImageOutlinedIcon />
      : doc.type === 'Receta' ? <ReceiptLongOutlinedIcon />
      : doc.type === 'Consentimiento' ? <DrawOutlinedIcon />
      : doc.type === 'Informe' ? <AssignmentOutlinedIcon />
      : <DescriptionOutlinedIcon />;
  return (
    <div className={p.doc}>
      <span className={`${p.docIcon} ${p[`doc${doc.type}`] ?? ''}`}>{icon}</span>
      <span className={p.docInfo}>
        <span className={p.docName} title={doc.name}>{doc.name}</span>
        <span className={p.docMeta}>{doc.type} · {formatDate(doc.date)} · {doc.sizeKb} KB</span>
      </span>
      <a className={p.docDownload} href="#" onClick={(e) => e.preventDefault()} title="Descargar" aria-label={`Descargar ${doc.name}`}>
        <DownloadOutlinedIcon fontSize="small" />
      </a>
    </div>
  );
}
