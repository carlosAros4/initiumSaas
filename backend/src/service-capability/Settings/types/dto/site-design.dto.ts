import { SiteDesignColors, SiteDesignPreset } from '../../utils/site-design-presets';

export interface SiteDesignData {
  preset: SiteDesignPreset;
  colors: SiteDesignColors;
}

export interface UpsertSiteDesignRequest {
  preset: SiteDesignPreset;
  /** Solo se usa (y es obligatorio) cuando preset === 'custom'. */
  colors?: Partial<Record<string, string>>;
}

/** Paleta guardada por la empresa con un nombre propio. */
export interface SavedPalette {
  id: number;
  name: string;
  colors: SiteDesignColors;
}

export interface SavePaletteRequest {
  name: string;
  colors: Partial<Record<string, string>>;
}
