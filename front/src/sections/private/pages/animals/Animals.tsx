import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import s from './Animals.module.css';
import p from './AnimalProfile.module.css';
import h from './components/PetHealth.module.css';
import c from './components/Clinical.module.css';
import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import Spinner from '../../../transversal/ui/Spinner/Spinner';
import CenterModal from '../../../transversal/modal/central/CenterModal';
import AlertInitium from '../../../transversal/ui/Alert/Alert';
import Toast, { type ToastData } from '../../../transversal/ui/Toast/Toast';
import Pagination, { paginate } from '../../../transversal/ui/Pagination/Pagination';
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
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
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
import { useNavigate } from 'react-router-dom';
import { useCallApi } from '../../../../hooks/useCallApi';
import { useSession } from '../../../../hooks/useSession';
import { slugify } from '../../../../utils/slugify';
import { apiErrorMessage } from '../../../../utils/apiError';
import { ageFrom, formatDate, formatDateTime, isDue, todayIso } from '../../../../utils/date';
import { formatRutDv } from '../../../../utils/rut';
import { DEWORMING_TYPE_LABEL, type PetDetail, type PetDeworming, type PetVaccine } from '../../../../types/pet';
import {
  ALLERGY_SEVERITY_LABEL,
  DISEASE_STATUS_LABEL,
  DOCUMENT_TYPE_LABEL,
  type AllergySeverity,
  type DiseaseStatus,
  type DocumentType,
  type PetAllergy,
  type PetConsultation,
  type PetDisease,
  type PetDocument,
  type PetHospitalization,
  type PetPrescription,
  type PetSurgery,
  type PrescriptionOrigin,
} from '../../../../types/petClinical';
import PrescriptionModal from './components/PrescriptionModal';
import ConsultationDetail from './components/ConsultationDetail';
import HospitalizationDetail from './components/HospitalizationDetail';
import EditPetModal from './components/EditPetModal';
import VaccinesModal from './components/VaccinesModal';
import DewormingsModal from './components/DewormingsModal';
import HistoryRecordsModal from './components/HistoryRecordsModal';
import ConsultationFormModal from './components/ConsultationFormModal';
import HospitalizationFormModal from './components/HospitalizationFormModal';
import DocumentUploadModal, { formatSize, type DocumentLink } from './components/DocumentUploadModal';
import { usePetDownloads } from './components/usePetDownloads';

type Tab = 'timeline' | 'consultations' | 'hospitalizations' | 'documents';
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

/** Eventos de la línea de tiempo que se muestran al inicio y que agrega cada "Ver más" */
const TIMELINE_STEP = 5;

/** Documentos por página en la pestaña Documentos */
const DOCS_PAGE_SIZE = 12;

const DOC_SOURCES = ['Todas', 'Consulta médica', 'Hospitalización', 'General'] as const;
type DocSource = (typeof DOC_SOURCES)[number];

const docSource = (d: Pick<PetDocument, 'consultationId' | 'hospitalizationId'>): DocSource =>
  d.consultationId ? 'Consulta médica' : d.hospitalizationId ? 'Hospitalización' : 'General';

/** Ítem de la pestaña Documentos: archivo subido o receta emitida (su PDF se genera al descargar) */
interface DocItem {
  key: string;
  name: string;
  type: DocumentType;
  date: string;                  // YYYY-MM-DDTHH:mm
  source: DocSource;
  detail: string | null;         // tamaño del archivo · 'PDF' en recetas
  author: string | null;
  document?: PetDocument;
  prescription?: PetPrescription;
}

const SEVERITY_TONE: Record<AllergySeverity, Tone> = { MILD: 'info', MODERATE: 'warning', SEVERE: 'danger' };

/** Opciones de selects para los antecedentes */
const DISEASE_STATUS_OPTIONS = (Object.keys(DISEASE_STATUS_LABEL) as DiseaseStatus[])
  .map((k) => ({ value: k, label: DISEASE_STATUS_LABEL[k] }));
const SEVERITY_OPTIONS = (Object.keys(ALLERGY_SEVERITY_LABEL) as AllergySeverity[])
  .map((k) => ({ value: k, label: ALLERGY_SEVERITY_LABEL[k] }));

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

const joinMeta = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

interface AnimalsProps {
  /** Id de la mascota a mostrar. Sin id (ej. montado desde el router) se pide elegir una. */
  animalId?: number | null;
  /** Si se entrega, muestra un botón para volver a la búsqueda. */
  onBack?: () => void;
}

export default function Animals({ animalId, onBack }: AnimalsProps) {
  if (!animalId) {
    return (
      <div className={p.page}>
        <AlertInitium inline variant="info" message="Busca un paciente para ver su ficha clínica." />
      </div>
    );
  }
  return <AnimalProfileView animalId={animalId} onBack={onBack} />;
}

function AnimalProfileView({ animalId, onBack }: { animalId: number; onBack?: () => void }) {
  const { fetcher } = useCallApi();
  const { modules, companySelect, access } = useSession();
  const navigate = useNavigate();
  // "Nueva consulta" abre la página de Consultas médicas (solo si el usuario la tiene y puede crear)
  const consultationsUrl = modules?.find((m) => m.module === 'medicalConsultation')?.url ?? null;
  const canStartConsultation = !!consultationsUrl && access('medicalConsultation.new');
  const [startingConsult, setStartingConsult] = useState(false);

  // ── Datos (API) ──
  const [pet, setPet] = useState<PetDetail | null>(null);
  const [petError, setPetError] = useState('');
  const [vaccines, setVaccines] = useState<PetVaccine[]>([]);
  const [dewormings, setDewormings] = useState<PetDeworming[]>([]);
  const [diseases, setDiseases] = useState<PetDisease[]>([]);
  const [allergies, setAllergies] = useState<PetAllergy[]>([]);
  const [surgeries, setSurgeries] = useState<PetSurgery[]>([]);
  const [consultations, setConsultations] = useState<PetConsultation[]>([]);
  const [hospitalizations, setHospitalizations] = useState<PetHospitalization[]>([]);
  const [prescriptions, setPrescriptions] = useState<PetPrescription[]>([]);
  const [documents, setDocuments] = useState<PetDocument[]>([]);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // ── UI ──
  const [activeTab, setActiveTab] = useState<Tab>('timeline');
  const [infoModal, setInfoModal] = useState<InfoModal>(null);
  const [consultDetailId, setConsultDetailId] = useState<number | null>(null);
  const [hospDetailId, setHospDetailId] = useState<number | null>(null);
  const [consultForm, setConsultForm] = useState<{ open: boolean; editing: PetConsultation | null }>({ open: false, editing: null });
  const [hospForm, setHospForm] = useState<{ open: boolean; editing: PetHospitalization | null }>({ open: false, editing: null });
  const [rxOrigin, setRxOrigin] = useState<PrescriptionOrigin | null>(null);
  const [docUpload, setDocUpload] = useState<{ open: boolean; link: DocumentLink }>({ open: false, link: '' });
  const [docToDelete, setDocToDelete] = useState<PetDocument | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);
  const [docSourceFilter, setDocSourceFilter] = useState<DocSource>('Todas');
  const [docTypeFilter, setDocTypeFilter] = useState<DocumentType | ''>('');
  const [docPage, setDocPage] = useState(1);
  const [timelineLimit, setTimelineLimit] = useState(TIMELINE_STEP);
  // Aviso flotante con el resultado de subir / eliminar documentos
  const [toast, setToast] = useState<ToastData | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const downloads = usePetDownloads(animalId, pet?.name ?? 'mascota');

  /** GET genérico de una sección de la ficha */
  const loadList = useCallback(<T,>(resource: string, setter: (items: T[]) => void, label: string) =>
    fetcher<T[]>({ clientType: 'InitiumSaaS-Private', path: `pets/${animalId}/${resource}`, method: 'GET' })
      .then((data) => setter(data ?? []))
      .catch(() => setLoadError(`No se pudieron cargar ${label}`)),
  [animalId, fetcher]);

  const loadPet = useCallback(() =>
    fetcher<PetDetail>({ clientType: 'InitiumSaaS-Private', path: `pets/${animalId}`, method: 'GET' })
      .then((data) => { setPet(data ?? null); setPetError(''); })
      .catch(() => setPetError('No se pudo cargar la ficha de la mascota')),
  [animalId, fetcher]);

  const loadVaccines = useCallback(() => loadList<PetVaccine>('vaccines', setVaccines, 'las vacunas'), [loadList]);
  const loadDewormings = useCallback(() => loadList<PetDeworming>('dewormings', setDewormings, 'las desparasitaciones'), [loadList]);
  const loadDiseases = useCallback(() => loadList<PetDisease>('diseases', setDiseases, 'las enfermedades'), [loadList]);
  const loadAllergies = useCallback(() => loadList<PetAllergy>('allergies', setAllergies, 'las alergias'), [loadList]);
  const loadSurgeries = useCallback(() => loadList<PetSurgery>('surgeries', setSurgeries, 'las cirugías'), [loadList]);
  const loadConsultations = useCallback(() => loadList<PetConsultation>('consultations', setConsultations, 'las consultas'), [loadList]);
  const loadHospitalizations = useCallback(() => loadList<PetHospitalization>('hospitalizations', setHospitalizations, 'las hospitalizaciones'), [loadList]);
  const loadPrescriptions = useCallback(() => loadList<PetPrescription>('prescriptions', setPrescriptions, 'las recetas'), [loadList]);
  const loadDocuments = useCallback(() => loadList<PetDocument>('documents', setDocuments, 'los documentos'), [loadList]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      setLoadError('');
      await Promise.all([
        loadPet(), loadVaccines(), loadDewormings(), loadDiseases(), loadAllergies(), loadSurgeries(),
        loadConsultations(), loadHospitalizations(), loadPrescriptions(), loadDocuments(),
      ]);
      if (!cancelled) setIsLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [loadPet, loadVaccines, loadDewormings, loadDiseases, loadAllergies, loadSurgeries,
    loadConsultations, loadHospitalizations, loadPrescriptions, loadDocuments]);

  // Los detalles se derivan de las listas para mostrar siempre la versión más reciente
  const consultDetail = consultations.find((x) => x.id === consultDetailId) ?? null;
  const hospDetail = hospitalizations.find((x) => x.id === hospDetailId) ?? null;
  const activeHosp = hospitalizations.find((x) => !x.dischargedAt) ?? null;

  const handlePetSaved = () => {
    setInfoModal(null);
    loadPet();
  };

  const handleConsultationSaved = (saved: PetConsultation) => {
    setConsultForm({ open: false, editing: null });
    setConsultations((prev) => {
      const exists = prev.some((x) => x.id === saved.id);
      const next = exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
      return next.sort((a, b) => (a.consultedAt < b.consultedAt ? 1 : -1));
    });
    setConsultDetailId(saved.id);
    // El peso de la consulta actualiza la ficha
    if (saved.weightKg != null) loadPet();
  };

  /** Abre una consulta para la mascota y la muestra en la página de Consultas médicas (?id=) */
  const startConsultation = async () => {
    if (!consultationsUrl || !companySelect) return;
    setStartingConsult(true);
    try {
      const consultation = await fetcher<{ id: number }>({
        clientType: 'InitiumSaaS-Private',
        path: 'consultations',
        method: 'POST',
        body: { petId: animalId },
      });
      navigate(`/site/${slugify(companySelect.name)}/${consultationsUrl.replace(/^\//, '')}?id=${consultation.id}`);
    } catch (err) {
      setToast({ variant: 'error', message: apiErrorMessage(err, 'No se pudo abrir la consulta') });
      setStartingConsult(false);
    }
  };

  const handleHospitalizationSaved = (saved: PetHospitalization) => {
    setHospForm({ open: false, editing: null });
    setHospitalizations((prev) => {
      const exists = prev.some((x) => x.id === saved.id);
      return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
    });
    setHospDetailId(saved.id);
  };

  const handleHospitalizationChanged = (updated: PetHospitalization) =>
    setHospitalizations((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));

  const handlePrescriptionSaved = (rx: PetPrescription) => {
    setPrescriptions((prev) => [rx, ...prev]);
    if (rx.consultationId) loadConsultations();
    if (rx.hospitalizationId) loadHospitalizations();
  };

  const handleDocumentSaved = (doc: PetDocument) => {
    setDocUpload({ open: false, link: '' });
    setDocuments((prev) => [doc, ...prev]);
    setToast({ variant: 'success', message: `Documento "${doc.name}" subido correctamente` });
  };

  const handleDocumentUploadError = (message: string) =>
    setToast({ variant: 'error', message });

  const handleDeleteDocument = async () => {
    if (!docToDelete) return;
    setDeletingDoc(true);
    try {
      await fetcher<{ message: string }>({
        clientType: 'InitiumSaaS-Private',
        path: `pets/${animalId}/documents/${docToDelete.id}`,
        method: 'DELETE',
      });
      setDocuments((prev) => prev.filter((d) => d.id !== docToDelete.id));
      setToast({ variant: 'success', message: `Documento "${docToDelete.name}" eliminado` });
      setDocToDelete(null);
    } catch (err) {
      setToast({ variant: 'error', message: apiErrorMessage(err, 'No se pudo eliminar el documento') });
      setDocToDelete(null);
    } finally {
      setDeletingDoc(false);
    }
  };

  /** Documentos subidos + recetas emitidas, del más reciente al más antiguo */
  const docItems = useMemo<DocItem[]>(() => [
    ...documents.map((d): DocItem => ({
      key: `doc${d.id}`, name: d.name, type: d.type, date: d.createdAt, source: docSource(d),
      detail: formatSize(d.sizeBytes), author: d.uploadedByName, document: d,
    })),
    ...prescriptions.map((rx): DocItem => ({
      key: `rx${rx.id}`, name: `Receta · ${rx.items.map((i) => i.drug).join(', ') || 'sin medicamentos'}`,
      type: 'PRESCRIPTION', date: rx.issuedAt, source: docSource(rx),
      detail: 'PDF', author: rx.vetName, prescription: rx,
    })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1)), [documents, prescriptions]);

  const filteredDocs = useMemo(
    () => docItems.filter((d) =>
      (docSourceFilter === 'Todas' || d.source === docSourceFilter) && (!docTypeFilter || d.type === docTypeFilter)),
    [docItems, docSourceFilter, docTypeFilter],
  );
  // Si se elimina el último documento de la última página, se retrocede a la anterior
  const docPageSafe = Math.min(docPage, Math.max(1, Math.ceil(filteredDocs.length / DOCS_PAGE_SIZE)));
  const pagedDocs = paginate(filteredDocs, docPageSafe, DOCS_PAGE_SIZE);

  // ── Línea de tiempo ──
  const timeline = useMemo<TimelineEvent[]>(() => {
    const events: TimelineEvent[] = [
      ...consultations.map((x) => ({
        key: `c${x.id}`, date: x.consultedAt.slice(0, 10), kind: 'Consulta',
        title: x.reason || 'Consulta en curso', detail: joinMeta(x.vetName, x.branchName) || 'Consulta médica',
        icon: <MedicalServicesOutlinedIcon fontSize="small" />, tone: 'primary' as Tone,
        onClick: () => setConsultDetailId(x.id),
      })),
      ...hospitalizations.map((x) => ({
        key: `h${x.id}`, date: x.admittedAt.slice(0, 10), kind: x.dischargedAt ? 'Hospitalización' : 'Hospitalizado',
        title: x.reason, detail: joinMeta(x.vetName, x.branchName, x.dischargedAt && `alta ${formatDate(x.dischargedAt)}`) || 'Hospitalización',
        icon: <LocalHospitalOutlinedIcon fontSize="small" />, tone: (x.dischargedAt ? 'danger' : 'warning') as Tone,
        onClick: () => setHospDetailId(x.id),
      })),
      ...surgeries.map((x) => ({
        key: `s${x.id}`, date: x.performedAt, kind: 'Cirugía',
        title: x.name, detail: joinMeta(x.surgeon ?? x.vetName, x.branchName) || 'Procedimiento quirúrgico',
        icon: <ContentCutIcon fontSize="small" />, tone: 'neutral' as Tone,
        onClick: () => setInfoModal('surgeries'),
      })),
      ...diseases.map((x) => ({
        key: `e${x.id}`, date: x.diagnosedAt, kind: 'Diagnóstico',
        title: x.name, detail: joinMeta(DISEASE_STATUS_LABEL[x.status], x.vetName),
        icon: <HealingOutlinedIcon fontSize="small" />, tone: 'primary' as Tone,
        onClick: () => setInfoModal('diseases'),
      })),
      // Solo las recetas generales: las de consulta u hospitalización ya aparecen en su evento
      ...prescriptions.filter((x) => !x.consultationId && !x.hospitalizationId).map((x) => ({
        key: `r${x.id}`, date: x.issuedAt.slice(0, 10), kind: 'Receta',
        title: x.items.map((i) => i.drug).join(', '), detail: joinMeta(x.vetName, x.branchName) || 'Receta general',
        icon: <ReceiptLongOutlinedIcon fontSize="small" />, tone: 'success' as Tone,
        onClick: () => { setActiveTab('documents'); setDocSourceFilter('General'); setDocTypeFilter('PRESCRIPTION'); setDocPage(1); },
      })),
      ...vaccines.map((v) => ({
        key: `v${v.id}`, date: v.appliedAt.slice(0, 10), kind: 'Vacuna',
        title: v.name, detail: joinMeta(v.vetName, v.branchName, v.lot && `Lote ${v.lot}`) || 'Vacuna aplicada',
        icon: <VaccinesIcon fontSize="small" />, tone: 'success' as Tone,
        onClick: () => setInfoModal('vaccines'),
      })),
      ...dewormings.map((d) => ({
        key: `d${d.id}`, date: d.appliedAt.slice(0, 10), kind: 'Desparasitación',
        title: d.product, detail: joinMeta(DEWORMING_TYPE_LABEL[d.type], d.dose, d.vetName),
        icon: <BugReportOutlinedIcon fontSize="small" />, tone: 'info' as Tone,
        onClick: () => setInfoModal('dewormings'),
      })),
    ];
    return events.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [consultations, hospitalizations, surgeries, diseases, prescriptions, vaccines, dewormings]);

  // ── Evolución de peso: consultas + desparasitaciones ──
  const weightPoints = useMemo(() => {
    const pts = [
      ...consultations.filter((x) => x.weightKg != null).map((x) => ({ date: x.consultedAt.slice(0, 10), kg: Number(x.weightKg) })),
      ...dewormings.filter((d) => d.weightKg != null).map((d) => ({ date: d.appliedAt.slice(0, 10), kg: Number(d.weightKg) })),
    ].filter((x) => !Number.isNaN(x.kg));
    return pts.sort((a, b) => (a.date < b.date ? -1 : 1));
  }, [consultations, dewormings]);

  if (isLoading) return <Spinner size="md" isVisibleModule />;

  if (!pet) {
    return (
      <div className={p.page}>
        {onBack && (
          <button className={p.back} onClick={onBack}>
            <ArrowBackIcon fontSize="small" /> Volver a la búsqueda
          </button>
        )}
        <AlertInitium inline variant="error" message={petError || 'No se encontró la mascota'} />
      </div>
    );
  }

  const sexLabel = pet.sex === 'MALE' ? 'Macho' : pet.sex === 'FEMALE' ? 'Hembra' : 'Sexo no registrado';
  const ownerRut = pet.ownerRut && pet.ownerDv ? formatRutDv(pet.ownerRut, pet.ownerDv) : null;
  const phoneDigits = pet.ownerPhone?.replace(/\D/g, '') ?? '';
  const ownerInitials = pet.ownerName.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const activeDiseases = diseases.filter((d) => d.status !== 'RESOLVED');
  const nextVaccines = nextDoses(vaccines, (v) => v.name);
  const nextDewormings = nextDoses(dewormings, (d) => d.type);
  const deceased = !!pet.deceasedAt;

  const openPrescription = (origin: PrescriptionOrigin) => setRxOrigin(origin);
  const openUpload = (link: DocumentLink = '') => setDocUpload({ open: true, link });

  const HISTORY: { key: Exclude<InfoModal, 'editPet' | null>; label: string; count: number; icon: ReactNode; tone: Tone }[] = [
    { key: 'vaccines', label: 'Vacunas', count: vaccines.length, icon: <VaccinesIcon fontSize="small" />, tone: 'success' },
    { key: 'dewormings', label: 'Desparasitaciones', count: dewormings.length, icon: <BugReportOutlinedIcon fontSize="small" />, tone: 'info' },
    { key: 'diseases', label: 'Enfermedades', count: diseases.length, icon: <HealingOutlinedIcon fontSize="small" />, tone: 'primary' },
    { key: 'allergies', label: 'Alergias', count: allergies.length, icon: <WarningAmberRoundedIcon fontSize="small" />, tone: 'warning' },
    { key: 'surgeries', label: 'Cirugías', count: surgeries.length, icon: <ContentCutIcon fontSize="small" />, tone: 'neutral' },
  ];

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: 'timeline', label: 'Línea de tiempo' },
    { key: 'consultations', label: 'Consultas', count: consultations.length },
    { key: 'hospitalizations', label: 'Hospitalizaciones', count: hospitalizations.length },
    { key: 'documents', label: 'Documentos', count: docItems.length },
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

      {loadError && <AlertInitium variant="error" message={loadError} onClose={() => setLoadError('')} />}
      {downloads.downloadError && (
        <AlertInitium variant="error" message={downloads.downloadError} onClose={downloads.clearDownloadError} />
      )}

      {/* ── Hero ── */}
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
            {!deceased && (
              <>
                {canStartConsultation && (
                  <ButtonInitium size="sm" variant="outlined" startIcon={<MedicalServicesOutlinedIcon fontSize="small" />}
                    onClick={startConsultation} loading={startingConsult}>
                    Nueva consulta
                  </ButtonInitium>
                )}
                {!activeHosp && (
                  <ButtonInitium size="sm" variant="outlined" startIcon={<LocalHospitalOutlinedIcon fontSize="small" />}
                    onClick={() => setHospForm({ open: true, editing: null })}>
                    Hospitalizar
                  </ButtonInitium>
                )}
                <ButtonInitium size="sm" startIcon={<AddIcon fontSize="small" />}
                  onClick={() => openPrescription({ label: `Receta general · ${pet.name}` })}>
                  Nueva receta
                </ButtonInitium>
              </>
            )}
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
      {(pet.alertNote || allergies.length > 0 || activeHosp) && (
        <section className={p.alerts}>
          {activeHosp && (
            <button className={`${p.alert} ${p.alertWarning}`} onClick={() => setHospDetailId(activeHosp.id)}>
              <LocalHospitalOutlinedIcon fontSize="small" />
              <span><b>Hospitalizado</b> desde {formatDateTime(activeHosp.admittedAt)} · {activeHosp.reason}</span>
              <ChevronRightIcon fontSize="small" className={p.alertGo} />
            </button>
          )}
          {pet.alertNote && (
            <div className={`${p.alert} ${p.alertDanger}`}>
              <WarningAmberRoundedIcon fontSize="small" />
              <span><b>Alerta:</b> {pet.alertNote}</span>
            </div>
          )}
          {allergies.length > 0 && (
            <button className={`${p.alert} ${p.alertNeutral}`} onClick={() => setInfoModal('allergies')}>
              <span className={p.alertLabel}>Alergias</span>
              <span className={p.allergyRow}>
                {allergies.map((a) => (
                  <span key={a.id} className={`${p.tag} ${p[`tag${cap(SEVERITY_TONE[a.severity])}`]}`}>
                    {a.allergen} · {ALLERGY_SEVERITY_LABEL[a.severity]}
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
              {HISTORY.map((it) => (
                <button key={it.key} className={p.historyRow} onClick={() => setInfoModal(it.key)}>
                  <span className={`${p.historyIcon} ${p[`tone${cap(it.tone)}`]}`}>{it.icon}</span>
                  <span className={p.historyLabel}>{it.label}</span>
                  <span className={p.historyCount}>{it.count}</span>
                  <ChevronRightIcon sx={{ fontSize: 18 }} className={p.historyGo} />
                </button>
              ))}
            </div>
            {activeDiseases.length > 0 && (
              <div className={p.activeDiseases}>
                {activeDiseases.map((d) => <span key={d.id} className={p.tag}>{d.name} · {DISEASE_STATUS_LABEL[d.status]}</span>)}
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
                  <>
                  <ol className={p.timeline}>
                    {timeline.slice(0, timelineLimit).map((e, i) => {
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
                  {(timeline.length > timelineLimit || timelineLimit > TIMELINE_STEP) && (
                    <div className={p.timelineMore}>
                      {timeline.length > timelineLimit && (
                        <button type="button" className={p.timelineMoreBtn}
                          onClick={() => setTimelineLimit((n) => n + TIMELINE_STEP)}>
                          Ver más ({timeline.length - timelineLimit} restantes)
                        </button>
                      )}
                      {timelineLimit > TIMELINE_STEP && (
                        <button type="button" className={p.timelineMoreBtn}
                          onClick={() => setTimelineLimit(TIMELINE_STEP)}>
                          Ver menos
                        </button>
                      )}
                    </div>
                  )}
                  </>
                )
              )}

              {activeTab === 'consultations' && (
                <>
                  {!deceased && canStartConsultation && (
                    <div className={h.toolbar}>
                      <p className={h.hint}>Consultas médicas con signos vitales, diagnóstico y exámenes.</p>
                      <ButtonInitium size="sm" startIcon={<AddIcon fontSize="small" />}
                        onClick={startConsultation} loading={startingConsult}>
                        Nueva consulta
                      </ButtonInitium>
                    </div>
                  )}
                  {consultations.length === 0 ? <div className={p.empty}>Sin consultas médicas registradas.</div> : (
                    <div className={p.rows}>
                      {consultations.map((x) => (
                        <button key={x.id} className={p.row} onClick={() => setConsultDetailId(x.id)}>
                          <DateBox date={x.consultedAt} />
                          <span className={p.rowMain}>
                            <span className={p.rowTitle}>
                              {x.reason || 'Consulta en curso'}
                              {x.status === 'IN_PROGRESS' && <span className={p.miniChip}> · En curso</span>}
                            </span>
                            <span className={p.rowMeta}>{joinMeta(x.vetName, x.branchName, x.consultedAt.slice(11, 16))}</span>
                            <span className={p.rowChips}>
                              {x.weightKg != null && <span className={p.miniChip}>{x.weightKg} kg</span>}
                              {x.temperatureC != null && <span className={p.miniChip}>{x.temperatureC} °C</span>}
                              {x.exams.length > 0 && <span className={p.miniChip}>{x.exams.length} examen{x.exams.length > 1 ? 'es' : ''}</span>}
                              {x.prescriptions.length > 0 && <span className={p.miniChip}>{x.prescriptions.length} receta{x.prescriptions.length > 1 ? 's' : ''}</span>}
                            </span>
                          </span>
                          <ChevronRightIcon className={p.rowGo} />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {activeTab === 'hospitalizations' && (
                <>
                  {!deceased && !activeHosp && (
                    <div className={h.toolbar}>
                      <p className={h.hint}>Ingresos, controles de signos vitales y medicamentos administrados.</p>
                      <ButtonInitium size="sm" startIcon={<AddIcon fontSize="small" />}
                        onClick={() => setHospForm({ open: true, editing: null })}>
                        Hospitalizar
                      </ButtonInitium>
                    </div>
                  )}
                  {hospitalizations.length === 0 ? <div className={p.empty}>Sin hospitalizaciones registradas.</div> : (
                    <div className={p.rows}>
                      {hospitalizations.map((x) => (
                        <button key={x.id} className={p.row} onClick={() => setHospDetailId(x.id)}>
                          <DateBox date={x.admittedAt} />
                          <span className={p.rowMain}>
                            <span className={p.rowTitle}>
                              {x.reason}
                              <span className={`${p.tag} ${x.dischargedAt ? p.tagSuccess : p.tagWarning}`}>
                                {x.dischargedAt ? 'Alta' : 'En curso'}
                              </span>
                            </span>
                            <span className={p.rowMeta}>
                              {joinMeta(x.vetName, x.branchName, x.cage, x.dischargedAt ? `alta ${formatDate(x.dischargedAt)}` : 'en curso')}
                            </span>
                          </span>
                          <ChevronRightIcon className={p.rowGo} />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {activeTab === 'documents' && (
                <>
                  <div className={h.toolbar}>
                    <div className={p.docFilters}>
                      <div className={p.chipsFilter}>
                        {DOC_SOURCES.map((src) => (
                          <button key={src} className={`${p.filterChip} ${docSourceFilter === src ? p.filterOn : ''}`}
                            onClick={() => { setDocSourceFilter(src); setDocPage(1); }}>
                            {src}
                          </button>
                        ))}
                      </div>
                      <select className={s.select} value={docTypeFilter} aria-label="Filtrar por tipo de documento"
                        onChange={(e) => { setDocTypeFilter(e.target.value as DocumentType | ''); setDocPage(1); }}>
                        <option value="">Todos los tipos</option>
                        {(Object.keys(DOCUMENT_TYPE_LABEL) as DocumentType[]).map((k) => (
                          <option key={k} value={k}>{DOCUMENT_TYPE_LABEL[k]}</option>
                        ))}
                      </select>
                    </div>
                    <ButtonInitium size="sm" startIcon={<UploadFileOutlinedIcon fontSize="small" />} onClick={() => openUpload()}>
                      Subir documento
                    </ButtonInitium>
                  </div>
                  {filteredDocs.length === 0 ? (
                    <div className={p.empty}>
                      {docItems.length === 0 ? 'Aún no hay documentos ni recetas en la ficha.' : 'No hay documentos con estos filtros.'}
                    </div>
                  ) : (
                    <>
                    <div className={p.docGrid}>
                      {pagedDocs.map((d) => {
                        const { document: doc, prescription: rx } = d;
                        return (
                          <DocumentCard key={d.key} item={d}
                            downloading={downloads.busyKey === d.key}
                            onDownload={() => (rx ? downloads.downloadPrescription(rx) : doc && downloads.downloadDocument(doc))}
                            onDelete={doc ? () => setDocToDelete(doc) : undefined} />
                        );
                      })}
                    </div>
                    <Pagination page={docPageSafe} pageSize={DOCS_PAGE_SIZE} totalItems={filteredDocs.length}
                      onPageChange={setDocPage} />
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* ── Ficha, vacunas y desparasitación ── */}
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

      {/* ── Antecedentes ── */}
      <HistoryRecordsModal<PetDisease>
        open={infoModal === 'diseases'}
        petId={pet.id}
        title="Enfermedades"
        singular="enfermedad"
        resource="diseases"
        items={diseases}
        hint="Enfermedades y diagnósticos de base. Las no resueltas se muestran en la ficha."
        fields={[
          { key: 'name', label: 'Enfermedad', type: 'text', required: true, maxLength: 150, full: true, placeholder: 'Dermatitis atópica, ERC…' },
          { key: 'diagnosedAt', label: 'Fecha de diagnóstico', type: 'date', required: true, initial: todayIso },
          { key: 'status', label: 'Estado', type: 'select', required: true, options: DISEASE_STATUS_OPTIONS, initial: () => 'ACTIVE' },
          { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 500 },
        ]}
        columns={[
          { header: 'Enfermedad', render: (d) => d.name },
          { header: 'Diagnóstico', render: (d) => formatDate(d.diagnosedAt) },
          { header: 'Estado', render: (d) => <span className={s.chip}>{DISEASE_STATUS_LABEL[d.status]}</span> },
          { header: 'Notas', render: (d) => d.notes ?? '—' },
        ]}
        toForm={(d) => ({ name: d.name, diagnosedAt: d.diagnosedAt, status: d.status, notes: d.notes ?? '' })}
        describe={(d) => d.name}
        onClose={() => setInfoModal(null)}
        onChanged={loadDiseases}
      />
      <HistoryRecordsModal<PetAllergy>
        open={infoModal === 'allergies'}
        petId={pet.id}
        title="Alergias"
        singular="alergia"
        resource="allergies"
        items={allergies}
        hint="Las alergias se muestran como aviso en la parte superior de la ficha."
        fields={[
          { key: 'allergen', label: 'Alérgeno', type: 'text', required: true, maxLength: 150, placeholder: 'Penicilina, pollo, picadura de pulga…' },
          { key: 'severity', label: 'Severidad', type: 'select', required: true, options: SEVERITY_OPTIONS, initial: () => 'MILD' },
          { key: 'reaction', label: 'Reacción', type: 'text', maxLength: 255, full: true, placeholder: 'Urticaria, vómitos, anafilaxia…' },
          { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 500 },
        ]}
        columns={[
          { header: 'Alérgeno', render: (a) => a.allergen },
          { header: 'Reacción', render: (a) => a.reaction ?? '—' },
          { header: 'Severidad', render: (a) => <span className={`${p.tag} ${p[`tag${cap(SEVERITY_TONE[a.severity])}`]}`}>{ALLERGY_SEVERITY_LABEL[a.severity]}</span> },
          { header: 'Notas', render: (a) => a.notes ?? '—' },
        ]}
        toForm={(a) => ({ allergen: a.allergen, severity: a.severity, reaction: a.reaction ?? '', notes: a.notes ?? '' })}
        describe={(a) => `la alergia a ${a.allergen}`}
        onClose={() => setInfoModal(null)}
        onChanged={loadAllergies}
      />
      <HistoryRecordsModal<PetSurgery>
        open={infoModal === 'surgeries'}
        petId={pet.id}
        title="Cirugías"
        singular="cirugía"
        resource="surgeries"
        items={surgeries}
        hint="Cirugías y procedimientos, incluidos los realizados en otras clínicas."
        fields={[
          { key: 'name', label: 'Procedimiento', type: 'text', required: true, maxLength: 150, full: true, placeholder: 'Ovariohisterectomía, osteosíntesis…' },
          { key: 'performedAt', label: 'Fecha', type: 'date', required: true, initial: todayIso },
          { key: 'surgeon', label: 'Cirujano', type: 'text', maxLength: 150 },
          { key: 'anesthesia', label: 'Anestesia', type: 'text', maxLength: 150, full: true },
          { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 1000 },
        ]}
        columns={[
          { header: 'Procedimiento', render: (x) => x.name },
          { header: 'Fecha', render: (x) => formatDate(x.performedAt) },
          { header: 'Cirujano', render: (x) => x.surgeon ?? x.vetName ?? '—' },
          { header: 'Sucursal', render: (x) => x.branchName ?? '—' },
          { header: 'Notas', render: (x) => x.notes ?? '—' },
        ]}
        toForm={(x) => ({ name: x.name, performedAt: x.performedAt, surgeon: x.surgeon ?? '', anesthesia: x.anesthesia ?? '', notes: x.notes ?? '' })}
        describe={(x) => `${x.name} del ${formatDate(x.performedAt)}`}
        onClose={() => setInfoModal(null)}
        onChanged={loadSurgeries}
      />

      {/* ── Consultas ── */}
      <ConsultationFormModal
        open={consultForm.open}
        petId={pet.id}
        consultation={consultForm.editing}
        onClose={() => setConsultForm({ open: false, editing: null })}
        onSaved={handleConsultationSaved}
      />
      <CenterModal
        open={!!consultDetail && !consultForm.open && !rxOrigin && !docUpload.open}
        onClose={() => setConsultDetailId(null)}
        title="Detalle de consulta médica"
        width="820px"
      >
        {consultDetail && (
          <ConsultationDetail
            consultation={consultDetail}
            documents={documents.filter((d) => d.consultationId === consultDetail.id)}
            downloads={downloads}
            canPrescribe={!deceased}
            onEdit={() => setConsultForm({ open: true, editing: consultDetail })}
            onAttach={() => openUpload(`c:${consultDetail.id}`)}
            onCreatePrescription={() => openPrescription({
              label: `Receta · consulta del ${formatDate(consultDetail.consultedAt)} (${consultDetail.reason})`,
              consultationId: consultDetail.id,
              diagnosis: consultDetail.diagnosis,
            })}
          />
        )}
      </CenterModal>

      {/* ── Hospitalizaciones ── */}
      <HospitalizationFormModal
        open={hospForm.open}
        petId={pet.id}
        hospitalization={hospForm.editing}
        onClose={() => setHospForm({ open: false, editing: null })}
        onSaved={handleHospitalizationSaved}
      />
      <CenterModal
        open={!!hospDetail && !hospForm.open && !rxOrigin && !docUpload.open}
        onClose={() => setHospDetailId(null)}
        title="Detalle de hospitalización"
        width="900px"
      >
        {hospDetail && (
          <HospitalizationDetail
            petId={pet.id}
            hospitalization={hospDetail}
            documents={documents.filter((d) => d.hospitalizationId === hospDetail.id)}
            downloads={downloads}
            canPrescribe={!deceased}
            onEdit={() => setHospForm({ open: true, editing: hospDetail })}
            onAttach={() => openUpload(`h:${hospDetail.id}`)}
            onCreatePrescription={() => openPrescription({
              label: `Receta · hospitalización del ${formatDate(hospDetail.admittedAt)} (${hospDetail.reason})`,
              hospitalizationId: hospDetail.id,
              diagnosis: hospDetail.diagnosis,
            })}
            onChanged={handleHospitalizationChanged}
          />
        )}
      </CenterModal>

      {/* ── Receta ── */}
      <PrescriptionModal
        open={!!rxOrigin}
        petId={pet.id}
        origin={rxOrigin}
        onClose={() => setRxOrigin(null)}
        onSaved={handlePrescriptionSaved}
      />

      {/* ── Documentos ── */}
      <DocumentUploadModal
        open={docUpload.open}
        petId={pet.id}
        consultations={consultations}
        hospitalizations={hospitalizations}
        link={docUpload.link}
        onClose={() => setDocUpload({ open: false, link: '' })}
        onSaved={handleDocumentSaved}
        onError={handleDocumentUploadError}
      />
      <CenterModal open={!!docToDelete} onClose={() => setDocToDelete(null)} title="Eliminar documento" width="480px">
        {docToDelete && (
          <div className={h.confirm}>
            <p>¿Eliminar <strong>{docToDelete.name}</strong>? Esta acción no se puede deshacer.</p>
            <div className={s.modalActions}>
              <ButtonInitium variant="outlined" size="sm" onClick={() => setDocToDelete(null)} disabled={deletingDoc}>
                Cancelar
              </ButtonInitium>
              <ButtonInitium size="sm" variant="danger" onClick={handleDeleteDocument} loading={deletingDoc}>
                Eliminar
              </ButtonInitium>
            </div>
          </div>
        )}
      </CenterModal>

      <Toast toast={toast} onClose={closeToast} />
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

const DOC_ICON_CLASS: Partial<Record<DocumentType, string>> = {
  IMAGE: p.docImagen,
  PRESCRIPTION: p.docReceta,
  CONSENT: p.docConsentimiento,
};

function DocumentCard({ item, downloading, onDownload, onDelete }: {
  item: DocItem;
  downloading: boolean;
  onDownload: () => void;
  /** Solo los documentos subidos se eliminan; las recetas no */
  onDelete?: () => void;
}) {
  const icon =
    item.type === 'IMAGE' ? <ImageOutlinedIcon />
      : item.type === 'PRESCRIPTION' ? <ReceiptLongOutlinedIcon />
      : item.type === 'CONSENT' ? <DrawOutlinedIcon />
      : item.type === 'REPORT' ? <AssignmentOutlinedIcon />
      : <DescriptionOutlinedIcon />;
  const downloadLabel = item.prescription ? 'Descargar PDF' : 'Descargar';
  return (
    <div className={p.doc}>
      <span className={`${p.docIcon} ${DOC_ICON_CLASS[item.type] ?? ''}`}>{icon}</span>
      <span className={p.docInfo}>
        <span className={p.docName} title={item.name}>{item.name}</span>
        <span className={p.docMeta}>
          {joinMeta(DOCUMENT_TYPE_LABEL[item.type], formatDate(item.date), item.detail)}
        </span>
        <span className={p.docMeta}>{joinMeta(item.source, item.author)}</span>
      </span>
      <button type="button" className={c.iconAction} onClick={onDownload} disabled={downloading}
        title={downloadLabel} aria-label={`${downloadLabel} ${item.name}`}>
        <DownloadOutlinedIcon fontSize="small" />
      </button>
      {onDelete && (
        <button type="button" className={`${c.iconAction} ${c.iconActionDanger}`} onClick={onDelete}
          title="Eliminar" aria-label={`Eliminar ${item.name}`}>
          <DeleteOutlinedIcon fontSize="small" />
        </button>
      )}
    </div>
  );
}
