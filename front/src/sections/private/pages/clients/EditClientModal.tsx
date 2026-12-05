import { useEffect, useState } from 'react';
import CenterModal from '../../../transversal/modal/central/CenterModal';
import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import { useCallApi } from '../../../../hooks/useCallApi';
import { formatRut, validateRut } from '../../../../utils/rut';
import type { ClientItem } from './Clients';
import s from './ClientProfile.module.css';

interface EditClientModalProps {
  open: boolean;
  client: ClientItem;
  onClose: () => void;
  onSaved: (updated: ClientItem) => void;
}

interface ClientForm {
  firstName: string;
  lastName: string;
  email: string;
  rut: string;
  phone: string;
  address: string;
}

export default function EditClientModal({ open, client, onClose, onSaved }: EditClientModalProps) {
  const { fetcher } = useCallApi();

  const [form, setForm] = useState<ClientForm>({
    firstName: client.firstName,
    lastName: client.lastName ?? '',
    email: client.email ?? '',
    rut: client.rut ? formatRut(client.rut) : '',
    phone: client.phone ?? '',
    address: client.address ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Resetea el form con los datos actuales cada vez que el modal se abre
  useEffect(() => {
    if (!open) return;
    const resetForm = () => {
      setForm({
        firstName: client.firstName,
        lastName: client.lastName ?? '',
        email: client.email ?? '',
        rut: client.rut ? formatRut(client.rut) : '',
        phone: client.phone ?? '',
        address: client.address ?? '',
      });
      setError('');
    };
    resetForm();
  }, [open, client]);

  const handleClose = () => {
    setError('');
    onClose();
  };

  const handleSave = async () => {
    if (form.firstName.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres');
      return;
    }
    if (form.rut.trim() && !validateRut(form.rut)) {
      setError('El RUT ingresado no es válido');
      return;
    }
    setSaving(true);
    setError('');

    const body = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim() || undefined,
      email: form.email.trim() || undefined,
      rut: form.rut.trim() || undefined,
      phone: form.phone.trim() || undefined,
      address: form.address.trim() || undefined,
    };

    try {
      await fetcher({
        clientType: 'InitiumSaaS-Private',
        path: `clients/${client.id}`,
        method: 'PUT',
        body,
      });
      onSaved({
        ...client,
        firstName: body.firstName,
        lastName: body.lastName ?? null,
        email: body.email ?? null,
        rut: body.rut ?? null,
        phone: body.phone ?? null,
        address: body.address ?? null,
      });
    } catch {
      setError('No se pudo guardar el cliente');
    }
    setSaving(false);
  };

  return (
    <CenterModal
      open={open}
      onClose={handleClose}
      title="Editar cliente"
    >
      <div className={s.form}>
        <div className={s.formRow}>
          <div className={s.formField}>
            <label className={s.label}>Nombre *</label>
            <input
              className={s.input}
              value={form.firstName}
              onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
              placeholder="Nombre"
            />
          </div>
          <div className={s.formField}>
            <label className={s.label}>Apellido</label>
            <input
              className={s.input}
              value={form.lastName}
              onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
              placeholder="Apellido"
            />
          </div>
        </div>

        <div className={s.formField}>
          <label className={s.label}>Email</label>
          <input
            className={s.input}
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="correo@ejemplo.com"
          />
        </div>

        <div className={s.formRow}>
          <div className={s.formField}>
            <label className={s.label}>RUT</label>
            <input
              className={s.input}
              value={form.rut}
              onChange={(e) => setForm((f) => ({ ...f, rut: formatRut(e.target.value) }))}
              placeholder="12.345.678-9"
            />
          </div>
          <div className={s.formField}>
            <label className={s.label}>Teléfono</label>
            <input
              className={s.input}
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="+56 9 1234 5678"
            />
          </div>
        </div>

        <div className={s.formField}>
          <label className={s.label}>Dirección</label>
          <input
            className={s.input}
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            placeholder="Dirección"
          />
        </div>

        {error && <p className={s.error}>{error}</p>}

        <div className={s.modalActions}>
          <ButtonInitium variant="outlined" size="sm" onClick={handleClose}>
            Cancelar
          </ButtonInitium>
          <ButtonInitium
            size="sm"
            onClick={handleSave}
            loading={saving}
            disabled={form.firstName.trim().length < 2}
          >
            Actualizar
          </ButtonInitium>
        </div>
      </div>
    </CenterModal>
  );
}
