import { useEffect, useMemo, useState } from 'react';
import s from './ClientProfile.module.css';
import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import Spinner from '../../../transversal/ui/Spinner/Spinner';
import { useCallApi } from '../../../../hooks/useCallApi';
import { formatRut } from '../../../../utils/rut';
import type { ClientItem } from './Clients';
import SettingsIcon from '@mui/icons-material/Settings';
import AddIcon from '@mui/icons-material/Add';
import type { PetItem } from '../../../../types/pet';
import AlertInitium from '../../../transversal/ui/Alert/Alert';
import KeyboardBackspaceIcon from '@mui/icons-material/KeyboardBackspace';
import EditClientModal from './EditClientModal';
import CreatePetModal from './CreatePetModal';

interface ClientProfileProps {
  client: ClientItem;
  onBack: () => void;
  onUpdated?: (client: ClientItem) => void;
}

const ALL = '__all__';

export default function ClientProfile({ client, onBack, onUpdated }: ClientProfileProps) {
  const { fetcher } = useCallApi();

  const [current, setCurrent] = useState<ClientItem>(client);
  const [pets, setPets] = useState<PetItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorPets, setErrorPets] = useState('');
  const [petsRevision, setPetsRevision] = useState(0);

  const [speciesFilter, setSpeciesFilter] = useState<string>(ALL);
  const [breedFilter, setBreedFilter] = useState<string>(ALL);

  const [editOpen, setEditOpen] = useState(false);
  const [petOpen, setPetOpen] = useState(false);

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
    () => Array.from(new Set(pets.map((p) => p.species))).sort(),
    [pets],
  );

  const breedOptions = useMemo(() => {
    const base = speciesFilter === ALL ? pets : pets.filter((p) => p.species === speciesFilter);
    // Las mascotas sin raza no aparecen como opción del filtro
    return Array.from(new Set(base.map((p) => p.breed).filter((b): b is string => !!b))).sort();
  }, [pets, speciesFilter]);

  const filteredPets = useMemo(
    () =>
      pets.filter((p) => {
        const matchSpecies = speciesFilter === ALL || p.species === speciesFilter;
        const matchBreed = breedFilter === ALL || p.breed === breedFilter;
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

  return (
    <div className={s.page}>
      <button className={s.backBtn} onClick={onBack}>
        <KeyboardBackspaceIcon /> Volver a clientes
      </button>

      {/* ── Tarjeta perfil ── */}
      <section className={s.profileCard}>
        <div className={s.avatar}>
          {current.firstName.charAt(0)}
          {(current.lastName ?? '').charAt(0)}
        </div>
        <div className={s.profileInfo}>
          <h1 className={s.name}>{`${current.firstName} ${current.lastName ?? ''}`}</h1>
          <div className={s.detailGrid}>
            <div className={s.detailItem}>
              <span className={s.detailLabel}>RUT</span>
              <span className={s.detailValue}>{current.rut ? formatRut(current.rut) : '—'}</span>
            </div>
            <div className={s.detailItem}>
              <span className={s.detailLabel}>Email</span>
              <span className={s.detailValue}>{current.email ?? '—'}</span>
            </div>
            <div className={s.detailItem}>
              <span className={s.detailLabel}>Teléfono</span>
              <span className={s.detailValue}>{current.phone ?? '—'}</span>
            </div>
            <div className={s.detailItem}>
              <span className={s.detailLabel}>Dirección</span>
              <span className={s.detailValue}>{current.address ?? '—'}</span>
            </div>
          </div>
        </div>
        <button
          className={s.gearBtn}
          onClick={() => setEditOpen(true)}
          title="Editar cliente"
          aria-label="Editar cliente"
        >
          <SettingsIcon />
        </button>
      </section>

      {/* ── Sección mascotas ── */}
      <section className={s.petsSection}>
        {errorPets && <AlertInitium message={errorPets} variant="error" />}

        <div className={s.petsHeader}>
          <h2 className={s.sectionTitle}>
            Mascotas <span className={s.count}>{filteredPets.length}</span>
          </h2>
          <div className={s.petsHeaderRight}>
            <div className={s.filters}>
              <div className={s.filterField}>
                <label className={s.filterLabel}>Especie</label>
                <select
                  className={s.select}
                  value={speciesFilter}
                  onChange={(e) => handleSpeciesChange(e.target.value)}
                >
                  <option value={ALL}>Todas</option>
                  {speciesOptions.map((sp) => (
                    <option key={sp} value={sp}>{sp}</option>
                  ))}
                </select>
              </div>
              <div className={s.filterField}>
                <label className={s.filterLabel}>Raza</label>
                <select
                  className={s.select}
                  value={breedFilter}
                  onChange={(e) => setBreedFilter(e.target.value)}
                >
                  <option value={ALL}>Todas</option>
                  {breedOptions.map((br) => (
                    <option key={br} value={br}>{br}</option>
                  ))}
                </select>
              </div>
            </div>
            <ButtonInitium className={s.newpets} size="sm" onClick={() => setPetOpen(true)}>
              <AddIcon fontSize="small" /> Nueva mascotas
            </ButtonInitium>
          </div>
        </div>

        {isLoading ? (
          <Spinner size="md" isVisibleModule />
        ) : pets.length === 0 ? (
          <div className={s.empty}>Este cliente no tiene mascotas registradas.</div>
        ) : filteredPets.length === 0 ? (
          <div className={s.empty}>No hay mascotas que coincidan con los filtros.</div>
        ) : (
          <div className={s.petGrid}>
            {filteredPets.map((pet) => (
              <div key={pet.id} className={s.petCard}>
                <div className={s.petTop}>
                  <span className={s.petEmoji}>
                    {pet.species === 'Perro' ? '🐶'
                      : pet.species === 'Gato' ? '🐱'
                      : pet.species === 'Ave' ? '🐦'
                      : pet.species === 'Conejo' ? '🐰'
                      : '🐾'}
                  </span>
                  <div className={s.petNameBox}>
                    <span className={s.petName}>{pet.name}</span>
                    <span className={s.petSpecies}>{pet.species}{pet.breed ? ` · ${pet.breed}` : ''}</span>
                  </div>
                </div>
                <div className={s.petMeta}>
                  {pet.sex && <span className={s.petChip}>{pet.sex === 'MALE' ? 'Macho' : 'Hembra'}</span>}
                  {pet.birthDate && <span className={s.petChip}>{calcAge(pet.birthDate)}</span>}
                  {pet.weightKg != null && <span className={s.petChip}>{pet.weightKg} kg</span>}
                  {pet.color && <span className={s.petChip}>{pet.color}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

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
    </div>
  );
}
