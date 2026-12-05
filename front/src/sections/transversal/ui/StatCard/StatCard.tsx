import type { ReactNode } from 'react';
import s from './StatCard.module.css';

export type StatTone = 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'neutral';

interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
  tone?: StatTone;
  onClick?: () => void;
  active?: boolean;
}

/** Tarjeta de indicador: ícono en baldosa, etiqueta, valor grande y nota opcional. */
export default function StatCard({ label, value, icon, hint, tone = 'primary', onClick, active }: StatCardProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={`${s.card} ${onClick ? s.clickable : ''} ${active ? s.active : ''}`}
      onClick={onClick}
    >
      {icon && <span className={`${s.icon} ${s[tone]}`}>{icon}</span>}
      <span className={s.text}>
        <span className={s.label}>{label}</span>
        <span className={s.value}>{value}</span>
        {hint && <span className={s.hint}>{hint}</span>}
      </span>
    </Tag>
  );
}
