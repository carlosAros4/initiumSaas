import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ISiteDesignRepository, SITE_DESIGN_REPOSITORY } from '../types/interfaces/site-design.repository';
import {
  SavedPalette,
  SavePaletteRequest,
  SiteDesignData,
  UpsertSiteDesignRequest,
} from '../types/dto/site-design.dto';
import {
  SITE_DESIGN_DEFAULT,
  SITE_DESIGN_KEYS,
  SITE_DESIGN_PRESETS,
  SiteDesignColors,
} from '../utils/site-design-presets';

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const MAX_PALETTES = 20;
const MAX_NAME_LENGTH = 60;
const PG_UNIQUE_VIOLATION = '23505';

@Injectable()
export class SiteDesignService {
  constructor(
    @Inject(SITE_DESIGN_REPOSITORY) private readonly repository: ISiteDesignRepository,
  ) {}

  /** Devuelve el diseño de la empresa; si nunca se configuró, la paleta predeterminada. */
  async getSiteDesign(): Promise<SiteDesignData> {
    const saved = await this.repository.getSiteDesign();
    if (!saved) return { preset: 'default', colors: { ...SITE_DESIGN_DEFAULT } };

    // Los presets se resuelven siempre con su paleta vigente (así un ajuste a la paleta aplica sin re-guardar).
    if (Object.prototype.hasOwnProperty.call(SITE_DESIGN_PRESETS, saved.preset)) {
      const preset = saved.preset as keyof typeof SITE_DESIGN_PRESETS;
      return { preset, colors: { ...SITE_DESIGN_PRESETS[preset] } };
    }

    // Completa con el predeterminado por si se agregan llaves nuevas en el futuro.
    return { preset: saved.preset, colors: { ...SITE_DESIGN_DEFAULT, ...saved.colors } };
  }

  async saveSiteDesign(body: UpsertSiteDesignRequest): Promise<{ message: string }> {
    let data: SiteDesignData;

    if (body?.preset && Object.prototype.hasOwnProperty.call(SITE_DESIGN_PRESETS, body.preset)) {
      const preset = body.preset as keyof typeof SITE_DESIGN_PRESETS;
      data = { preset, colors: { ...SITE_DESIGN_PRESETS[preset] } };
    } else if (body?.preset === 'custom') {
      data = { preset: 'custom', colors: this.validateColors(body.colors) };
    } else {
      throw new BadRequestException('Preset inválido: usa uno de los predefinidos o "custom"');
    }

    await this.repository.upsertSiteDesign(data);
    return { message: 'Diseño del sitio guardado correctamente' };
  }

  // ── Paletas con nombre propio ────────────────────────────────────────

  listPalettes(): Promise<SavedPalette[]> {
    return this.repository.listPalettes();
  }

  async createPalette(body: SavePaletteRequest): Promise<SavedPalette> {
    const name = this.validateName(body?.name);
    const colors = this.validateColors(body?.colors);

    if ((await this.repository.countPalettes()) >= MAX_PALETTES) {
      throw new BadRequestException(`Puedes guardar hasta ${MAX_PALETTES} plantillas. Elimina alguna para crear otra.`);
    }
    try {
      return await this.repository.createPalette(name, colors);
    } catch (err) {
      this.rethrowDuplicate(err);
    }
  }

  async updatePalette(id: number, body: SavePaletteRequest): Promise<SavedPalette> {
    const name = this.validateName(body?.name);
    const colors = this.validateColors(body?.colors);
    try {
      const updated = await this.repository.updatePalette(id, name, colors);
      if (!updated) throw new NotFoundException('La plantilla no existe');
      return updated;
    } catch (err) {
      this.rethrowDuplicate(err);
    }
  }

  async deletePalette(id: number): Promise<{ message: string }> {
    const deleted = await this.repository.deletePalette(id);
    if (!deleted) throw new NotFoundException('La plantilla no existe');
    return { message: 'Plantilla eliminada correctamente' };
  }

  // ── Validaciones ─────────────────────────────────────────────────────

  private validateName(raw?: string): string {
    const name = raw?.trim();
    if (!name) throw new BadRequestException('El nombre de la plantilla es obligatorio');
    if (name.length > MAX_NAME_LENGTH) {
      throw new BadRequestException(`El nombre no puede superar los ${MAX_NAME_LENGTH} caracteres`);
    }
    return name;
  }

  private validateColors(input?: Partial<Record<string, string>>): SiteDesignColors {
    const colors = {} as SiteDesignColors;
    for (const key of SITE_DESIGN_KEYS) {
      const value = input?.[key]?.trim();
      if (!value || !HEX_COLOR.test(value)) {
        throw new BadRequestException(`El color "${key}" debe tener formato hexadecimal #RRGGBB`);
      }
      colors[key] = value.toUpperCase();
    }
    return colors;
  }

  private rethrowDuplicate(err: unknown): never {
    if ((err as { code?: string })?.code === PG_UNIQUE_VIOLATION) {
      throw new ConflictException('Ya existe una plantilla con ese nombre');
    }
    throw err;
  }
}
