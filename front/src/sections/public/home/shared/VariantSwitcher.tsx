import { Link, useLocation } from 'react-router-dom';
import s from './VariantSwitcher.module.css';
import { HOME_PALETTES, useHomePalette } from './useHomePalette';
import { SITE_DESIGN_PRESETS } from '../../../../utils/siteDesign';

const VARIANTS = [
  { path: '/home/1', label: '1 · Clínico' },
  { path: '/home/2', label: '2 · Cálido' },
  { path: '/home/3', label: '3 · Oscuro' },
];

/** Selector flotante para comparar diseño × paleta. Quitar al elegir la definitiva. */
export default function VariantSwitcher() {
  const { pathname } = useLocation();
  const { palette } = useHomePalette();
  const current = HOME_PALETTES.find((p) => p.key === palette);

  return (
    <div className={s.switcher}>
      <nav className={s.row} aria-label="Variantes de diseño">
        {VARIANTS.map((v) => (
          <Link key={v.path} to={`${v.path}?paleta=${palette}`} className={`${s.pill} ${pathname === v.path ? s.active : ''}`}>
            {v.label}
          </Link>
        ))}
      </nav>
      <nav className={s.row} aria-label="Paletas de color">
        {HOME_PALETTES.map((p) => {
          const c = SITE_DESIGN_PRESETS[p.key];
          return (
            <Link
              key={p.key}
              to={`${pathname}?paleta=${p.key}`}
              title={p.label}
              aria-label={p.label}
              className={`${s.swatch} ${palette === p.key ? s.swatchOn : ''}`}
              style={{ background: `linear-gradient(135deg, ${c.primary} 50%, ${c.secondary} 50%)` }}
            />
          );
        })}
        <span className={s.paletteName}>{current?.label}</span>
      </nav>
    </div>
  );
}
