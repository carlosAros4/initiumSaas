import { useEffect, useRef, useState, type ReactNode } from 'react';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import s from './Profile.module.css';

export interface ProfileField {
  key: string;
  label: string;
  /** null / '' → se muestra "el campo está vacío". */
  value: ReactNode;
}

interface ProfileInfoCardProps {
  title: ReactNode;
  fields: ProfileField[];
  /** Si se entrega, muestra el enlace "editar" en la cabecera. */
  onEdit?: () => void;
  editLabel?: string;
  /**
   * Clave para recordar (en este navegador) qué campos ocultó el usuario.
   * Sin clave, no se puede personalizar.
   */
  storageKey?: string;
  /** Campos ocultos la primera vez (el usuario los agrega con "Seleccionar campo"). */
  defaultHidden?: string[];
}

const readHidden = (storageKey: string | undefined, fallback: string[]): string[] => {
  if (!storageKey) return fallback;
  try {
    const raw = localStorage.getItem(`profile-fields:${storageKey}`);
    return raw ? (JSON.parse(raw) as string[]) : fallback;
  } catch {
    return fallback;
  }
};

const isEmpty = (v: ReactNode) => v === null || v === undefined || v === '';

/**
 * Tarjeta de información con campos etiqueta/valor.
 * Cada campo se puede ocultar (engranaje) y volver a mostrar con "Seleccionar campo".
 */
export default function ProfileInfoCard({
  title, fields, onEdit, editLabel = 'editar', storageKey, defaultHidden = [],
}: ProfileInfoCardProps) {
  const [hidden, setHidden] = useState<string[]>(() => readHidden(storageKey, defaultHidden));
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const customizable = !!storageKey;

  const persist = (next: string[]) => {
    setHidden(next);
    if (!storageKey) return;
    try { localStorage.setItem(`profile-fields:${storageKey}`, JSON.stringify(next)); } catch { /* sin almacenamiento */ }
  };

  // Cierra el selector al hacer clic fuera
  useEffect(() => {
    if (!pickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setPickerOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [pickerOpen]);

  const visible = fields.filter((f) => !hidden.includes(f.key));
  const hiddenFields = fields.filter((f) => hidden.includes(f.key));

  return (
    <section className={s.card}>
      <header className={s.cardHead}>
        <h2 className={s.cardTitle}>{title}</h2>
        {onEdit && <button type="button" className={s.textLink} onClick={onEdit}>{editLabel}</button>}
      </header>

      <dl className={s.fields}>
        {visible.map((f) => (
          <div key={f.key} className={s.field}>
            {customizable && <DragIndicatorIcon className={s.fieldHandle} aria-hidden="true" />}
            <dt className={s.fieldLabel}>{f.label}</dt>
            <dd className={`${s.fieldValue} ${isEmpty(f.value) ? s.fieldEmpty : ''}`}>
              {isEmpty(f.value) ? 'el campo está vacío' : f.value}
            </dd>
            {customizable && (
              <button
                type="button"
                className={s.fieldGear}
                onClick={() => persist([...hidden, f.key])}
                title="Ocultar campo"
                aria-label={`Ocultar ${f.label}`}
              >
                <SettingsOutlinedIcon sx={{ fontSize: 16 }} />
              </button>
            )}
          </div>
        ))}
        {visible.length === 0 && <p className={s.fieldEmpty}>Todos los campos están ocultos.</p>}
      </dl>

      {customizable && (
        <div className={s.fieldLinks} ref={pickerRef}>
          <button
            type="button"
            className={s.dashedLink}
            onClick={() => setPickerOpen((o) => !o)}
            aria-expanded={pickerOpen}
          >
            Seleccionar campo
          </button>
          {pickerOpen && (
            <div className={s.picker} role="menu">
              {hiddenFields.length === 0 ? (
                <span className={s.pickerEmpty}>Todos los campos ya están visibles</span>
              ) : (
                hiddenFields.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    role="menuitem"
                    className={s.pickerItem}
                    onClick={() => { persist(hidden.filter((k) => k !== f.key)); setPickerOpen(false); }}
                  >
                    <VisibilityOffOutlinedIcon sx={{ fontSize: 16 }} /> {f.label}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
