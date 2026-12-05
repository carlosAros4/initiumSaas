import { useEffect, useMemo, useState } from 'react';
import s from './ClientProfile.module.css';
import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import Spinner from '../../../transversal/ui/Spinner/Spinner';
import AlertInitium from '../../../transversal/ui/Alert/Alert';
import EmptyState from '../../../transversal/ui/EmptyState/EmptyState';
import {
  ProfileShell, ProfileAction, ProfileIdentity, ProfileWidget, ProfileInfoCard, profileStyles as p,
  type ProfileField,
} from '../../../transversal/ui/Profile';
import { useCallApi } from '../../../../hooks/useCallApi';
import { formatRut } from '../../../../utils/rut';
import { formatDate } from '../../../../utils/date';
import type { ClientItem } from './Clients';
import type { PetItem } from '../../../../types/pet';
import EditClientModal from './EditClientModal';
import CreatePetModal from './CreatePetModal';
import Animals from '../nuevas/animals/Animals';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import MailOutlinedIcon from '@mui/icons-material/MailOutlined';
import PetsOutlinedIcon from '@mui/icons-material/PetsOutlined';
import FilterListOffIcon from '@mui/icons-material/FilterListOff';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import MaleIcon from '@mui/icons-material/Male';
import FemaleIcon from '@mui/icons-material/Female';
import CakeOutlinedIcon from '@mui/icons-material/CakeOutlined';
import MonitorWeightOutlinedIcon from '@mui/icons-material/MonitorWeightOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

interface ClientProfileProps {
  client: ClientItem;
  onBack: () => void;
  onUpdated?: (client: ClientItem) => void;
}

type Tab = 'general' | 'pets';

const ALL = '__all__';

const speciesEmoji = (species: string) =>
  species === 'Perro' ? '🐶' : species === 'Gato' ? '🐱' : species === 'Ave' ? '🐦' : species === 'Conejo' ? '🐰' : '🐾';

export default function ClientProfile({ client, onBack, onUpdated }: ClientProfileProps) {
  const { fetcher } = useCallApi();

  const [current, setCurrent] = useState<ClientItem>(client);
  const [pets, setPets] = useState<PetItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorPets, setErrorPets] = useState('');
  const [petsRevision, setPetsRevision] = useState(0);
  const [tab, setTab] = useState<Tab>('general');

  const [speciesFilter, setSpeciesFilter] = useState<string>(ALL);
  const [breedFilter, setBreedFilter] = useState<string>(ALL);

  const [editOpen, setEditOpen] = useState(false);
  const [petOpen, setPetOpen] = useState(false);
  const [petSelected, setPetSelected] = useState<number | null>(null);

  if (current.id !== client.id) {
    setCurrent(client);
    setSpeciesFilter(ALL);
    setBreedFilter(ALL);
  }

  useEffect(() => {
    let cancelled = false;
    fetcher<PetItem[]>({
      clientType: 'InitiumSaaS-Private',
      path: `pets/client?clientId=${client.id}`,
      method: 'GET',
    })
      .then((data) => {
        if (!cancelled) {
          setErrorPets('');
          setPets(data ?? []);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorPets('Error al obtener Mascotas');
          setIsLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [client.id, petsRevision, fetcher]);

  const speciesOptions = useMemo(
    () => Array.from(new Set(pets.map((pet) => pet.species))).sort(),
    [pets],
  );

  const breedOptions = useMemo(() => {
    const base = speciesFilter === ALL ? pets : pets.filter((pet) => pet.species === speciesFilter);
    // Las mascotas sin raza no aparecen como opción del filtro
    return Array.from(new Set(base.map((pet) => pet.breed).filter((b): b is string => !!b))).sort();
  }, [pets, speciesFilter]);

  const filteredPets = useMemo(
    () =>
      pets.filter((pet) => {
        const matchSpecies = speciesFilter === ALL || pet.species === speciesFilter;
        const matchBreed = breedFilter === ALL || pet.breed === breedFilter;
        return matchSpecies && matchBreed;
      }),
    [pets, speciesFilter, breedFilter],
  );

  const handleSpeciesChange = (value: string) => {
    setSpeciesFilter(value);
    setBreedFilter(ALL);
  };

  const handleClientSaved = (updated: ClientItem) => {
    setCurrent(updated);
    onUpdated?.(updated);
    setEditOpen(false);
  };

  const handlePetSaved = () => {
    setPetOpen(false);
    setPetsRevision((r) => r + 1);
  };

  const calcAge = (birthDate: string): string => {
    const birth = new Date(birthDate);
    const now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    if (months < 0) { years -= 1; months += 12; }
    if (years <= 0) return `${months} ${months === 1 ? 'mes' : 'meses'}`;
    return `${years} ${years === 1 ? 'año' : 'años'}`;
  };

  if (petSelected !== null) {
    return <Animals animalId={petSelected} onBack={() => setPetSelected(null)} />;
  }

  const fullName = `${current.firstName} ${current.lastName ?? ''}`.trim();
  const initials = `${current.firstName.charAt(0)}${(current.lastName ?? '').charAt(0)}`.toUpperCase();
  const phoneDigits = current.phone?.replace(/\D/g, '') ?? '';
  const alivePets = pets.filter((pet) => !pet.deceasedAt);
  const alerts = pets.filter((pet) => pet.alertNote && !pet.deceasedAt).length;

  // Campos de "Información de contacto" (los ocultos se agregan con "Seleccionar campo")
  const fields: ProfileField[] = [
    { key: 'firstName', label: 'Nombre', value: current.firstName },
    { key: 'lastName', label: 'Apellido', value: current.lastName },
    { key: 'rut', label: 'RUT', value: current.rut ? formatRut(current.rut) : null },
    { key: 'email', label: 'Correo electrónico', value: current.email },
    { key: 'phone', label: 'Teléfono', value: current.phone },
    { key: 'address', label: 'Dirección', value: current.address },
    { key: 'createdAt', label: 'Registrado el', value: current.createdAt ? formatDate(current.createdAt) : null },
    { key: 'id', label: 'N° de cliente', value: `#${current.id}` },
  ];

  const petCards = (list: PetItem[]) => (
    <div className={s.petGrid}>
      {list.map((pet) => (
        <button key={pet.id} className={s.petCard} onClick={() => setPetSelected(pet.id)} title="Ver ficha del paciente">
          <div className={s.petTop}>
            <span className={s.petEmoji}>{speciesEmoji(pet.species)}</span>
            <div className={s.petNameBox}>
              <span className={s.petName}>
                {pet.name}
                {pet.sex === 'MALE' && <MaleIcon sx={{ fontSize: 16 }} className={s.sexIcon} />}
                {pet.sex === 'FEMALE' && <FemaleIcon sx={{ fontSize: 16 }} className={s.sexIcon} />}
              </span>
              <span className={s.petSpecies}>{pet.species}{pet.breed ? ` · ${pet.breed}` : ''}</span>
            </div>
            <ChevronRightIcon className={s.petGo} />
          </div>
          <div className={s.petMeta}>
            {pet.birthDate && <span className={s.petChip}><CakeOutlinedIcon sx={{ fontSize: 14 }} />{calcAge(pet.birthDate)}</span>}
            {pet.weightKg != null && <span className={s.petChip}><MonitorWeightOutlinedIcon sx={{ fontSize: 14 }} />{pet.weightKg} kg</span>}
            {pet.color && <span className={s.petChip}>{pet.color}</span>}
            {pet.deceasedAt && <span className={`${s.petChip} ${s.petChipDanger}`}>Fallecido</span>}
            {pet.alertNote && <span className={`${s.petChip} ${s.petChipWarn}`} title={pet.alertNote}><WarningAmberRoundedIcon sx={{ fontSize: 14 }} />Alerta</span>}
          </div>
        </button>
      ))}
    </div>
  );

  const noPets = (
    <EmptyState
      compact
      icon={<PetsOutlinedIcon />}
      title="Sin mascotas registradas"
      description="Agrega la primera mascota de este cliente para abrir su ficha clínica."
      action={<ButtonInitium size="sm" variant="outlined" onClick={() => setPetOpen(true)}>Agregar mascota</ButtonInitium>}
    />
  );

  return (
    <>
      <ProfileShell<Tab>
        title={fullName}
        subtitle={current.rut ? `RUT ${formatRut(current.rut)}` : undefined}
        onBack={onBack}
        backLabel="Clientes"
        actions={
          <>
            <ProfileAction label="Nueva mascota" icon={<AddIcon />} onClick={() => setPetOpen(true)} />
            <ProfileAction label="Editar" icon={<EditOutlinedIcon />} onClick={() => setEditOpen(true)} />
            {current.phone && (
              <ProfileAction label="WhatsApp" icon={<WhatsAppIcon />} href={`https://wa.me/${phoneDigits}`} />
            )}
          </>
        }
        tabs={[
          { key: 'general', label: 'General' },
          { key: 'pets', label: 'Mascotas', badge: pets.length || undefined },
        ]}
        activeTab={tab}
        onTabChange={setTab}
      >
        {errorPets && <AlertInitium message={errorPets} variant="error" />}

        {tab === 'general' && (
          <div className={p.grid}>
            {/* ── Columna izquierda ── */}
            <div className={p.column}>
              <ProfileIdentity
                role="Cliente"
                status={alivePets.length > 0
                  ? { label: `${alivePets.length} ${alivePets.length === 1 ? 'paciente' : 'pacientes'}`, tone: 'online' }
                  : { label: 'Sin pacientes', tone: 'offline' }}
                initials={initials}
              >
                <span className={p.identityName}>{fullName}</span>
                {current.createdAt && <span className={p.identityMeta}>Cliente desde {formatDate(current.createdAt)}</span>}
              </ProfileIdentity>

              <ProfileWidget title="Resumen">
                <div className={p.statRow}>
                  <div className={p.stat}><span className={p.statValue}>{pets.length}</span><span className={p.statLabel}>Mascotas</span></div>
                  <div className={p.stat}><span className={p.statValue}>{speciesOptions.length}</span><span className={p.statLabel}>Especies</span></div>
                  <div className={p.stat}>
                    <span className={p.statValue} style={alerts ? { color: 'var(--color-warning)' } : undefined}>{alerts}</span>
                    <span className={p.statLabel}>Con alerta</span>
                  </div>
                </div>
              </ProfileWidget>

              <ProfileWidget title="Contacto rápido">
                <p className={p.identityMeta}>Comunícate con el tutor sin salir de la ficha.</p>
                <div className={p.linkRow}>
                  {current.phone
                    ? <a className={p.linkCell} href={`tel:${current.phone}`}><PhoneOutlinedIcon />Llamar</a>
                    : <span className={p.linkCell} aria-disabled="true"><PhoneOutlinedIcon />Sin teléfono</span>}
                  {current.phone && (
                    <a className={p.linkCell} href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer"><WhatsAppIcon />WhatsApp</a>
                  )}
                  {current.email
                    ? <a className={p.linkCell} href={`mailto:${current.email}`}><MailOutlinedIcon />Correo</a>
                    : <span className={p.linkCell} aria-disabled="true"><MailOutlinedIcon />Sin correo</span>}
                </div>
              </ProfileWidget>
            </div>

            {/* ── Columna derecha ── */}
            <div className={p.column}>
              <ProfileInfoCard
                title="Información de contacto"
                fields={fields}
                onEdit={() => setEditOpen(true)}
                storageKey="client"
                defaultHidden={['createdAt', 'id']}
              />

              <ProfileWidget
                title="Mascotas"
                aside={pets.length > 0 && (
                  <button type="button" className={p.textLink} onClick={() => setTab('pets')}>ver todas</button>
                )}
              >
                {isLoading ? <Spinner size="md" /> : pets.length === 0 ? noPets : petCards(pets.slice(0, 4))}
              </ProfileWidget>
            </div>
          </div>
        )}

        {tab === 'pets' && (
          <ProfileWidget
            title={<>Mascotas <span className={s.count}>{filteredPets.length}</span></>}
            aside={
              <div className={s.petsHeaderRight}>
                {pets.length > 0 && (
                  <div className={s.filters}>
                    <select className={s.select} value={speciesFilter} onChange={(e) => handleSpeciesChange(e.target.value)} aria-label="Filtrar por especie">
                      <option value={ALL}>Todas las especies</option>
                      {speciesOptions.map((sp) => <option key={sp} value={sp}>{sp}</option>)}
                    </select>
                    <select className={s.select} value={breedFilter} onChange={(e) => setBreedFilter(e.target.value)} aria-label="Filtrar por raza">
                      <option value={ALL}>Todas las razas</option>
                      {breedOptions.map((br) => <option key={br} value={br}>{br}</option>)}
                    </select>
                  </div>
                )}
                <ButtonInitium size="sm" startIcon={<AddIcon fontSize="small" />} onClick={() => setPetOpen(true)}>
                  Nueva mascota
                </ButtonInitium>
              </div>
            }
          >
            {isLoading ? (
              <Spinner size="md" isVisibleModule />
            ) : pets.length === 0 ? noPets : filteredPets.length === 0 ? (
              <EmptyState compact icon={<FilterListOffIcon />} title="Ninguna mascota coincide con los filtros" />
            ) : petCards(filteredPets)}
          </ProfileWidget>
        )}
      </ProfileShell>

      {/* ── Modales ── */}
      <EditClientModal
        open={editOpen}
        client={current}
        onClose={() => setEditOpen(false)}
        onSaved={handleClientSaved}
      />
      <CreatePetModal
        open={petOpen}
        clientId={current.id}
        onClose={() => setPetOpen(false)}
        onSaved={handlePetSaved}
      />
    </>
  );
}
