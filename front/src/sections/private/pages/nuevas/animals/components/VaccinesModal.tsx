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
import type { PetVaccine, PetVaccineBody } from '../../../../../../types/pet';

interface VaccinesModalProps {
  open: boolean;
  petId: number;
  petName: string;
  vaccines: PetVaccine[];
  /** Fecha de fallecimiento: si existe, no se permiten registros nuevos */
  deceasedAt: string | null;
  onClose: () => void;
  /** Se llama tras crear, editar o eliminar para recargar la lista */
  onChanged: () => void;
}

interface VaccineForm {
  name: string;
  appliedAt: string;
  nextDueAt: string;
  lot: string;
  laboratory: string;
  notes: string;
}

type FormErrors = Partial<Record<keyof VaccineForm, string>>;
type View = { mode: 'list' } | { mode: 'form'; editing: PetVaccine | null } | { mode: 'delete'; item: PetVaccine };

const emptyForm = (): VaccineForm => ({
  name: '', appliedAt: todayIso(), nextDueAt: '', lot: '', laboratory: '', notes: '',
});

const toForm = (v: PetVaccine): VaccineForm => ({
  name: v.name,
  appliedAt: v.appliedAt,
  nextDueAt: v.nextDueAt ?? '',
  lot: v.lot ?? '',
  laboratory: v.laboratory ?? '',
  notes: v.notes ?? '',
});

const orNull = (v: string) => (v.trim() === '' ? null : v.trim());

function validate(f: VaccineForm): FormErrors {
  const errors: FormErrors = {};
  if (!f.name.trim()) errors.name = 'El nombre es obligatorio';
  if (!f.appliedAt) errors.appliedAt = 'La fecha es obligatoria';
  else if (f.appliedAt > todayIso()) errors.appliedAt = 'No puede ser una fecha futura';
  if (f.nextDueAt && f.appliedAt && f.nextDueAt < f.appliedAt) {
    errors.nextDueAt = 'Debe ser posterior a la aplicación';
  }
  return errors;
}

export default function VaccinesModal({
  open, petId, petName, vaccines, deceasedAt, onClose, onChanged,
}: VaccinesModalProps) {
  const { fetcher } = useCallApi();
  const [view, setView] = useState<View>({ mode: 'list' });
  const [form, setForm] = useState<VaccineForm>(emptyForm);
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

  const openForm = (editing: PetVaccine | null) => {
    setForm(editing ? toForm(editing) : emptyForm());
    setErrors({});
    setError('');
    setView({ mode: 'form', editing });
  };

  const backToList = () => {
    setError('');
    setView({ mode: 'list' });
  };

  const set = <K extends keyof VaccineForm>(key: K, value: VaccineForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const handleSave = async () => {
    if (view.mode !== 'form') return;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: PetVaccineBody = {
      name: form.name.trim(),
      appliedAt: form.appliedAt,
      nextDueAt: form.nextDueAt || null,
      lot: orNull(form.lot),
      laboratory: orNull(form.laboratory),
      notes: orNull(form.notes),
    };
    const editing = view.editing;

    setSaving(true);
    setError('');
    try {
      await fetcher<PetVaccine>({
        clientType: 'InitiumSaaS-Private',
        path: editing ? `pets/${petId}/vaccines/${editing.id}` : `pets/${petId}/vaccines`,
        method: editing ? 'PUT' : 'POST',
        body,
      });
      onChanged();
      setView({ mode: 'list' });
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo guardar la vacuna'));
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
        path: `pets/${petId}/vaccines/${view.item.id}`,
        method: 'DELETE',
      });
      onChanged();
      setView({ mode: 'list' });
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo eliminar la vacuna'));
    } finally {
      setSaving(false);
    }
  };

  const title =
    view.mode === 'form' ? (view.editing ? 'Editar vacuna' : 'Registrar vacuna')
      : view.mode === 'delete' ? 'Eliminar vacuna'
      : `Vacunas · ${petName}`;

  const inputCls = (key: keyof VaccineForm) => `${a.input}${errors[key] ? ` ${s.inputError}` : ''}`;
  const fieldError = (key: keyof VaccineForm) =>
    errors[key] ? <span className={s.fieldError}>{errors[key]}</span> : null;

  return (
    <CenterModal open={open} onClose={onClose} title={title} width="760px">
      {error && <AlertInitium variant="error" message={error} />}

      {view.mode === 'list' && (
        <div className={s.section}>
          <div className={s.toolbar}>
            <p className={s.hint}>
              {deceasedAt ? 'Mascota fallecida: no se pueden registrar nuevas vacunas.' : 'Historial de vacunas aplicadas.'}
            </p>
            {!deceasedAt && (
              <ButtonInitium size="sm" startIcon={<AddIcon fontSize="small" />} onClick={() => openForm(null)}>
                Registrar vacuna
              </ButtonInitium>
            )}
          </div>

          {vaccines.length === 0 ? (
            <div className={a.empty}>Sin vacunas registradas.</div>
          ) : (
            <div className={s.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr><th>Vacuna</th><th>Aplicada</th><th>Próxima</th><th>Lote</th><th>Registrada por</th><th /></tr>
                </thead>
                <tbody>
                  {vaccines.map((v) => (
                    <tr key={v.id}>
                      <td>
                        {v.name}
                        {v.laboratory && <div className={s.muted}>{v.laboratory}</div>}
                      </td>
                      <td>{formatDate(v.appliedAt)}</td>
                      <td>
                        {formatDate(v.nextDueAt)}
                        {!deceasedAt && isDue(v.nextDueAt) && <span className={s.due}>Vencida</span>}
                      </td>
                      <td>{v.lot ?? '—'}</td>
                      <td>
                        {v.vetName ?? '—'}
                        {v.branchName && <div className={s.muted}>{v.branchName}</div>}
                      </td>
                      <td className={s.actionsCell}>
                        <button className={s.iconBtn} title="Editar" aria-label="Editar vacuna"
                          onClick={() => openForm(v)}>
                          <EditOutlinedIcon fontSize="small" />
                        </button>
                        <button className={`${s.iconBtn} ${s.iconBtnDanger}`} title="Eliminar"
                          aria-label="Eliminar vacuna" onClick={() => { setError(''); setView({ mode: 'delete', item: v }); }}>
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
            <div className={`${s.field} ${s.fieldFull}`}>
              <label className={s.label}>Vacuna *</label>
              <input className={inputCls('name')} value={form.name} maxLength={150}
                placeholder="Óctuple, Antirrábica, Triple felina…"
                onChange={(e) => set('name', e.target.value)} />
              {fieldError('name')}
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
                    onClick={() => set('nextDueAt', addMonths(form.appliedAt, 12))}>
                    en 1 año
                  </button>
                  {' · '}
                  <button type="button" className={s.linkBtn}
                    onClick={() => set('nextDueAt', addMonths(form.appliedAt, 1))}>
                    en 1 mes
                  </button>
                </span>
              )}
            </div>
            <div className={s.field}>
              <label className={s.label}>Lote</label>
              <input className={a.input} value={form.lot} maxLength={50}
                onChange={(e) => set('lot', e.target.value)} />
            </div>
            <div className={s.field}>
              <label className={s.label}>Laboratorio</label>
              <input className={a.input} value={form.laboratory} maxLength={100}
                onChange={(e) => set('laboratory', e.target.value)} />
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
              {view.editing ? 'Guardar cambios' : 'Registrar vacuna'}
            </ButtonInitium>
          </div>
        </div>
      )}

      {view.mode === 'delete' && (
        <div className={s.confirm}>
          <p>
            ¿Eliminar la vacuna <strong>{view.item.name}</strong> aplicada el {formatDate(view.item.appliedAt)}?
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
