import type { ReactNode } from 'react';
import s from './Profile.module.css';

export type ProfileStatusTone = 'online' | 'warning' | 'offline' | 'danger';

interface ProfileIdentityProps {
  /** Texto de la cinta superior izquierda (ej. "Administrador", "Cliente"). */
  role?: ReactNode;
  /** Estado superior derecho con punto de color (ej. "En línea"). */
  status?: { label: ReactNode; tone: ProfileStatusTone };
  /** Imagen; si no hay, se muestran las iniciales o el emoji. */
  photoUrl?: string | null;
  initials?: string;
  emoji?: string;
  /** Contenido bajo la foto (nombre, datos breves, acciones). */
  children?: ReactNode;
}

/** Tarjeta de identidad: cinta de rol, estado y foto circular grande. */
export default function ProfileIdentity({ role, status, photoUrl, initials, emoji, children }: ProfileIdentityProps) {
  return (
    <section className={`${s.card} ${s.identity}`}>
      {role && <span className={s.ribbon}>{role}</span>}
      {status && (
        <span className={`${s.status} ${s[`status_${status.tone}`]}`}>
          <i /> {status.label}
        </span>
      )}
      <div className={s.photo}>
        {photoUrl
          ? <img src={photoUrl} alt="" />
          : <span className={emoji ? s.photoEmoji : s.photoInitials}>{emoji ?? initials ?? '?'}</span>}
      </div>
      {children && <div className={s.identityBody}>{children}</div>}
    </section>
  );
}

interface ProfileWidgetProps {
  title?: ReactNode;
  /** Acción a la derecha del título (ej. enlace "ver todo"). */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Tarjeta blanca genérica para la columna del perfil. */
export function ProfileWidget({ title, aside, children, className }: ProfileWidgetProps) {
  return (
    <section className={`${s.card} ${className ?? ''}`}>
      {(title || aside) && (
        <header className={s.cardHead}>
          {title && <h2 className={s.cardTitle}>{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}
