import { useCallback, useEffect, useMemo, useState } from 'react';
import s from './Animals.module.css';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import Spinner from '../../../../transversal/ui/Spinner/Spinner';
import CenterModal from '../../../../transversal/modal/central/CenterModal';
import AlertInitium from '../../../../transversal/ui/Alert/Alert';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { useCallApi } from '../../../../../hooks/useCallApi';
import { ageFrom, formatDate } from '../../../../../utils/date';
import { formatRutDv } from '../../../../../utils/rut';
import type { PetDetail, PetDeworming, PetVaccine } from '../../../../../types/pet';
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

type Tab = 'consultations' | 'hospitalizations' | 'documents';
// vaccines / dewormings / editPet → API real; el resto sigue siendo mock
type InfoModal = 'vaccines' | 'diseases' | 'allergies' | 'dewormings' | 'surgeries' | 'editPet' | null;

const speciesEmoji = (species: string) => {
  const sp = species.trim().toLowerCase();
  return sp === 'perro' ? '🐶'
    : sp === 'gato' ? '🐱'
    : sp === 'ave' ? '🐦'
    : sp === 'conejo' ? '🐰'
    : '🐾';
};

const DOC_SOURCES = ['Todas', 'Consulta médica', 'Hospitalización', 'General'] as const;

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
  const [activeTab, setActiveTab] = useState<Tab>('consultations');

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

  const handleSavePrescription = (p: Prescription) => {
    // Mock: solo cerramos. Aquí iría el fetcher POST y refresh.
    console.log('Receta creada (mock):', prescriptionContext, p);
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

  if (isLoading) return <Spinner size="md" isVisibleModule />;

  if (!pet || !profile) {
    return (
      <div className={s.page}>
        {onBack && (
          <button className={s.backBtn} onClick={onBack}>
            ← Volver a la búsqueda
          </button>
        )}
        <AlertInitium variant="error" message={petError || 'No se encontró la mascota'} />
      </div>
    );
  }

  const sexLabel = pet.sex === 'MALE' ? 'Macho' : pet.sex === 'FEMALE' ? 'Hembra' : '—';
  const ownerRut = pet.ownerRut && pet.ownerDv ? formatRutDv(pet.ownerRut, pet.ownerDv) : null;

  return (
    <div className={s.page}>
      {onBack && (
        <button className={s.backBtn} onClick={onBack}>
          ← Volver a la búsqueda
        </button>
      )}

      {healthError && <AlertInitium variant="error" message={healthError} onClose={() => setHealthError('')} />}

      {/* ── Header con la ficha (API real) ── */}
      <section className={s.hero}>
        <div className={s.avatar}>{speciesEmoji(pet.species)}</div>
        <div className={s.heroInfo}>
          <div className={s.heroTop}>
            <h1 className={s.name}>{pet.name}</h1>
            <span className={s.badge}>{pet.species}</span>
            {pet.neutered && <span className={s.badgeSoft}>{pet.sex === 'FEMALE' ? 'Esterilizada' : 'Esterilizado'}</span>}
            {pet.deceasedAt && (
              <span className={s.badgeDanger} title={pet.deceasedReason ?? undefined}>
                Fallecido · {formatDate(pet.deceasedAt)}
              </span>
            )}
          </div>
          {pet.alertNote && <div className={s.alertNote}>⚠️ {pet.alertNote}</div>}
          <div className={s.heroGrid}>
            <div><span className={s.k}>Raza</span><span className={s.v}>{pet.breed ?? '—'}</span></div>
            <div><span className={s.k}>Sexo</span><span className={s.v}>{sexLabel}</span></div>
            <div><span className={s.k}>Edad</span><span className={s.v}>{ageFrom(pet.birthDate, pet.deceasedAt)}</span></div>
            <div><span className={s.k}>Peso</span><span className={s.v}>{pet.weightKg != null ? `${pet.weightKg} kg` : '—'}</span></div>
            <div><span className={s.k}>Color</span><span className={s.v}>{pet.color ?? '—'}</span></div>
            <div><span className={s.k}>Microchip</span><span className={s.v}>{pet.microchip ?? '—'}</span></div>
            <div><span className={s.k}>Registro Nacional</span><span className={s.v}>{pet.nationalRegistry ?? '—'}</span></div>
            <div>
              <span className={s.k}>Tutor</span>
              <span className={s.v}>
                {pet.ownerName}
                {ownerRut && <><br />{ownerRut}</>}
                {pet.ownerPhone && <><br />{pet.ownerPhone}</>}
              </span>
            </div>
            <div><span className={s.k}>Dieta</span><span className={s.v}>{pet.diet ?? '—'}</span></div>
            <div><span className={s.k}>Señas particulares</span><span className={s.v}>{pet.distinctiveMarks ?? '—'}</span></div>
          </div>
        </div>
        <div className={s.heroActions}>
          <ButtonInitium size="sm" variant="outlined" startIcon={<EditOutlinedIcon fontSize="small" />}
            onClick={() => setInfoModal('editPet')}>
            Editar ficha
          </ButtonInitium>
          <ButtonInitium size="sm" onClick={() => openPrescription(`Receta general · ${pet.name}`)}>
            + Nueva receta
          </ButtonInitium>
        </div>
      </section>

      {/* ── Botones de antecedentes (abren modales) ── */}
      <section className={s.infoButtons}>
        <button className={s.infoBtn} onClick={() => setInfoModal('vaccines')}>
          <span className={s.infoIcon}>💉</span>
          <span className={s.infoLabel}>Vacunas</span>
          <span className={s.infoCount}>{vaccines.length}</span>
        </button>
        <button className={s.infoBtn} onClick={() => setInfoModal('diseases')}>
          <span className={s.infoIcon}>🩺</span>
          <span className={s.infoLabel}>Enfermedades</span>
          <span className={s.infoCount}>{profile.diseases.length}</span>
        </button>
        <button className={s.infoBtn} onClick={() => setInfoModal('allergies')}>
          <span className={s.infoIcon}>⚠️</span>
          <span className={s.infoLabel}>Alergias</span>
          <span className={s.infoCount}>{profile.allergies.length}</span>
        </button>
        <button className={s.infoBtn} onClick={() => setInfoModal('dewormings')}>
          <span className={s.infoIcon}>🐛</span>
          <span className={s.infoLabel}>Desparasitación</span>
          <span className={s.infoCount}>{dewormings.length}</span>
        </button>
        <button className={s.infoBtn} onClick={() => setInfoModal('surgeries')}>
          <span className={s.infoIcon}>🔪</span>
          <span className={s.infoLabel}>Cirugías</span>
          <span className={s.infoCount}>{profile.surgeries.length}</span>
        </button>
      </section>

      <p className={s.mockNote}>
        <span className={s.mockBadge}>Mock</span>
        Enfermedades, alergias, cirugías, consultas, hospitalizaciones y documentos aún usan datos de ejemplo.
      </p>

      {/* ── Tabs ── */}
      <div className={s.tabs}>
        <button
          className={`${s.tab} ${activeTab === 'consultations' ? s.tabActive : ''}`}
          onClick={() => setActiveTab('consultations')}
        >
          Consultas médicas <span className={s.tabCount}>{profile.consultations.length}</span>
        </button>
        <button
          className={`${s.tab} ${activeTab === 'hospitalizations' ? s.tabActive : ''}`}
          onClick={() => setActiveTab('hospitalizations')}
        >
          Hospitalizaciones <span className={s.tabCount}>{profile.hospitalizations.length}</span>
        </button>
        <button
          className={`${s.tab} ${activeTab === 'documents' ? s.tabActive : ''}`}
          onClick={() => setActiveTab('documents')}
        >
          Documentos <span className={s.tabCount}>{profile.documents.length}</span>
        </button>
      </div>

      {/* ── Contenido de tabs ── */}
      <div className={s.tabContent}>
        {activeTab === 'consultations' && (
          profile.consultations.length === 0 ? (
            <div className={s.empty}>Sin consultas médicas registradas.</div>
          ) : (
            <div className={s.list}>
              {profile.consultations.map((c) => (
                <button key={c.id} className={s.rowCard} onClick={() => setConsultDetail(c)}>
                  <div className={s.rowMain}>
                    <span className={s.rowTitle}>{c.reason}</span>
                    <span className={s.rowMeta}>
                      <span>📅 {c.date}</span>
                      <span>🏥 {c.branch}</span>
                      <span>👨‍⚕️ {c.vet}</span>
                    </span>
                  </div>
                  <span className={s.rowArrow}>Ver detalle ›</span>
                </button>
              ))}
            </div>
          )
        )}

        {activeTab === 'hospitalizations' && (
          profile.hospitalizations.length === 0 ? (
            <div className={s.empty}>Sin hospitalizaciones registradas.</div>
          ) : (
            <div className={s.list}>
              {profile.hospitalizations.map((h) => (
                <button key={h.id} className={s.rowCard} onClick={() => setHospDetail(h)}>
                  <div className={s.rowMain}>
                    <span className={s.rowTitle}>
                      {h.reason}
                      <span className={`${s.statusPill} ${h.status === 'En curso' ? s.statusActive : s.statusDone}`}>
                        {h.status}
                      </span>
                    </span>
                    <span className={s.rowMeta}>
                      <span>📅 {h.admissionDate} → {h.dischargeDate ?? 'En curso'}</span>
                      <span>🏥 {h.branch}</span>
                      <span>👨‍⚕️ {h.vet}</span>
                    </span>
                  </div>
                  <span className={s.rowArrow}>Ver detalle ›</span>
                </button>
              ))}
            </div>
          )
        )}

        {activeTab === 'documents' && (
          <>
            <div className={s.docToolbar}>
              <label className={s.filterLabel}>Origen</label>
              <select
                className={s.select}
                value={docSource}
                onChange={(e) => setDocSource(e.target.value as (typeof DOC_SOURCES)[number])}
              >
                {DOC_SOURCES.map((src) => (
                  <option key={src} value={src}>{src}</option>
                ))}
              </select>
            </div>
            {filteredDocs.length === 0 ? (
              <div className={s.empty}>No hay documentos para este origen.</div>
            ) : (
              <div className={s.docGrid}>
                {filteredDocs.map((d) => (
                  <DocumentCard key={d.id} doc={d} />
                ))}
              </div>
            )}
          </>
        )}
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

function DocumentCard({ doc }: { doc: VetDocument }) {
  const icon =
    doc.type === 'Imagen' ? '🖼️'
      : doc.type === 'Receta' ? '📝'
      : doc.type === 'Consentimiento' ? '✍️'
      : doc.type === 'Informe' ? '📋'
      : '📄';
  return (
    <div className={s.docCard}>
      <span className={s.docIcon}>{icon}</span>
      <div className={s.docInfo}>
        <span className={s.docName} title={doc.name}>{doc.name}</span>
        <span className={s.docMeta}>{doc.source} · {doc.date} · {doc.sizeKb} KB</span>
      </div>
      <a className={s.docDownload} href="#" onClick={(e) => e.preventDefault()} title="Descargar">⬇️</a>
    </div>
  );
}
