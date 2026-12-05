import { useEffect, useState } from 'react';
import s from '../Clinical.module.css';
import CenterModal from '../../../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../../../transversal/ui/Button/ButtonInitium';
import Spinner from '../../../../../transversal/ui/Spinner/Spinner';
import { searchAnimals, type AnimalSearchItem } from '../../animals/animals.mock';
import type { PatientRef } from '../clinical.mock';
import SearchIcon from '@mui/icons-material/Search';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect: (patient: PatientRef) => void;
}

export default function SelectPatientModal({ open, onClose, onSelect }: Props) {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<AnimalSearchItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setSearch('');
      setIsLoading(true);
      searchAnimals('').then((d) => setResults(d)).finally(() => setIsLoading(false));
    }
  }, [open]);

  const doSearch = () => {
    setIsLoading(true);
    searchAnimals(search).then((d) => setResults(d)).finally(() => setIsLoading(false));
  };

  const pick = (a: AnimalSearchItem) => {
    const patient: PatientRef = {
      animalId: a.id,
      name: a.name,
      species: a.species,
      breed: a.breed,
      sex: a.sex,
      ownerName: a.ownerName,
    };
    onSelect(patient);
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
          <ButtonInitium size="sm" onClick={doSearch} loading={isLoading}>Buscar</ButtonInitium>
        </div>

        {isLoading ? (
          <Spinner size="sm" isVisibleModule />
        ) : results.length === 0 ? (
          <p className={s.muted}>No se encontraron pacientes.</p>
        ) : (
          <div className={s.pickList}>
            {results.map((a) => (
              <button key={a.id} className={s.pickItem} onClick={() => pick(a)}>
                <span className={s.pickAvatar}>
                  {a.species === 'Gato' ? '🐱' : a.species === 'Perro' ? '🐶' : a.species === 'Ave' ? '🐦' : a.species === 'Conejo' ? '🐰' : '🐾'}
                </span>
                <span className={s.pickInfo}>
                  <span className={s.pickName}>{a.name} <span className={s.chip}>{a.species} · {a.breed}</span></span>
                  <span className={s.pickOwner}><PersonOutlinedIcon sx={{ fontSize: 14, verticalAlign: '-2px' }} /> {a.ownerName} · {a.ownerRut}</span>
                </span>
                <span className={s.rowArrow}>Seleccionar ›</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </CenterModal>
  );
}
