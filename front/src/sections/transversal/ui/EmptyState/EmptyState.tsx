import type { ReactNode } from 'react';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import s from './EmptyState.module.css';

interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  /** Versión compacta (dentro de tarjetas o modales). */
  compact?: boolean;
}

/** Estado vacío estándar: ícono en círculo, título, descripción y acción opcional. */
export default function EmptyState({ title, description, icon, action, compact }: EmptyStateProps) {
  return (
    <div className={`${s.empty} ${compact ? s.compact : ''}`}>
      <span className={s.icon} aria-hidden="true">{icon ?? <InboxOutlinedIcon />}</span>
      <p className={s.title}>{title}</p>
      {description && <p className={s.description}>{description}</p>}
      {action && <div className={s.action}>{action}</div>}
    </div>
  );
}
