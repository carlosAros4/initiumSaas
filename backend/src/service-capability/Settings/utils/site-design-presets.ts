/** Llaves de color que componen el diseño del sitio. */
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

/** Paleta predeterminada (Soft Sky / Pine Teal / Sunflower). */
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

/** Paleta clara clásica (la que tenía la plataforma antes). */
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

export const SITE_DESIGN_PRESETS: Record<Exclude<SiteDesignPreset, 'custom'>, SiteDesignColors> = {
  default: SITE_DESIGN_DEFAULT,
  classic: SITE_DESIGN_CLASSIC,
  orchid: SITE_DESIGN_ORCHID,
  sky: SITE_DESIGN_SKY,
  amber: SITE_DESIGN_AMBER,
  terracotta: SITE_DESIGN_TERRACOTTA,
};
