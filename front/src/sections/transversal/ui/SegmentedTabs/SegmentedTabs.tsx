import type { ReactNode } from 'react';
import s from './SegmentedTabs.module.css';

export interface SegmentedTab<K extends string> {
  key: K;
  label: ReactNode;
  icon?: ReactNode;
  count?: number;
  disabled?: boolean;
}

interface SegmentedTabsProps<K extends string> {
  tabs: SegmentedTab<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Ocupa todo el ancho repartiendo las pestañas. */
  fullWidth?: boolean;
  ariaLabel?: string;
}

/** Pestañas tipo "control segmentado" (fondo gris y pestaña activa en tarjeta). */
export default function SegmentedTabs<K extends string>({ tabs, value, onChange, fullWidth, ariaLabel }: SegmentedTabsProps<K>) {
  return (
    <div className={`${s.segment} ${fullWidth ? s.full : ''}`} role="tablist" aria-label={ariaLabel}>
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={value === t.key}
          disabled={t.disabled}
          className={`${s.tab} ${value === t.key ? s.on : ''}`}
          onClick={() => onChange(t.key)}
        >
          {t.icon && <span className={s.icon}>{t.icon}</span>}
          {t.label}
          {t.count !== undefined && <span className={s.count}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
