import { useState } from 'react';
import s from './Clients.module.css';
import { useCallApi } from '../../../../hooks/useCallApi';
import Spinner from '../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import CenterModal from '../../../transversal/modal/central/CenterModal';
import { formatRut, validateRut } from '../../../../utils/rut';
import ClientProfile from './ClientProfile';
import PageHeader from '../../../transversal/ui/PageHeader/PageHeader';
import EmptyState from '../../../transversal/ui/EmptyState/EmptyState';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import SearchIcon from '@mui/icons-material/Search';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import CloseIcon from '@mui/icons-material/Close';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

export interface ClientItem {
  id: number;
  firstName: string;
  lastName: string | null;
  email: string | null;
  rut: string | null;
  phone: string | null;
  address: string | null;
  createdAt: string;
}

interface ClientForm {
  firstName: string;
  lastName: string;
  email: string;
  rut: string;
  phone: string;
  address: string;
}

const emptyForm: ClientForm = {
  firstName: '',
  lastName: '',
  email: '',
  rut: '',
  phone: '',
  address: '',
};

export const Clients = () => {
  const { fetcher } = useCallApi();

  const [clients, setClients] = useState<ClientItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [lastSearch, setLastSearch] = useState('');

  const [clientSelected, setClientSelected] = useState<ClientItem | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ClientForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadClients = (term: string) => {
    setIsLoading(true);
    setHasSearched(true);
    setLastSearch(term.trim());
    const query = term.trim() ? `?search=${encodeURIComponent(term.trim())}` : '';
    fetcher<ClientItem[]>({
      clientType: 'InitiumSaaS-Private',
      path: `clients${query}`,
      method: 'GET',
    })
      .then((data) => setClients(data ?? []))
      .catch(() => setClients([]))
      .finally(() => setIsLoading(false));
  };

  // No se permite buscar con el campo vacío (o solo espacios)
  const canSearch = search.trim().length > 0;

  const handleSearch = () => {
    if (!canSearch || isLoading) return;
    loadClients(search);
  };

  const openCreate = () => {
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const handleCreate = async () => {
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
        path: 'clients',
        method: 'POST',
        body,
      });
      setModalOpen(false);
      if (hasSearched) loadClients(lastSearch);
    } catch {
      setError('No se pudo guardar el cliente');
    }
    setSaving(false);
  };

  // Refleja en la lista los cambios hechos desde el perfil
  const handleClientUpdated = (updated: ClientItem) => {
    setClientSelected(updated);
    setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const fullName = (c: ClientItem) => `${c.firstName} ${c.lastName ?? ''}`.trim();
  const initials = (c: ClientItem) => `${c.firstName.charAt(0)}${(c.lastName ?? '').charAt(0)}`.toUpperCase();

  if (clientSelected) {
    return (
      <ClientProfile
        client={clientSelected}
        onBack={() => setClientSelected(null)}
        onUpdated={handleClientUpdated}
      />
    );
  }

  return (
    <div className={s.page}>
      <PageHeader
        icon={<PeopleAltOutlinedIcon />}
        title="Clientes"
        subtitle="Busca, crea y administra los tutores de tu empresa."
        actions={<ButtonInitium onClick={openCreate} startIcon={<PersonAddAltOutlinedIcon fontSize="small" />}>Nuevo cliente</ButtonInitium>}
      />

      <div className={s.searchCard}>
        <div className={s.searchBox}>
          <SearchIcon className={s.searchIcon} />
          <input
            className={s.searchInput}
            placeholder="Buscar por nombre, email o RUT…"
            value={search}
            autoFocus
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
          />
          {search && (
            <button className={s.clear} onClick={() => setSearch("")} aria-label="Limpiar búsqueda">
              <CloseIcon fontSize="small" />
            </button>
          )}
        </div>
        <ButtonInitium onClick={handleSearch} loading={isLoading} disabled={!canSearch}>
          Buscar
        </ButtonInitium>
      </div>

      {isLoading ? (
        <Spinner size="md" isVisibleModule />
      ) : !hasSearched ? (
        <EmptyState
          icon={<SearchIcon />}
          title="Busca un cliente"
          description="Escribe un nombre, email o RUT. También puedes crear un cliente nuevo."
          action={<ButtonInitium variant="outlined" size="sm" onClick={openCreate}>Crear cliente</ButtonInitium>}
        />
      ) : clients.length === 0 ? (
        <EmptyState
          icon={<SearchOffIcon />}
          title="Sin resultados"
          description={<>No encontramos clientes para “{lastSearch}”.</>}
          action={<ButtonInitium variant="outlined" size="sm" onClick={openCreate}>Crear cliente</ButtonInitium>}
        />
      ) : (
        <>
          <p className={s.resultsInfo}>
            <b>{clients.length}</b> {clients.length === 1 ? "cliente encontrado" : "clientes encontrados"} para “{lastSearch}”
          </p>
          <div className={s.grid}>
            {clients.map((c) => (
              <button
                key={c.id}
                className={s.card}
                onClick={() => setClientSelected(c)}
                title="Ver perfil del cliente"
              >
                <span className={s.avatar}>{initials(c)}</span>
                <span className={s.cardInfo}>
                  <span className={s.cardName}>{fullName(c)}</span>
                  {c.rut && (
                    <span className={s.cardDetail}><BadgeOutlinedIcon sx={{ fontSize: 15 }} />{formatRut(c.rut)}</span>
                  )}
                  {c.email && (
                    <span className={s.cardDetail}><MailOutlineIcon sx={{ fontSize: 15 }} /><span className={s.ellipsis}>{c.email}</span></span>
                  )}
                  {c.phone && (
                    <span className={s.cardDetail}><PhoneOutlinedIcon sx={{ fontSize: 15 }} />{c.phone}</span>
                  )}
                </span>
                <ChevronRightIcon className={s.cardArrow} />
              </button>
            ))}
          </div>
        </>
      )}

      {/* Modal crear */}
      <CenterModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nuevo cliente"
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
            <ButtonInitium variant="outlined" size="sm" onClick={() => setModalOpen(false)}>
              Cancelar
            </ButtonInitium>
            <ButtonInitium
              size="sm"
              onClick={handleCreate}
              loading={saving}
              disabled={form.firstName.trim().length < 2}
            >
              Crear
            </ButtonInitium>
          </div>
        </div>
      </CenterModal>

    </div>
  );
};

export default Clients;
