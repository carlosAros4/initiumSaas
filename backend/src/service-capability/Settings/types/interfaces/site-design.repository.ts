import { SavedPalette, SiteDesignData } from '../dto/site-design.dto';
import { SiteDesignColors } from '../../utils/site-design-presets';

export const SITE_DESIGN_REPOSITORY = 'SITE_DESIGN_REPOSITORY';

export interface ISiteDesignRepository {
  /** Diseño guardado de la empresa de la sesión, o null si nunca se configuró. */
  getSiteDesign(): Promise<SiteDesignData | null>;
  upsertSiteDesign(data: SiteDesignData): Promise<void>;

  /** Paletas con nombre propio de la empresa. */
  listPalettes(): Promise<SavedPalette[]>;
  countPalettes(): Promise<number>;
  createPalette(name: string, colors: SiteDesignColors): Promise<SavedPalette>;
  updatePalette(id: number, name: string, colors: SiteDesignColors): Promise<SavedPalette | null>;
  deletePalette(id: number): Promise<boolean>;
}
