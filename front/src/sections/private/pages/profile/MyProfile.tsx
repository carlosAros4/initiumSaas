import { useMemo, useState } from 'react';
import s from './MyProfile.module.css';
import {
  ProfileShell, ProfileAction, ProfileIdentity, ProfileWidget, ProfileInfoCard, profileStyles as p,
  type ProfileField,
} from '../../../transversal/ui/Profile';
import EmptyState from '../../../transversal/ui/EmptyState/EmptyState';
import { useSession } from '../../../../hooks/useSession';
import { useAuth } from '../../../../context/login/AuthContext';
import type { PageTree } from '../../../../types/page-tree';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import StarIcon from '@mui/icons-material/Star';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import CheckIcon from '@mui/icons-material/Check';
import LogoutIcon from '@mui/icons-material/Logout';

type Tab = 'general' | 'workplaces' | 'access';

/** Mapa access_key → nombre de la página (desde el árbol del menú) */
const pageNamesByRule = (nodes: PageTree[] | null, acc: Record<string, string> = {}) => {
  nodes?.forEach((n) => {
    if (n.accessRule && n.name) acc[n.accessRule] = n.name;
    pageNamesByRule(n.children, acc);
  });
  return acc;
};

/** Página "Mi perfil": datos del usuario en sesión, sus empresas, sucursales y permisos. */
export default function MyProfile() {
  const { cliente, companies, companySelect, branches, branchSelect, accessRules, pageTree } = useSession();
  const { logout } = useAuth();
  const [tab, setTab] = useState<Tab>('general');

  const firstName = cliente?.firstName ?? '';
  const lastName = cliente?.lastName ?? '';
  const fullName = `${firstName} ${lastName}`.trim() || 'Usuario';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'U';

  // Permisos agrupados por página (prefijo antes del primer punto)
  const accessGroups = useMemo(() => {
    const names = pageNamesByRule(pageTree);
    const groups = new Map<string, string[]>();
    (accessRules ?? []).forEach((rule) => {
      const root = rule.split('.')[0];
      groups.set(root, [...(groups.get(root) ?? []), rule]);
    });
    return [...groups.entries()]
      .map(([root, rules]) => ({ root, name: names[root] ?? root, rules: rules.filter((r) => r !== root).sort() }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [accessRules, pageTree]);

  const fields: ProfileField[] = [
    { key: 'firstName', label: 'Nombre', value: firstName },
    { key: 'lastName', label: 'Apellido', value: lastName },
    { key: 'rut', label: 'RUT', value: cliente?.rut ? `${cliente.rut}-${cliente.dv}` : null },
    { key: 'email', label: 'Correo electrónico', value: cliente?.email },
    {
      key: 'verified', label: 'Verificación de cuenta',
      value: cliente ? (cliente.verified ? 'Cuenta verificada' : 'Pendiente de verificación') : null,
    },
    { key: 'userId', label: 'ID de usuario', value: cliente?.userId != null ? `#${cliente.userId}` : null },
  ];

  const workFields: ProfileField[] = [
    { key: 'company', label: 'Empresa', value: companySelect?.name },
    { key: 'companyRut', label: 'RUT de la empresa', value: companySelect ? `${companySelect.rut}-${companySelect.dv}` : null },
    { key: 'branch', label: 'Sucursal actual', value: branchSelect?.name },
    { key: 'branchAddress', label: 'Dirección de la sucursal', value: branchSelect?.address },
    { key: 'branchPhone', label: 'Teléfono de la sucursal', value: branchSelect?.phone },
  ];

  return (
    <ProfileShell<Tab>
      title={fullName}
      subtitle={cliente?.email}
      actions={<ProfileAction label="Cerrar sesión" icon={<LogoutIcon />} onClick={logout} />}
      tabs={[
        { key: 'general', label: 'General' },
        { key: 'workplaces', label: 'Empresas y sucursales', badge: companies?.length || undefined },
        { key: 'access', label: 'Mis accesos', badge: accessRules?.length || undefined },
      ]}
      activeTab={tab}
      onTabChange={setTab}
    >
      {tab === 'general' && (
        <div className={p.grid}>
          <div className={p.column}>
            <ProfileIdentity
              role={cliente?.verified ? 'Usuario verificado' : 'Usuario'}
              status={cliente?.blocked ? { label: 'Bloqueado', tone: 'danger' } : { label: 'En línea', tone: 'online' }}
              initials={initials}
            >
              <span className={p.identityName}>{fullName}</span>
              {companySelect?.name && <span className={p.identityMeta}>{companySelect.name}</span>}
            </ProfileIdentity>

            <ProfileWidget title="Mi actividad">
              <div className={p.statRow}>
                <div className={p.stat}><span className={p.statValue}>{companies?.length ?? 0}</span><span className={p.statLabel}>Empresas</span></div>
                <div className={p.stat}><span className={p.statValue}>{branches?.length ?? 0}</span><span className={p.statLabel}>Sucursales</span></div>
                <div className={p.stat}><span className={p.statValue}>{accessRules?.length ?? 0}</span><span className={p.statLabel}>Permisos</span></div>
              </div>
            </ProfileWidget>
          </div>

          <div className={p.column}>
            <ProfileInfoCard title="Información personal" fields={fields} storageKey="user" defaultHidden={['userId']} />
            <ProfileInfoCard title="Lugar de trabajo" fields={workFields} storageKey="user-work" defaultHidden={['companyRut', 'branchPhone']} />
          </div>
        </div>
      )}

      {tab === 'workplaces' && (
        <div className={s.twoCols}>
          <ProfileWidget title="Empresas">
            {!companies?.length ? <EmptyState compact icon={<BusinessOutlinedIcon />} title="Sin empresas" /> : (
              <div className={p.list}>
                {companies.map((c) => (
                  <div key={c.tenant_id} className={p.listItem}>
                    <span className={p.listIcon}>
                      {c.logo ? <img src={c.logo} alt="" className={s.logo} /> : <BusinessOutlinedIcon />}
                    </span>
                    <span className={p.listText}>
                      <span className={p.listTitle}>{c.name}</span>
                      <span className={p.listSub}>{c.rut}-{c.dv}</span>
                    </span>
                    {c.favorite && <StarIcon className={s.star} titleAccess="Favorita" />}
                    {c.blocked && <span className={`${s.tag} ${s.tagDanger}`}><LockOutlinedIcon sx={{ fontSize: 13 }} />Bloqueada</span>}
                    {companySelect?.id === c.id && <span className={`${s.tag} ${s.tagOn}`}><CheckIcon sx={{ fontSize: 13 }} />Actual</span>}
                  </div>
                ))}
              </div>
            )}
          </ProfileWidget>

          <ProfileWidget title={<>Sucursales de {companySelect?.name ?? 'la empresa'}</>}>
            {!branches?.length ? <EmptyState compact icon={<StorefrontOutlinedIcon />} title="Sin sucursales" /> : (
              <div className={p.list}>
                {branches.map((b) => (
                  <div key={b.id} className={p.listItem}>
                    <span className={p.listIcon}><StorefrontOutlinedIcon /></span>
                    <span className={p.listText}>
                      <span className={p.listTitle}>{b.name}{b.is_main && <span className={s.main}>Principal</span>}</span>
                      <span className={p.listSub}>
                        {b.address ? <><PlaceOutlinedIcon sx={{ fontSize: 13, verticalAlign: '-2px' }} /> {b.address}</> : 'Sin dirección'}
                      </span>
                    </span>
                    {b.favorite && <StarIcon className={s.star} titleAccess="Favorita" />}
                    {branchSelect?.id === b.id && <span className={`${s.tag} ${s.tagOn}`}><CheckIcon sx={{ fontSize: 13 }} />Actual</span>}
                  </div>
                ))}
              </div>
            )}
          </ProfileWidget>
        </div>
      )}

      {tab === 'access' && (
        <ProfileWidget title="Permisos en la sucursal actual">
          <p className={s.hint}>
            Estos son los accesos que te dan tus perfiles en <b>{branchSelect?.name ?? 'esta sucursal'}</b>.
            Si necesitas otro, pídeselo al administrador de la empresa.
          </p>
          {accessGroups.length === 0 ? (
            <EmptyState compact icon={<VerifiedUserOutlinedIcon />} title="No tienes permisos asignados" />
          ) : (
            <div className={s.accessGrid}>
              {accessGroups.map((g) => (
                <div key={g.root} className={s.accessCard}>
                  <span className={s.accessTitle}><VerifiedUserOutlinedIcon sx={{ fontSize: 17 }} />{g.name}</span>
                  {g.rules.length > 0 ? (
                    <div className={s.accessRules}>
                      {g.rules.map((r) => <code key={r} className={s.rule}>{r}</code>)}
                    </div>
                  ) : (
                    <span className={s.accessOnly}>Acceso a la página</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </ProfileWidget>
      )}
    </ProfileShell>
  );
}
