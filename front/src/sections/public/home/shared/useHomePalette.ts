import { useMemo, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SITE_DESIGN_PRESETS, buildThemeVars, type SiteDesignPreset } from '../../../../utils/siteDesign';

export type HomePalette = Exclude<SiteDesignPreset, 'custom'>;

/** Mismas paletas que "Diseño del sitio" del área privada */
export const HOME_PALETTES: { key: HomePalette; label: string }[] = [
  { key: 'default', label: 'Pino y Girasol' },
  { key: 'classic', label: 'Clásica violeta' },
  { key: 'orchid', label: 'Orquídea y Menta' },
  { key: 'sky', label: 'Cielo y Violeta' },
  { key: 'amber', label: 'Ámbar y Bosque' },
  { key: 'terracotta', label: 'Terracota y Salvia' },
];

const isPalette = (v: string | null): v is HomePalette => !!v && v in SITE_DESIGN_PRESETS;

/**
 * Lee la paleta desde `?paleta=` y devuelve las variables CSS (las mismas que usa el privado)
 * para aplicarlas en la raíz de la página. Sin parámetro usa la predeterminada de la plataforma.
 */
export function useHomePalette() {
  const [params] = useSearchParams();
  const raw = params.get('paleta');
  const palette: HomePalette = isPalette(raw) ? raw : 'default';

  const style = useMemo(
    () => buildThemeVars(SITE_DESIGN_PRESETS[palette]) as CSSProperties,
    [palette],
  );

  return { palette, style };
}
