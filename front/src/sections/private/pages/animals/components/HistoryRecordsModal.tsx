import { useEffect, useState, type ReactNode } from 'react';
import a from '../Animals.module.css';
import s from './PetHealth.module.css';
import CenterModal from '../../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../../transversal/ui/Alert/Alert';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import AddIcon from '@mui/icons-material/Add';
import { useCallApi } from '../../../../../hooks/useCallApi';
import { apiErrorMessage } from '../../../../../utils/apiError';
import { todayIso } from '../../../../../utils/date';

/** Definición de un campo del formulario (todos se manejan como texto) */
export interface RecordField {
  key: string;
  label: string;
  type: 'text' | 'date' | 'select' | 'textarea';
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  options?: { value: string; label: string }[];
  /** Ocupa las dos columnas del formulario */
  full?: boolean;
  /** Valor inicial al crear */
  initial?: () => string;
}

export interface RecordColumn<T> {
  header: string;
  render: (item: T) => ReactNode;
}

interface Props<T extends { id: number }> {
  open: boolean;
  petId: number;
  title: string;            // 'Enfermedades'
  singular: string;         // 'enfermedad'
  /** Segmento de la API: pets/:petId/<resource> */
  resource: 'diseases' | 'allergies' | 'surgeries';
  items: T[];
  fields: RecordField[];
  columns: RecordColumn<T>[];
  /** Valores del formulario a partir de un registro (para editar) */
  toForm: (item: T) => Record<string, string>;
  /** Texto que identifica al registro en la confirmación de borrado */
  describe: (item: T) => string;
  hint?: string;
  onClose: () => void;
  onChanged: () => void;
}

type View<T> = { mode: 'list' } | { mode: 'form'; editing: T | null } | { mode: 'delete'; item: T };

/**
 * Modal CRUD para los antecedentes de la mascota (enfermedades, alergias, cirugías).
 * Los textos vacíos se envían como null; las fechas no pueden ser futuras.
 */
export default function HistoryRecordsModal<T extends { id: number }>({
  open, petId, title, singular, resource, items, fields, columns, toForm, describe, hint, onClose, onChanged,
}: Props<T>) {
  const { fetcher } = useCallApi();
  const [view, setView] = useState<View<T>>({ mode: 'list' });
  const [form, setForm] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const reset = () => { setView({ mode: 'list' }); setError(''); };
    reset();
  }, [open]);

  const openForm = (editing: T | null) => {
    setForm(editing ? toForm(editing) : Object.fromEntries(fields.map((f) => [f.key, f.initial?.() ?? ''])));
    setErrors({});
    setError('');
    setView({ mode: 'form', editing });
  };

  const set = (key: string, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: '' }));
  };

  const validate = (): Record<string, string> => {
    const found: Record<string, string> = {};
    for (const f of fields) {
      const v = (form[f.key] ?? '').trim();
      if (f.required && !v) found[f.key] = 'Campo obligatorio';
      else if (f.type === 'date' && v && v > todayIso()) found[f.key] = 'No puede ser una fecha futura';
    }
    return found;
  };

  const handleSave = async () => {
    if (view.mode !== 'form') return;
    const found = validate();
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    const body = Object.fromEntries(fields.map((f) => {
      const v = (form[f.key] ?? '').trim();
      return [f.key, v === '' ? null : v];
    }));
    const editing = view.editing;

    setSaving(true);
    setError('');
    try {
      await fetcher<T>({
        clientType: 'InitiumSaaS-Private',
        path: editing ? `pets/${petId}/${resource}/${editing.id}` : `pets/${petId}/${resource}`,
        method: editing ? 'PUT' : 'POST',
        body,
      });
      onChanged();
      setView({ mode: 'list' });
    } catch (err) {
      setError(apiErrorMessage(err, `No se pudo guardar la ${singular}`));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (view.mode !== 'delete') return;
    setSaving(true);
    setError('');
    try {
      await fetcher<{ message: string }>({
        clientType: 'InitiumSaaS-Private',
        path: `pets/${petId}/${resource}/${view.item.id}`,
        method: 'DELETE',
      });
      onChanged();
      setView({ mode: 'list' });
    } catch (err) {
      setError(apiErrorMessage(err, `No se pudo eliminar la ${singular}`));
    } finally {
      setSaving(false);
    }
  };

  const modalTitle =
    view.mode === 'form' ? `${view.editing ? 'Editar' : 'Registrar'} ${singular}`
      : view.mode === 'delete' ? `Eliminar ${singular}`
      : title;

  return (
    <CenterModal open={open} onClose={onClose} title={modalTitle} width="760px">
      {error && <AlertInitium variant="error" message={error} />}

      {view.mode === 'list' && (
        <div className={s.section}>
          <div className={s.toolbar}>
            <p className={s.hint}>{hint ?? `Historial de ${title.toLowerCase()}.`}</p>
            <ButtonInitium size="sm" startIcon={<AddIcon fontSize="small" />} onClick={() => openForm(null)}>
              Registrar {singular}
            </ButtonInitium>
          </div>

          {items.length === 0 ? (
            <div className={a.empty}>Sin {title.toLowerCase()} registradas.</div>
          ) : (
            <div className={s.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>{columns.map((c) => <th key={c.header}>{c.header}</th>)}<th /></tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      {columns.map((c) => <td key={c.header}>{c.render(item)}</td>)}
                      <td className={s.actionsCell}>
                        <button className={s.iconBtn} title="Editar" aria-label={`Editar ${singular}`}
                          onClick={() => openForm(item)}>
                          <EditOutlinedIcon fontSize="small" />
                        </button>
                        <button className={`${s.iconBtn} ${s.iconBtnDanger}`} title="Eliminar"
                          aria-label={`Eliminar ${singular}`}
                          onClick={() => { setError(''); setView({ mode: 'delete', item }); }}>
                          <DeleteOutlinedIcon fontSize="small" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {view.mode === 'form' && (
        <div className={s.form}>
          <div className={s.formGrid}>
            {fields.map((f) => {
              const cls = `${f.type === 'textarea' ? a.textarea : f.type === 'select' ? a.select : a.input}${errors[f.key] ? ` ${s.inputError}` : ''}`;
              const value = form[f.key] ?? '';
              return (
                <div key={f.key} className={`${s.field} ${f.full || f.type === 'textarea' ? s.fieldFull : ''}`}>
                  <label className={s.label}>{f.label}{f.required && ' *'}</label>
                  {f.type === 'textarea' ? (
                    <textarea className={cls} rows={3} value={value} maxLength={f.maxLength}
                      placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
                  ) : f.type === 'select' ? (
                    <select className={cls} value={value} onChange={(e) => set(f.key, e.target.value)}>
                      {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : (
                    <input className={cls} type={f.type} value={value} maxLength={f.maxLength}
                      max={f.type === 'date' ? todayIso() : undefined} placeholder={f.placeholder}
                      onChange={(e) => set(f.key, e.target.value)} />
                  )}
                  {errors[f.key] && <span className={s.fieldError}>{errors[f.key]}</span>}
                </div>
              );
            })}
          </div>
          <div className={a.modalActions}>
            <ButtonInitium variant="outlined" size="sm" onClick={() => setView({ mode: 'list' })} disabled={saving}>
              Volver
            </ButtonInitium>
            <ButtonInitium size="sm" onClick={handleSave} loading={saving}>
              {view.editing ? 'Guardar cambios' : `Registrar ${singular}`}
            </ButtonInitium>
          </div>
        </div>
      )}

      {view.mode === 'delete' && (
        <div className={s.confirm}>
          <p>¿Eliminar <strong>{describe(view.item)}</strong>? Esta acción no se puede deshacer.</p>
          <div className={a.modalActions}>
            <ButtonInitium variant="outlined" size="sm" onClick={() => setView({ mode: 'list' })} disabled={saving}>
              Cancelar
            </ButtonInitium>
            <ButtonInitium size="sm" variant="danger" onClick={handleDelete} loading={saving}>
              Eliminar
            </ButtonInitium>
          </div>
        </div>
      )}
    </CenterModal>
  );
}
