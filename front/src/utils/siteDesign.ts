/** Diseño del sitio: tipos, paletas predeterminadas y aplicación como variables CSS. */

export const SITE_DESIGN_KEYS = [
  'primary',
  'secondary',
  'accent',
  'error',
  'background',
  'surface',
  'text',
  'textMuted',
  'sidebar',
] as const;

export type SiteDesignKey = (typeof SITE_DESIGN_KEYS)[number];
export type SiteDesignColors = Record<SiteDesignKey, string>;
export type SiteDesignPreset =
  | 'default'
  | 'classic'
  | 'orchid'
  | 'sky'
  | 'amber'
  | 'terracotta'
  | 'custom';

export interface SiteDesign {
  preset: SiteDesignPreset;
  colors: SiteDesignColors;
}

/** Predeterminada: Soft Sky / Pine Teal / Sunflower. (Igual que el backend.) */
export const SITE_DESIGN_DEFAULT: SiteDesignColors = {
  primary: '#1D5C63',
  secondary: '#F7B538',
  accent: '#E3EFF4',
  error: '#DC2626',
  background: '#FFFFFF',
  surface: '#FFFFFF',
  text: '#0F2A2D',
  textMuted: '#5B7478',
  sidebar: '#1D5C63',
};

/** Clásica clara: la paleta anterior de la plataforma. */
export const SITE_DESIGN_CLASSIC: SiteDesignColors = {
  primary: '#6D28D9',
  secondary: '#8B5CF6',
  accent: '#EDE9FE',
  error: '#DC2626',
  background: '#F9FAFB',
  surface: '#FFFFFF',
  text: '#0F0A1E',
  textMuted: '#6B7280',
  sidebar: '#111827',
};

/** Orquídea y Menta. */
const SITE_DESIGN_ORCHID: SiteDesignColors = {
  primary: '#6AB171',
  secondary: '#C767AE',
  accent: '#F0E8EA',
  error: '#DC2626',
  background: '#F7F2F4',
  surface: '#FFFFFF',
  text: '#2A1A25',
  textMuted: '#7A6A73',
  sidebar: '#C767AE',
};

/** Cielo y Violeta. */
const SITE_DESIGN_SKY: SiteDesignColors = {
  primary: '#79AFC9',
  secondary: '#C767AE',
  accent: '#E4E0F7',
  error: '#DC2626',
  background: '#F3F7FA',
  surface: '#FFFFFF',
  text: '#1C1650',
  textMuted: '#667085',
  sidebar: '#79AFC9',
};

/** Ámbar y Bosque. */
const SITE_DESIGN_AMBER: SiteDesignColors = {
  primary: '#E59A02',
  secondary: '#57AA88',
  accent: '#E6F2EC',
  error: '#DC2626',
  background: '#F2F6F3',
  surface: '#FFFFFF',
  text: '#2B2D27',
  textMuted: '#6D6F63',
  sidebar: '#57AA88',
};

/** Terracota y Salvia. */
const SITE_DESIGN_TERRACOTTA: SiteDesignColors = {
  primary: '#982711',
  secondary: '#E18737',
  accent: '#FBEBDD',
  error: '#DC2626',
  background: '#FAF6F1',
  surface: '#FFFFFF',
  text: '#2B1510',
  textMuted: '#7A675F',
  sidebar: '#6AB171',
};

/** Paletas predefinidas (todas menos "custom"). Deben coincidir con el backend. */
export const SITE_DESIGN_PRESETS: Record<Exclude<SiteDesignPreset, 'custom'>, SiteDesignColors> = {
  default: SITE_DESIGN_DEFAULT,
  classic: SITE_DESIGN_CLASSIC,
  orchid: SITE_DESIGN_ORCHID,
  sky: SITE_DESIGN_SKY,
  amber: SITE_DESIGN_AMBER,
  terracotta: SITE_DESIGN_TERRACOTTA,
};

export const SITE_DESIGN_LABELS: Record<SiteDesignKey, { label: string; hint: string }> = {
  primary: { label: 'Primario', hint: 'Botones principales, enlaces y acentos' },
  secondary: { label: 'Secundario', hint: 'Botones secundarios y logo del menú' },
  accent: { label: 'Acento', hint: 'Fondos suaves, etiquetas y resaltados' },
  error: { label: 'Error', hint: 'Botones de eliminar y mensajes de error' },
  background: { label: 'Fondo de pantallas y cabecera', hint: 'Un solo color para el fondo de las páginas y la barra superior' },
  surface: { label: 'Fondo de modales y tarjetas', hint: 'Ventanas modales (centrales y laterales), tarjetas y formularios' },
  text: { label: 'Texto', hint: 'Títulos y texto principal' },
  textMuted: { label: 'Texto secundario', hint: 'Descripciones y textos de apoyo' },
  sidebar: { label: 'Menú lateral', hint: 'Fondo de la barra de navegación' },
};

// ── Utilidades de color ────────────────────────────────────────────────

export const isHexColor = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);

const toRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

const toHex = (rgb: number[]) =>
  '#' + rgb.map((n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('');

/** Mezcla `a` con `b`; `t` = proporción de `b` (0..1). */
const mix = (a: string, b: string, t: number) => {
  const ca = toRgb(a);
  const cb = toRgb(b);
  return toHex(ca.map((v, i) => v + (cb[i] - v) * t));
};

const darken = (hex: string, t: number) => mix(hex, '#000000', t);
const lighten = (hex: string, t: number) => mix(hex, '#FFFFFF', t);

const luminance = (hex: string) => {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Color de texto legible (oscuro o blanco) sobre `bg`. */
export const readableOn = (bg: string) => (luminance(bg) > 0.45 ? '#111827' : '#FFFFFF');

const rgba = (hex: string, alpha: number) => {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/** Convierte una paleta en el mapa de variables CSS que usa toda la app. */
export function buildThemeVars(c: SiteDesignColors): Record<string, string> {
  const sidebarText = readableOn(c.sidebar);
  return {
    '--color-primary': c.primary,
    '--color-primary-hover': darken(c.primary, 0.14),
    '--color-primary-light': mix(c.primary, '#FFFFFF', 0.88),
    '--color-primary-shadow': rgba(c.primary, 0.2),
    '--color-primary-contrast': readableOn(c.primary),

    '--color-secondary': c.secondary,
    '--color-secondary-hover': darken(c.secondary, 0.1),
    '--color-secondary-light': lighten(c.secondary, 0.85),
    '--color-secondary-contrast': readableOn(c.secondary),

    '--color-accent': c.accent,
    '--color-accent-contrast': readableOn(c.accent),

    '--color-danger': c.error,
    '--color-error': c.error,
    '--color-danger-hover': darken(c.error, 0.12),
    '--color-danger-bg': lighten(c.error, 0.88),
    '--color-danger-text': darken(c.error, 0.35),
    '--color-danger-contrast': readableOn(c.error),

    '--color-bg-page': c.background,
    '--color-bg': c.surface,
    '--color-bg-subtle': mix(c.surface, c.background, 0.5),
    '--color-text': c.text,
    '--color-text-muted': c.textMuted,
    '--color-border': mix(c.surface, c.text, 0.14),
    '--color-border-strong': mix(c.surface, c.text, 0.28),
    '--color-bg-muted': mix(c.surface, c.text, 0.06),
    '--color-primary-border': mix(c.primary, c.surface, 0.72),

    '--color-sidebar': c.sidebar,
    '--color-sidebar-hover': sidebarText === '#FFFFFF' ? lighten(c.sidebar, 0.12) : darken(c.sidebar, 0.08),
    '--color-sidebar-text': sidebarText,
    '--color-sidebar-text-muted': mix(c.sidebar, sidebarText, 0.7),
  };
}

/** Aplica la paleta a un elemento (por defecto, toda la app). */
export function applySiteDesign(colors: SiteDesignColors, el: HTMLElement = document.documentElement) {
  const vars = buildThemeVars(colors);
  Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
}

/** Quita los colores personalizados y vuelve a los valores de index.css. */
export function clearSiteDesign(el: HTMLElement = document.documentElement) {
  Object.keys(buildThemeVars(SITE_DESIGN_DEFAULT)).forEach((k) => el.style.removeProperty(k));
}
