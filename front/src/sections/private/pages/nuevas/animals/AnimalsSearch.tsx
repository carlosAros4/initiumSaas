import { useState } from 'react';
import s from './AnimalsSearch.module.css';
import Spinner from '../../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import PageHeader from '../../../../transversal/ui/PageHeader/PageHeader';
import EmptyState from '../../../../transversal/ui/EmptyState/EmptyState';
import Animals from './Animals';
import { useCallApi } from '../../../../../hooks/useCallApi';
import PetsOutlinedIcon from '@mui/icons-material/PetsOutlined';
import SearchIcon from '@mui/icons-material/Search';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import CloseIcon from '@mui/icons-material/Close';

interface PetSearchItem {
  id: number;
  rutClient: string;
  dvClient: string;
  name: string;
  nameCliente: string;
  species: string;
  breed: string | null;
}

const speciesEmoji = (sp: string) =>
  sp === 'Perro' ? '🐶' : sp === 'Gato' ? '🐱' : sp === 'Ave' ? '🐦' : sp === 'Conejo' ? '🐰' : '🐾';

export default function AnimalsSearch() {
  const { fetcher } = useCallApi();

  const [animals, setAnimals] = useState<PetSearchItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [lastTerm, setLastTerm] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const doSearch = (term: string) => {
    setIsLoading(true);
    setHasSearched(true);
    setLastTerm(term);
    fetcher<PetSearchItem[]>({
      clientType: 'InitiumSaaS-Private',
      path: `pets/search`,
      method: 'POST',
      body: { search: term },
    })
      .then((data) => setAnimals(data ?? []))
      .catch(() => setAnimals([]))
      .finally(() => setIsLoading(false));
  };

  // No se permite buscar con el campo vacío (o solo espacios)
  const canSearch = search.trim().length > 0;

  const handleSearch = () => {
    if (!canSearch || isLoading) return;
    doSearch(search.trim());
  };

  if (selectedId !== null) {
    return <Animals animalId={selectedId} onBack={() => setSelectedId(null)} />;
  }

  return (
    <div className={s.page}>
      <PageHeader
        icon={<PetsOutlinedIcon />}
        title="Pacientes"
        subtitle="Busca un paciente por nombre del animal, tutor o RUT."
      />

      <div className={s.searchCard}>
        <div className={s.searchBox}>
          <SearchIcon className={s.searchIcon} />
          <input
            className={s.searchInput}
            placeholder="Ej: Rocco, Javiera Muñoz o 17.654.321-K"
            value={search}
            autoFocus
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
          />
          {search && (
            <button className={s.clear} onClick={() => setSearch('')} aria-label="Limpiar búsqueda">
              <CloseIcon fontSize="small" />
            </button>
          )}
        </div>
        <ButtonInitium onClick={handleSearch} loading={isLoading} disabled={!canSearch}>
          Buscar
        </ButtonInitium>
      </div>

      {isLoading ? (
        <Spinner size="md" isVisibleModule />
      ) : !hasSearched ? (
        <EmptyState
          icon={<SearchIcon />}
          title="Encuentra a tu paciente"
          description="Escribe el nombre de la mascota, del tutor o su RUT y presiona Enter."
        />
      ) : animals.length === 0 ? (
        <EmptyState
          icon={<SearchOffIcon />}
          title="Sin resultados"
          description={<>No encontramos pacientes para “{lastTerm}”. Revisa la ortografía o prueba con el RUT del tutor.</>}
        />
      ) : (
        <>
          <p className={s.resultsInfo}>
            <b>{animals.length}</b> {animals.length === 1 ? 'paciente encontrado' : 'pacientes encontrados'} para “{lastTerm}”
          </p>
          <div className={s.grid}>
            {animals.map((a) => (
              <button key={a.id} className={s.card} onClick={() => setSelectedId(a.id)} title="Ver perfil del paciente">
                <span className={s.avatar}>{speciesEmoji(a.species)}</span>
                <span className={s.info}>
                  <span className={s.name}>{a.name}</span>
                  <span className={s.tags}>
                    <span className={s.tag}>{a.species}</span>
                    {a.breed && <span className={s.breed}>{a.breed}</span>}
                  </span>
                  <span className={s.owner}>
                    <PersonOutlineIcon sx={{ fontSize: 16 }} />
                    <span className={s.ownerName}>{a.nameCliente}</span>
                    <span className={s.rut}>{a.rutClient}-{a.dvClient}</span>
                  </span>
                </span>
                <ChevronRightIcon className={s.go} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
