import type { ReactNode } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import s from './Profile.module.css';

export interface ProfileTab<K extends string> {
  key: K;
  label: ReactNode;
  /** Burbuja sobre la pestaña (ej. contador o porcentaje). */
  badge?: ReactNode;
}

interface ProfileShellProps<K extends string> {
  /** Nombre grande sobre el fondo con degradado. */
  title: ReactNode;
  subtitle?: ReactNode;
  /** Botones translúcidos a la derecha (usar <ProfileAction />). */
  actions?: ReactNode;
  tabs: ProfileTab<K>[];
  activeTab: K;
  onTabChange: (key: K) => void;
  onBack?: () => void;
  backLabel?: string;
  children: ReactNode;
}

/**
 * Estructura de perfil (cliente / usuario): fondo con degradado de la marca,
 * nombre y acciones arriba, barra de pestañas en tarjeta y contenido debajo.
 */
export default function ProfileShell<K extends string>({
  title, subtitle, actions, tabs, activeTab, onTabChange, onBack, backLabel = 'Volver', children,
}: ProfileShellProps<K>) {
  return (
    <div className={s.shell}>
      <div className={s.backdrop} aria-hidden="true" />
      <div className={s.inner}>

      <div className={s.top}>
        <div className={s.topText}>
          {onBack && (
            <button type="button" className={s.back} onClick={onBack}>
              <ArrowBackIcon sx={{ fontSize: 16 }} /> {backLabel}
            </button>
          )}
          <h1 className={s.title}>{title}</h1>
          {subtitle && <p className={s.subtitle}>{subtitle}</p>}
        </div>
        {actions && <div className={s.actions}>{actions}</div>}
      </div>

      <nav className={s.tabsCard} role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={activeTab === t.key}
            className={`${s.tab} ${activeTab === t.key ? s.tabOn : ''}`}
            onClick={() => onTabChange(t.key)}
          >
            {t.label}
            {t.badge !== undefined && <span className={s.tabBadge}>{t.badge}</span>}
          </button>
        ))}
      </nav>

      <div className={s.body} key={activeTab}>{children}</div>
      </div>
    </div>
  );
}

interface ProfileActionProps {
  label: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  title?: string;
}

/** Botón translúcido para la cabecera del perfil (estilo "vidrio"). */
export function ProfileAction({ label, icon, onClick, href, disabled, title }: ProfileActionProps) {
  if (href && !disabled) {
    return (
      <a className={s.action} href={href} target="_blank" rel="noreferrer" title={title}>
        {icon}{label}
      </a>
    );
  }
  return (
    <button type="button" className={s.action} onClick={onClick} disabled={disabled} title={title}>
      {icon}{label}
    </button>
  );
}
