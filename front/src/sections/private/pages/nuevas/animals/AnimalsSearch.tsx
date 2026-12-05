import { useState } from 'react';
import s from './AnimalsSearch.module.css';
import Spinner from '../../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import Animals from './Animals';
import { useCallApi } from '../../../../../hooks/useCallApi';

interface PetSearchItem {
  id: number;
  rutClient: string;
  dvClient: string;
  name: string;
  nameCliente: string;
  species: string;
  breed: string | null;
}

export default function AnimalsSearch() {
  const { fetcher } = useCallApi();

  const [animals, setAnimals] = useState<PetSearchItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const doSearch = (term: string) => {
    setIsLoading(true);
    setHasSearched(true);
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
  //TODO falta revisar el tema de los iconos
  const speciesEmoji = (sp: string) =>
    sp === 'Perro' ? '🐶' : sp === 'Gato' ? '🐱' : sp === 'Ave' ? '🐦' : sp === 'Conejo' ? '🐰' : '🐾';

  if (selectedId !== null) {
    return <Animals animalId={selectedId} onBack={() => setSelectedId(null)} />;
  }

  return (
    <div className={s.page}>
      <div className={s.header}>
        <div>
          <h1 className={s.title}>Animales</h1>
          <p className={s.subtitle}>Busca un paciente por nombre del animal, dueño o RUT.</p>
        </div>
      </div>

      <div className={s.toolbar}>
        <div className={s.searchBox}>
          <span className={s.searchIcon}>🔍</span>
          <input
            className={s.searchInput}
            placeholder="Buscar por animal, dueño o RUT…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
          />
        </div>
        <ButtonInitium size="sm" onClick={handleSearch} loading={isLoading} disabled={!canSearch}>
          Buscar
        </ButtonInitium>
      </div>

      {isLoading ? (
        <Spinner size="md" isVisibleModule />
      ) : !hasSearched ? (
        <div className={s.empty}>Usa el buscador para encontrar pacientes.</div>
      ) : animals.length === 0 ? (
        <div className={s.empty}>No se encontraron animales para tu búsqueda.</div>
      ) : (
        <div className={s.list}>
          {animals.map((a) => (
            <div
              key={a.id}
              className={s.card}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedId(a.id)}
              onKeyDown={(e) => { if (e.key === 'Enter') setSelectedId(a.id); }}
              title="Ver perfil del animal"
            >
              <span className={s.cardAvatar}>{speciesEmoji(a.species)}</span>
              <div className={s.cardInfo}>
                <span className={s.cardName}>
                  {a.name}
                  <span className={s.cardTag}>{a.species}{a.breed ? ` · ${a.breed}` : ''}</span>
                </span>
                <span className={s.cardDetail}>
                  <span className={s.detailIcon}>👤</span>
                  {a.nameCliente} · {a.rutClient}-{a.dvClient}
                </span>
              </div>
              <span className={s.cardArrow}>›</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
