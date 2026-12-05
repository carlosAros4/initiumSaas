import type { ReactNode } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import s from './PageHeader.module.css';

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Ícono de la página (MUI). Se muestra en una baldosa con el degradado de la marca. */
  icon?: ReactNode;
  /** Botones/acciones a la derecha. */
  actions?: ReactNode;
  /** Contenido extra bajo el título (etiquetas, filtros…). */
  children?: ReactNode;
  /** Si se entrega, muestra la miga "← {backLabel}". */
  onBack?: () => void;
  backLabel?: string;
}

/**
 * Encabezado estándar de las pantallas privadas: ícono, título, subtítulo y acciones.
 * Usa solo variables de la paleta (Diseño de Sitio).
 */
export default function PageHeader({ title, subtitle, icon, actions, children, onBack, backLabel = 'Volver' }: PageHeaderProps) {
  return (
    <header className={s.header}>
      {onBack && (
        <button type="button" className={s.back} onClick={onBack}>
          <ArrowBackIcon fontSize="small" /> {backLabel}
        </button>
      )}
      <div className={s.row}>
        {icon && <span className={s.icon} aria-hidden="true">{icon}</span>}
        <div className={s.text}>
          <h1 className={s.title}>{title}</h1>
          {subtitle && <p className={s.subtitle}>{subtitle}</p>}
        </div>
        {actions && <div className={s.actions}>{actions}</div>}
      </div>
      {children && <div className={s.extra}>{children}</div>}
    </header>
  );
}
