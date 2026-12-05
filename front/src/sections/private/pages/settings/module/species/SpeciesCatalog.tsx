import { useEffect, useMemo, useState, type ReactNode } from 'react';
import s from './SpeciesCatalog.module.css';
import PageHeader from '../../../../../transversal/ui/PageHeader/PageHeader';
import EmptyState from '../../../../../transversal/ui/EmptyState/EmptyState';
import AlertInitium from '../../../../../transversal/ui/Alert/Alert';
import Spinner from '../../../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../../../transversal/ui/Button/ButtonInitium';
import CenterModal from '../../../../../transversal/modal/central/CenterModal';
import { useCallApi } from '../../../../../../hooks/useCallApi';
import { invalidateSpeciesCatalog } from '../../../../../../hooks/useSpeciesCatalog';
import type { BreedItem, SpeciesItem } from '../../../../../../types/species';
import PetsOutlinedIcon from '@mui/icons-material/PetsOutlined';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Mensaje del backend (ConflictException, BadRequest…) o uno genérico */
const apiMessage = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } })?.data?.message ?? fallback;

type PendingDelete =
  | { kind: 'species'; item: SpeciesItem }
  | { kind: 'breed'; item: BreedItem };

export default function SpeciesCatalog() {
  const { fetcher } = useCallApi();

  const [species, setSpecies] = useState<SpeciesItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [breeds, setBreeds] = useState<BreedItem[]>([]);
  /** Especie cuyas razas están cargadas (si difiere de la seleccionada, se están cargando) */
  const [breedsOf, setBreedsOf] = useState<number | null>(null);

  const [showInactive, setShowInactive] = useState(false);
  const [speciesQuery, setSpeciesQuery] = useState('');
  const [breedQuery, setBreedQuery] = useState('');
  const [newSpecies, setNewSpecies] = useState('');
  const [newBreed, setNewBreed] = useState('');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  const loadSpecies = () =>
    fetcher<SpeciesItem[]>({ clientType: 'InitiumSaaS-Private', path: 'species?includeInactive=true', method: 'GET' })
      .then((data) => {
        const list = data ?? [];
        setSpecies(list);
        // Selecciona la primera especie si no hay una válida seleccionada
        setSelectedId((id) => (id !== null && list.some((x) => x.id === id) ? id : list[0]?.id ?? null));
      })
      .catch(() => setError('No se pudieron cargar las especies'))
      .finally(() => setLoading(false));

  const loadBreeds = (speciesId: number) =>
    fetcher<BreedItem[]>({
      clientType: 'InitiumSaaS-Private', path: `species/${speciesId}/breeds?includeInactive=true`, method: 'GET',
    })
      .then((data) => setBreeds(data ?? []))
      .catch(() => { setBreeds([]); setError('No se pudieron cargar las razas'); })
      .finally(() => setBreedsOf(speciesId));

  useEffect(() => {
    // fetcher no está memoizado: se carga solo al montar
    loadSpecies();
  }, []);

  useEffect(() => {
    if (selectedId !== null) loadBreeds(selectedId);
  }, [selectedId]);

  const loadingBreeds = selectedId !== null && breedsOf !== selectedId;

  const selected = species.find((x) => x.id === selectedId) ?? null;

  const visibleSpecies = useMemo(() => {
    const q = norm(speciesQuery);
    return species.filter((x) => (showInactive || x.active) && (!q || norm(x.name).includes(q)));
  }, [species, speciesQuery, showInactive]);

  const visibleBreeds = useMemo(() => {
    const q = norm(breedQuery);
    return breeds.filter((x) => (showInactive || x.active) && (!q || norm(x.name).includes(q)));
  }, [breeds, breedQuery, showInactive]);

  /** Ejecuta una acción con manejo común de errores y refresco */
  const run = async (action: () => Promise<unknown>, ok: string, refreshBreeds = true) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      invalidateSpeciesCatalog();
      await loadSpecies();
      if (refreshBreeds && selectedId !== null) await loadBreeds(selectedId);
      setNotice(ok);
      return true;
    } catch (err) {
      setError(apiMessage(err, 'No se pudo completar la acción'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  // ── Especies ──
  const addSpecies = async () => {
    const name = newSpecies.trim();
    if (name.length < 2) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const created = await fetcher<SpeciesItem>({ clientType: 'InitiumSaaS-Private', path: 'species', method: 'POST', body: { name } });
      invalidateSpeciesCatalog();
      setNewSpecies('');
      await loadSpecies();
      setSelectedId(created.id);
      setNotice(`Especie «${created.name}» creada`);
    } catch (err) {
      setError(apiMessage(err, 'No se pudo crear la especie'));
    } finally {
      setBusy(false);
    }
  };

  const renameSpecies = (item: SpeciesItem, name: string) =>
    run(
      () => fetcher({ clientType: 'InitiumSaaS-Private', path: `species/${item.id}`, method: 'PUT', body: { name } }),
      item.petCount > 0 ? `Especie renombrada y actualizada en ${item.petCount} mascota(s)` : 'Especie renombrada',
      false,
    );

  const toggleSpecies = (item: SpeciesItem) =>
    run(
      () => fetcher({ clientType: 'InitiumSaaS-Private', path: `species/${item.id}`, method: 'PUT', body: { active: !item.active } }),
      item.active ? `«${item.name}» ya no se ofrecerá al crear mascotas` : `«${item.name}» vuelve a estar disponible`,
      false,
    );

  // ── Razas ──
  const addBreed = async () => {
    const name = newBreed.trim();
    if (!selected || name.length < 2) return;
    const ok = await run(
      () => fetcher({ clientType: 'InitiumSaaS-Private', path: `species/${selected.id}/breeds`, method: 'POST', body: { name } }),
      `Raza creada en ${selected.name}`,
    );
    if (ok) setNewBreed('');
  };

  const renameBreed = (item: BreedItem, name: string) =>
    run(
      () => fetcher({ clientType: 'InitiumSaaS-Private', path: `species/breeds/${item.id}`, method: 'PUT', body: { name } }),
      item.petCount > 0 ? `Raza renombrada y actualizada en ${item.petCount} mascota(s)` : 'Raza renombrada',
    );

  const toggleBreed = (item: BreedItem) =>
    run(
      () => fetcher({ clientType: 'InitiumSaaS-Private', path: `species/breeds/${item.id}`, method: 'PUT', body: { active: !item.active } }),
      item.active ? `«${item.name}» ya no se ofrecerá` : `«${item.name}» vuelve a estar disponible`,
    );

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const { kind, item } = pendingDelete;
    const ok = await run(
      () => fetcher({
        clientType: 'InitiumSaaS-Private',
        path: kind === 'species' ? `species/${item.id}` : `species/breeds/${item.id}`,
        method: 'DELETE',
      }),
      kind === 'species' ? `Especie «${item.name}» eliminada` : `Raza «${item.name}» eliminada`,
      kind === 'breed',
    );
    if (ok) setPendingDelete(null);
  };

  if (loading) return <Spinner size="md" isVisibleModule />;

  const inactiveCount = species.filter((x) => !x.active).length;

  return (
    <div className={s.page}>
      <PageHeader
        icon={<PetsOutlinedIcon />}
        title="Especies y razas"
        subtitle="Catálogo que se ofrece al registrar mascotas. Renombrar actualiza las fichas que lo usan."
        actions={
          <label className={s.switch}>
            <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
            <span className={s.switchTrack}><span className={s.switchThumb} /></span>
            Mostrar inactivas{inactiveCount > 0 && <span className={s.count}>{inactiveCount}</span>}
          </label>
        }
      />

      {error && <AlertInitium variant="error" message={error} onClose={() => setError('')} />}
      {notice && <AlertInitium variant="success" message={notice} onClose={() => setNotice('')} />}

      <div className={s.layout}>
        {/* ── Especies ── */}
        <section className={s.panel}>
          <header className={s.panelHead}>
            <h2 className={s.panelTitle}>Especies <span className={s.count}>{visibleSpecies.length}</span></h2>
          </header>

          <AddRow
            value={newSpecies}
            onChange={setNewSpecies}
            onAdd={addSpecies}
            placeholder="Nueva especie (ej. Hurón)"
            disabled={busy}
          />
          <SearchRow value={speciesQuery} onChange={setSpeciesQuery} placeholder="Buscar especie…" />

          <div className={s.list}>
            {visibleSpecies.length === 0 ? (
              <EmptyState compact icon={<PetsOutlinedIcon />} title="No hay especies que coincidan" />
            ) : visibleSpecies.map((item) => (
              <EditableRow
                key={item.id}
                name={item.name}
                active={item.active}
                selected={item.id === selectedId}
                onSelect={() => { setSelectedId(item.id); setBreedQuery(''); }}
                meta={<>{item.breedCount} razas · {item.petCount} mascotas</>}
                busy={busy}
                onRename={(name) => renameSpecies(item, name)}
                onToggle={() => toggleSpecies(item)}
                onDelete={() => setPendingDelete({ kind: 'species', item })}
                trailing={<ChevronRightIcon className={s.chevron} />}
              />
            ))}
          </div>
        </section>

        {/* ── Razas de la especie seleccionada ── */}
        <section className={s.panel}>
          {!selected ? (
            <EmptyState icon={<CategoryOutlinedIcon />} title="Selecciona una especie" description="Elige una especie para ver y administrar sus razas." />
          ) : (
            <>
              <header className={s.panelHead}>
                <h2 className={s.panelTitle}>
                  Razas de <span className={s.accent}>{selected.name}</span>
                  <span className={s.count}>{visibleBreeds.length}</span>
                </h2>
                {!selected.active && <span className={s.badgeOff}>Especie inactiva</span>}
              </header>

              <AddRow
                value={newBreed}
                onChange={setNewBreed}
                onAdd={addBreed}
                placeholder={`Nueva raza de ${selected.name.toLowerCase()}`}
                disabled={busy}
              />
              <SearchRow value={breedQuery} onChange={setBreedQuery} placeholder="Buscar raza…" />

              <div className={`${s.list} ${s.listBreeds}`}>
                {loadingBreeds ? <Spinner size="sm" /> : visibleBreeds.length === 0 ? (
                  <EmptyState
                    compact
                    icon={<CategoryOutlinedIcon />}
                    title={breeds.length === 0 ? 'Esta especie aún no tiene razas' : 'No hay razas que coincidan'}
                    description={breeds.length === 0 ? 'Agrega la primera con el campo de arriba.' : undefined}
                  />
                ) : visibleBreeds.map((item) => (
                  <EditableRow
                    key={item.id}
                    name={item.name}
                    active={item.active}
                    meta={<>{item.petCount} mascotas</>}
                    busy={busy}
                    onRename={(name) => renameBreed(item, name)}
                    onToggle={() => toggleBreed(item)}
                    onDelete={() => setPendingDelete({ kind: 'breed', item })}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {/* ── Confirmación de eliminación ── */}
      <CenterModal
        open={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        title={pendingDelete?.kind === 'species' ? 'Eliminar especie' : 'Eliminar raza'}
      >
        {pendingDelete && (
          <div className={s.confirm}>
            <p>¿Eliminar <b>«{pendingDelete.item.name}»</b>?</p>
            {pendingDelete.item.petCount > 0 ? (
              <p className={s.confirmWarn}>
                {pendingDelete.item.petCount} mascota(s) la usan, por eso no se puede eliminar.
                Puedes <b>desactivarla</b> para que no se ofrezca en nuevas fichas.
              </p>
            ) : pendingDelete.kind === 'species' && pendingDelete.item.breedCount > 0 ? (
              <p className={s.confirmWarn}>También se eliminarán sus {pendingDelete.item.breedCount} razas.</p>
            ) : null}
            <div className={s.confirmActions}>
              <ButtonInitium variant="outlined" size="sm" onClick={() => setPendingDelete(null)}>Cancelar</ButtonInitium>
              <ButtonInitium
                variant="danger"
                size="sm"
                loading={busy}
                disabled={pendingDelete.item.petCount > 0}
                onClick={confirmDelete}
              >
                Eliminar
              </ButtonInitium>
            </div>
          </div>
        )}
      </CenterModal>
    </div>
  );
}

// ─── Subcomponentes ─────────────────────────────────────────────

function AddRow({ value, onChange, onAdd, placeholder, disabled }: {
  value: string; onChange: (v: string) => void; onAdd: () => void; placeholder: string; disabled?: boolean;
}) {
  return (
    <form className={s.addRow} onSubmit={(e) => { e.preventDefault(); onAdd(); }}>
      <input
        className={s.input}
        value={value}
        maxLength={100}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      <ButtonInitium type="submit" size="sm" startIcon={<AddIcon fontSize="small" />} disabled={disabled || value.trim().length < 2}>
        Agregar
      </ButtonInitium>
    </form>
  );
}

function SearchRow({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className={s.search}>
      <SearchIcon className={s.searchIcon} />
      <input className={s.searchInput} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {value && (
        <button type="button" className={s.clear} onClick={() => onChange('')} aria-label="Limpiar búsqueda">
          <CloseIcon sx={{ fontSize: 16 }} />
        </button>
      )}
    </div>
  );
}

interface EditableRowProps {
  name: string;
  active: boolean;
  meta: ReactNode;
  busy: boolean;
  selected?: boolean;
  onSelect?: () => void;
  onRename: (name: string) => Promise<boolean>;
  onToggle: () => void;
  onDelete: () => void;
  trailing?: ReactNode;
}

/** Fila con edición en línea del nombre, activar/desactivar y eliminar */
function EditableRow({ name, active, meta, busy, selected, onSelect, onRename, onToggle, onDelete, trailing }: EditableRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);

  const save = async () => {
    const next = draft.trim();
    if (next.length < 2 || next === name) { setEditing(false); setDraft(name); return; }
    const ok = await onRename(next);
    if (ok) setEditing(false);
  };

  if (editing) {
    return (
      <form className={`${s.row} ${s.rowEditing}`} onSubmit={(e) => { e.preventDefault(); save(); }}>
        <input
          className={s.input}
          value={draft}
          maxLength={100}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Escape') { setEditing(false); setDraft(name); } }}
        />
        <button type="submit" className={`${s.iconBtn} ${s.iconOk}`} disabled={busy} title="Guardar" aria-label="Guardar">
          <CheckIcon fontSize="small" />
        </button>
        <button type="button" className={s.iconBtn} onClick={() => { setEditing(false); setDraft(name); }} title="Cancelar" aria-label="Cancelar">
          <CloseIcon fontSize="small" />
        </button>
      </form>
    );
  }

  return (
    <div
      className={`${s.row} ${selected ? s.rowSelected : ''} ${!active ? s.rowInactive : ''} ${onSelect ? s.rowClickable : ''}`}
      onClick={onSelect}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={(e) => { if (onSelect && e.key === 'Enter') onSelect(); }}
    >
      <span className={s.rowText}>
        <span className={s.rowName}>
          {name}
          {!active && <span className={s.badgeOff}>Inactiva</span>}
        </span>
        <span className={s.rowMeta}>{meta}</span>
      </span>
      <span className={s.rowActions} onClick={(e) => e.stopPropagation()}>
        <button type="button" className={s.iconBtn} disabled={busy} onClick={() => { setDraft(name); setEditing(true); }} title="Renombrar" aria-label={`Renombrar ${name}`}>
          <EditOutlinedIcon fontSize="small" />
        </button>
        <button type="button" className={s.iconBtn} disabled={busy} onClick={onToggle} title={active ? 'Desactivar' : 'Activar'} aria-label={active ? `Desactivar ${name}` : `Activar ${name}`}>
          {active ? <VisibilityOutlinedIcon fontSize="small" /> : <VisibilityOffOutlinedIcon fontSize="small" />}
        </button>
        <button type="button" className={`${s.iconBtn} ${s.iconDanger}`} disabled={busy} onClick={onDelete} title="Eliminar" aria-label={`Eliminar ${name}`}>
          <DeleteOutlinedIcon fontSize="small" />
        </button>
      </span>
      {trailing}
    </div>
  );
}
