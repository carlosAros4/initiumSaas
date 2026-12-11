import { useEffect, useState } from 'react';
import s from '../Clinical.module.css';
import CenterModal from '../../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import Spinner from '../../../../transversal/ui/Spinner/Spinner';
import AlertInitium from '../../../../transversal/ui/Alert/Alert';
import { useCallApi } from '../../../../../hooks/useCallApi';
import { formatRutDv } from '../../../../../utils/rut';
import SearchIcon from '@mui/icons-material/Search';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';

interface Props {
  open: boolean;
  /** true mientras el padre procesa la selección (ej. abriendo la consulta) */
  busy?: boolean;
  onClose: () => void;
  onSelect: (petId: number) => void;
}

/** Resultado de POST pets/search */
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
  sp === 'Gato' ? '🐱' : sp === 'Perro' ? '🐶' : sp === 'Ave' ? '🐦' : sp === 'Conejo' ? '🐰' : '🐾';

export default function SelectPatientModal({ open, busy = false, onClose, onSelect }: Props) {
  const { fetcher } = useCallApi();
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<PetSearchItem[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [pickingId, setPickingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const reset = () => { setSearch(''); setResults([]); setHasSearched(false); setError(''); setPickingId(null); };
    reset();
  }, [open]);

  const doSearch = () => {
    const term = search.trim();
    if (!term || isLoading) return;
    setIsLoading(true);
    setHasSearched(true);
    setError('');
    fetcher<PetSearchItem[]>({ clientType: 'InitiumSaaS-Private', path: 'pets/search', method: 'POST', body: { search: term } })
      .then((d) => setResults(d ?? []))
      .catch(() => { setResults([]); setError('No se pudo realizar la búsqueda'); })
      .finally(() => setIsLoading(false));
  };

  const pick = (a: PetSearchItem) => {
    setPickingId(a.id);
    onSelect(a.id);
  };

  return (
    <CenterModal open={open} onClose={onClose} title="Seleccionar paciente" width="600px">
      <div className={s.form}>
        <p className={s.muted}>Busca por nombre del animal o por su dueño para iniciar la consulta.</p>
        <div className={s.toolbar}>
          <div className={s.searchBox}>
            <span className={s.searchIcon}><SearchIcon /></span>
            <input
              className={s.searchInput}
              placeholder="Buscar animal o dueño…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }}
              autoFocus
            />
          </div>
          <ButtonInitium size="sm" onClick={doSearch} loading={isLoading} disabled={!search.trim()}>Buscar</ButtonInitium>
        </div>

        {error && <AlertInitium variant="error" message={error} />}

        {isLoading ? (
          <Spinner size="sm" isVisibleModule />
        ) : !hasSearched ? null : results.length === 0 ? (
          <p className={s.muted}>No se encontraron pacientes.</p>
        ) : (
          <div className={s.pickList}>
            {results.map((a) => (
              <button key={a.id} className={s.pickItem} onClick={() => pick(a)} disabled={busy}>
                <span className={s.pickAvatar}>{speciesEmoji(a.species)}</span>
                <span className={s.pickInfo}>
                  <span className={s.pickName}>
                    {a.name} <span className={s.chip}>{a.species}{a.breed ? ` · ${a.breed}` : ''}</span>
                  </span>
                  <span className={s.pickOwner}>
                    <PersonOutlinedIcon sx={{ fontSize: 14, verticalAlign: '-2px' }} /> {a.nameCliente} · {formatRutDv(a.rutClient, a.dvClient)}
                  </span>
                </span>
                <span className={s.rowArrow}>{busy && pickingId === a.id ? 'Abriendo…' : 'Seleccionar ›'}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </CenterModal>
  );
}
