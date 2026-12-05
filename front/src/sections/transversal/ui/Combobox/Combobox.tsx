import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlined';
import CheckIcon from '@mui/icons-material/Check';
import s from './Combobox.module.css';

export interface ComboboxOption {
  value: string;
  /** Texto secundario a la derecha (ej. "12 razas") */
  hint?: ReactNode;
}

interface ComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  disabled?: boolean;
  /** Marca el campo con error */
  invalid?: boolean;
  maxLength?: number;
  loading?: boolean;
  /** Si se entrega, ofrece "Crear «texto»" cuando lo escrito no existe. Devuelve el valor final. */
  onCreate?: (text: string) => Promise<string | void> | string | void;
  /** Texto del ítem de creación (por defecto: Crear «texto») */
  createLabel?: (text: string) => ReactNode;
  /** Mensaje cuando no hay coincidencias y no se puede crear */
  emptyText?: string;
  id?: string;
}

/** Normaliza para comparar sin tildes ni mayúsculas */
const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Resalta la parte que coincide con lo escrito */
function highlight(text: string, query: string) {
  const q = norm(query);
  if (!q) return text;
  const i = norm(text).indexOf(q);
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

/**
 * Campo de texto con lista desplegable filtrable (busca sin tildes, navegación con teclado)
 * y opción de crear el valor si no existe.
 */
export default function Combobox({
  value, onChange, options, placeholder, disabled, invalid, maxLength = 100, loading,
  onCreate, createLabel, emptyText = 'Sin coincidencias', id,
}: ComboboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const listId = `${inputId}-list`;
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  /** Solo se filtra si la persona escribió desde que abrió la lista */
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(0);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const query = typed ? value : '';
  const filtered = useMemo(() => {
    const q = norm(query);
    if (!q) return options;
    return options
      .filter((o) => norm(o.value).includes(q))
      .sort((a, b) => Number(norm(b.value).startsWith(q)) - Number(norm(a.value).startsWith(q)));
  }, [options, query]);

  const exact = options.some((o) => norm(o.value) === norm(value));
  const canCreate = !!onCreate && value.trim().length >= 2 && !exact;
  const total = filtered.length + (canCreate ? 1 : 0);

  const openList = () => { if (!disabled) { setOpen(true); setTyped(false); setActive(Math.max(0, options.findIndex((o) => norm(o.value) === norm(value)))); } };
  const close = () => { setOpen(false); setTyped(false); setCreateError(''); };

  const select = (v: string) => { onChange(v); close(); };

  const create = async () => {
    if (!onCreate || creating) return;
    setCreating(true);
    setCreateError('');
    try {
      const result = await onCreate(value.trim());
      onChange(typeof result === 'string' ? result : value.trim());
      close();
    } catch (err) {
      const e = err as { data?: { message?: string } };
      setCreateError(e?.data?.message ?? 'No se pudo crear');
    } finally {
      setCreating(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) { openList(); return; }
      setActive((a) => (total ? (a + 1) % total : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (total ? (a - 1 + total) % total : 0));
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      if (active < filtered.length) select(filtered[active].value);
      else if (canCreate) create();
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      close();
    }
  };

  return (
    <div className={`${s.combo} ${invalid ? s.invalid : ''} ${disabled ? s.disabled : ''}`}>
      <div className={`${s.control} ${open ? s.controlOpen : ''}`}>
        <input
          ref={inputRef}
          id={inputId}
          className={s.input}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && total ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={value}
          title={value || undefined}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          onChange={(e) => { onChange(e.target.value); setTyped(true); setOpen(true); setActive(0); setCreateError(''); }}
          onFocus={openList}
          onClick={() => { if (!open) openList(); }}
          onBlur={close}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          tabIndex={-1}
          className={s.toggle}
          disabled={disabled}
          aria-label={open ? 'Cerrar lista' : 'Abrir lista'}
          onMouseDown={(e) => { e.preventDefault(); if (open) close(); else { openList(); inputRef.current?.focus(); } }}
        >
          <KeyboardArrowDownIcon className={open ? s.chevronOpen : ''} />
        </button>
      </div>

      {open && (
        <ul id={listId} className={s.list} role="listbox" onMouseDown={(e) => e.preventDefault()}>
          {loading && <li className={s.info}>Cargando…</li>}
          {!loading && filtered.map((o, i) => (
            <li
              key={o.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={norm(o.value) === norm(value)}
              className={`${s.option} ${i === active ? s.optionActive : ''}`}
              title={o.value}
              onMouseEnter={() => setActive(i)}
              onClick={() => select(o.value)}
            >
              <span className={s.optionText}>{highlight(o.value, query)}</span>
              {o.hint && <span className={s.hint}>{o.hint}</span>}
              {norm(o.value) === norm(value) && <CheckIcon className={s.check} />}
            </li>
          ))}
          {!loading && filtered.length === 0 && !canCreate && <li className={s.info}>{emptyText}</li>}
          {canCreate && (
            <li
              id={`${listId}-${filtered.length}`}
              role="option"
              aria-selected={false}
              className={`${s.option} ${s.create} ${active === filtered.length ? s.optionActive : ''}`}
              onMouseEnter={() => setActive(filtered.length)}
              onClick={create}
            >
              <AddCircleOutlineIcon className={s.createIcon} />
              <span className={s.optionText}>
                {creating ? 'Creando…' : (createLabel ? createLabel(value.trim()) : <>Crear «<b>{value.trim()}</b>»</>)}
              </span>
            </li>
          )}
          {createError && <li className={s.error}>{createError}</li>}
        </ul>
      )}
    </div>
  );
}
