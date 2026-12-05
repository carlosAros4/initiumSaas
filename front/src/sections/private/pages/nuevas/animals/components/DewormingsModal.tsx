import { useEffect, useState } from 'react';
import a from '../Animals.module.css';
import s from './PetHealth.module.css';
import CenterModal from '../../../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../../../transversal/ui/Button/ButtonInitium';
import AlertInitium from '../../../../../transversal/ui/Alert/Alert';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import AddIcon from '@mui/icons-material/Add';
import { useCallApi } from '../../../../../../hooks/useCallApi';
import { apiErrorMessage } from '../../../../../../utils/apiError';
import { addMonths, formatDate, isDue, todayIso } from '../../../../../../utils/date';
import {
  DEWORMING_TYPE_LABEL,
  type DewormingType,
  type PetDeworming,
  type PetDewormingBody,
} from '../../../../../../types/pet';

interface DewormingsModalProps {
  open: boolean;
  petId: number;
  petName: string;
  /** Peso actual de la ficha, se propone por defecto al registrar */
  currentWeightKg: number | null;
  dewormings: PetDeworming[];
  /** Fecha de fallecimiento: si existe, no se permiten registros nuevos */
  deceasedAt: string | null;
  onClose: () => void;
  /** Se llama tras crear, editar o eliminar para recargar la lista */
  onChanged: () => void;
}

interface DewormingForm {
  product: string;
  type: DewormingType;
  dose: string;
  weightKg: string;
  appliedAt: string;
  nextDueAt: string;
  notes: string;
}

type FormErrors = Partial<Record<keyof DewormingForm, string>>;
type View = { mode: 'list' } | { mode: 'form'; editing: PetDeworming | null } | { mode: 'delete'; item: PetDeworming };

const emptyForm = (weightKg: number | null): DewormingForm => ({
  product: '',
  type: 'INTERNAL',
  dose: '',
  weightKg: weightKg != null ? String(weightKg) : '',
  appliedAt: todayIso(),
  nextDueAt: '',
  notes: '',
});

const toForm = (d: PetDeworming): DewormingForm => ({
  product: d.product,
  type: d.type,
  dose: d.dose ?? '',
  weightKg: d.weightKg != null ? String(d.weightKg) : '',
  appliedAt: d.appliedAt,
  nextDueAt: d.nextDueAt ?? '',
  notes: d.notes ?? '',
});

const orNull = (v: string) => (v.trim() === '' ? null : v.trim());

function validate(f: DewormingForm): FormErrors {
  const errors: FormErrors = {};
  if (!f.product.trim()) errors.product = 'El producto es obligatorio';
  if (!f.appliedAt) errors.appliedAt = 'La fecha es obligatoria';
  else if (f.appliedAt > todayIso()) errors.appliedAt = 'No puede ser una fecha futura';
  if (f.nextDueAt && f.appliedAt && f.nextDueAt < f.appliedAt) {
    errors.nextDueAt = 'Debe ser posterior a la aplicación';
  }
  if (f.weightKg && !(Number(f.weightKg) > 0)) errors.weightKg = 'Debe ser mayor a 0';
  return errors;
}

export default function DewormingsModal({
  open, petId, petName, currentWeightKg, dewormings, deceasedAt, onClose, onChanged,
}: DewormingsModalProps) {
  const { fetcher } = useCallApi();
  const [view, setView] = useState<View>({ mode: 'list' });
  const [form, setForm] = useState<DewormingForm>(() => emptyForm(currentWeightKg));
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Al abrir siempre parte en el listado
  useEffect(() => {
    if (!open) return;
    const reset = () => {
      setView({ mode: 'list' });
      setError('');
    };
    reset();
  }, [open]);

  const openForm = (editing: PetDeworming | null) => {
    setForm(editing ? toForm(editing) : emptyForm(currentWeightKg));
    setErrors({});
    setError('');
    setView({ mode: 'form', editing });
  };

  const backToList = () => {
    setError('');
    setView({ mode: 'list' });
  };

  const set = <K extends keyof DewormingForm>(key: K, value: DewormingForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const handleSave = async () => {
    if (view.mode !== 'form') return;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: PetDewormingBody = {
      product: form.product.trim(),
      type: form.type,
      dose: orNull(form.dose),
      weightKg: form.weightKg ? Number(form.weightKg) : null,
      appliedAt: form.appliedAt,
      nextDueAt: form.nextDueAt || null,
      notes: orNull(form.notes),
    };
    const editing = view.editing;

    setSaving(true);
    setError('');
    try {
      await fetcher<PetDeworming>({
        clientType: 'InitiumSaaS-Private',
        path: editing ? `pets/${petId}/dewormings/${editing.id}` : `pets/${petId}/dewormings`,
        method: editing ? 'PUT' : 'POST',
        body,
      });
      onChanged();
      setView({ mode: 'list' });
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo guardar la desparasitación'));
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
        path: `pets/${petId}/dewormings/${view.item.id}`,
        method: 'DELETE',
      });
      onChanged();
      setView({ mode: 'list' });
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo eliminar la desparasitación'));
    } finally {
      setSaving(false);
    }
  };

  const title =
    view.mode === 'form' ? (view.editing ? 'Editar desparasitación' : 'Registrar desparasitación')
      : view.mode === 'delete' ? 'Eliminar desparasitación'
      : `Desparasitación · ${petName}`;

  const inputCls = (key: keyof DewormingForm) => `${a.input}${errors[key] ? ` ${s.inputError}` : ''}`;
  const fieldError = (key: keyof DewormingForm) =>
    errors[key] ? <span className={s.fieldError}>{errors[key]}</span> : null;

  return (
    <CenterModal open={open} onClose={onClose} title={title} width="760px">
      {error && <AlertInitium variant="error" message={error} />}

      {view.mode === 'list' && (
        <div className={s.section}>
          <div className={s.toolbar}>
            <p className={s.hint}>
              {deceasedAt
                ? 'Mascota fallecida: no se pueden registrar nuevas desparasitaciones.'
                : 'Historial de desparasitaciones internas y externas.'}
            </p>
            {!deceasedAt && (
              <ButtonInitium size="sm" startIcon={<AddIcon fontSize="small" />} onClick={() => openForm(null)}>
                Registrar desparasitación
              </ButtonInitium>
            )}
          </div>

          {dewormings.length === 0 ? (
            <div className={a.empty}>Sin desparasitaciones registradas.</div>
          ) : (
            <div className={s.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr><th>Producto</th><th>Tipo</th><th>Aplicada</th><th>Próxima</th><th>Registrada por</th><th /></tr>
                </thead>
                <tbody>
                  {dewormings.map((d) => (
                    <tr key={d.id}>
                      <td>
                        {d.product}
                        {(d.dose || d.weightKg != null) && (
                          <div className={s.muted}>
                            {[d.dose, d.weightKg != null ? `${d.weightKg} kg` : null].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </td>
                      <td><span className={a.chip}>{DEWORMING_TYPE_LABEL[d.type]}</span></td>
                      <td>{formatDate(d.appliedAt)}</td>
                      <td>
                        {formatDate(d.nextDueAt)}
                        {!deceasedAt && isDue(d.nextDueAt) && <span className={s.due}>Vencida</span>}
                      </td>
                      <td>
                        {d.vetName ?? '—'}
                        {d.branchName && <div className={s.muted}>{d.branchName}</div>}
                      </td>
                      <td className={s.actionsCell}>
                        <button className={s.iconBtn} title="Editar" aria-label="Editar desparasitación"
                          onClick={() => openForm(d)}>
                          <EditOutlinedIcon fontSize="small" />
                        </button>
                        <button className={`${s.iconBtn} ${s.iconBtnDanger}`} title="Eliminar"
                          aria-label="Eliminar desparasitación"
                          onClick={() => { setError(''); setView({ mode: 'delete', item: d }); }}>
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
            <div className={s.field}>
              <label className={s.label}>Producto *</label>
              <input className={inputCls('product')} value={form.product} maxLength={150}
                placeholder="Milbemicina/Praziquantel, Fipronil…"
                onChange={(e) => set('product', e.target.value)} />
              {fieldError('product')}
            </div>
            <div className={s.field}>
              <label className={s.label}>Tipo *</label>
              <select className={a.input} value={form.type}
                onChange={(e) => set('type', e.target.value as DewormingType)}>
                <option value="INTERNAL">{DEWORMING_TYPE_LABEL.INTERNAL}</option>
                <option value="EXTERNAL">{DEWORMING_TYPE_LABEL.EXTERNAL}</option>
              </select>
            </div>
            <div className={s.field}>
              <label className={s.label}>Dosis</label>
              <input className={a.input} value={form.dose} maxLength={100} placeholder="1 comprimido, 1 pipeta…"
                onChange={(e) => set('dose', e.target.value)} />
            </div>
            <div className={s.field}>
              <label className={s.label}>Peso al aplicar (kg)</label>
              <input className={inputCls('weightKg')} type="number" min="0" step="0.1" value={form.weightKg}
                onChange={(e) => set('weightKg', e.target.value)} />
              {fieldError('weightKg')}
            </div>
            <div className={s.field}>
              <label className={s.label}>Fecha de aplicación *</label>
              <input className={inputCls('appliedAt')} type="date" max={todayIso()} value={form.appliedAt}
                onChange={(e) => set('appliedAt', e.target.value)} />
              {fieldError('appliedAt')}
            </div>
            <div className={s.field}>
              <label className={s.label}>Próxima dosis</label>
              <input className={inputCls('nextDueAt')} type="date" min={form.appliedAt || undefined}
                value={form.nextDueAt} onChange={(e) => set('nextDueAt', e.target.value)} />
              {fieldError('nextDueAt')}
              {form.appliedAt && (
                <span className={s.muted}>
                  Sugerir:{' '}
                  <button type="button" className={s.linkBtn}
                    onClick={() => set('nextDueAt', addMonths(form.appliedAt, 1))}>
                    en 1 mes
                  </button>
                  {' · '}
                  <button type="button" className={s.linkBtn}
                    onClick={() => set('nextDueAt', addMonths(form.appliedAt, 3))}>
                    en 3 meses
                  </button>
                </span>
              )}
            </div>
            <div className={`${s.field} ${s.fieldFull}`}>
              <label className={s.label}>Notas</label>
              <textarea className={a.textarea} rows={2} value={form.notes} maxLength={500}
                onChange={(e) => set('notes', e.target.value)} />
            </div>
          </div>
          {!view.editing && (
            <p className={s.hint}>La sucursal y el veterinario se registran con tu sesión actual.</p>
          )}
          <div className={a.modalActions}>
            <ButtonInitium variant="outlined" size="sm" onClick={backToList} disabled={saving}>
              Volver
            </ButtonInitium>
            <ButtonInitium size="sm" onClick={handleSave} loading={saving}>
              {view.editing ? 'Guardar cambios' : 'Registrar desparasitación'}
            </ButtonInitium>
          </div>
        </div>
      )}

      {view.mode === 'delete' && (
        <div className={s.confirm}>
          <p>
            ¿Eliminar la desparasitación con <strong>{view.item.product}</strong> del {formatDate(view.item.appliedAt)}?
            Esta acción no se puede deshacer.
          </p>
          <div className={a.modalActions}>
            <ButtonInitium variant="outlined" size="sm" onClick={backToList} disabled={saving}>
              Cancelar
            </ButtonInitium>
            <ButtonInitium size="sm" onClick={handleDelete} loading={saving}>
              Eliminar
            </ButtonInitium>
          </div>
        </div>
      )}
    </CenterModal>
  );
}
