import type { ReactNode } from 'react';
import s from './Badge.module.css';

export type BadgeVariant =
  | 'default'
  | 'critical'
  | 'danger'
  | 'warning'
  | 'stable'
  | 'success'
  | 'info'
  | 'active'
  | 'done'
  | 'mock'
  | 'primary';

interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;       // muestra el puntito de estado (útil en whiteboard)
  children: ReactNode;
}

export default function Badge({ variant = 'default', dot = false, children }: BadgeProps) {
  return (
    <span className={`${s.badge} ${s[variant]}`}>
      {dot && <span className={s.dot} aria-hidden="true" />}
      {children}
    </span>
  );
}
