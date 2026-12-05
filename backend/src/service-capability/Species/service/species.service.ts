import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ISpeciesRepository, SPECIES_REPOSITORY } from '../types/interfaces/species.repository';
import {
  BreedItem,
  CatalogSpecies,
  CreateBreedDto,
  CreateSpeciesDto,
  SpeciesItem,
  UpdateBreedDto,
  UpdateSpeciesDto,
} from '../types/dto/species.dto';

/** Error de Postgres por índice único (nombre repetido) */
const isUniqueViolation = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505';

/** Quita espacios sobrantes y deja la primera letra en mayúscula ("  pastor  alemán" → "Pastor alemán") */
const normalizeName = (raw: string): string => {
  const name = raw.trim().replace(/\s+/g, ' ');
  return name.charAt(0).toLocaleUpperCase('es-CL') + name.slice(1);
};

@Injectable()
export class SpeciesService {
  private readonly logger = new Logger(SpeciesService.name);

  constructor(@Inject(SPECIES_REPOSITORY) private readonly repository: ISpeciesRepository) {}

  private validName(raw: string | undefined, what: 'especie' | 'raza'): string {
    const name = normalizeName(raw ?? '');
    if (name.length < 2) throw new BadRequestException(`El nombre de la ${what} debe tener al menos 2 caracteres`);
    if (name.length > 100) throw new BadRequestException(`El nombre de la ${what} no puede superar 100 caracteres`);
    return name;
  }

  private async getSpeciesOrFail(id: number): Promise<SpeciesItem> {
    const species = await this.repository.findSpeciesById(id);
    if (!species) throw new NotFoundException('La especie no existe');
    return species;
  }

  private async getBreedOrFail(id: number): Promise<BreedItem> {
    const breed = await this.repository.findBreedById(id);
    if (!breed) throw new NotFoundException('La raza no existe');
    return breed;
  }

  // ─── Catálogo para el selector ───

  getCatalog(): Promise<CatalogSpecies[]> {
    return this.repository.getCatalog();
  }

  // ─── Especies ───

  getSpecies(includeInactive: boolean): Promise<SpeciesItem[]> {
    return this.repository.getSpecies(includeInactive);
  }

  async createSpecies(dto: CreateSpeciesDto): Promise<SpeciesItem> {
    const name = this.validName(dto.name, 'especie');
    try {
      return await this.repository.createSpecies(name);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(`Ya existe la especie «${name}»`);
      throw error;
    }
  }

  async updateSpecies(id: number, dto: UpdateSpeciesDto): Promise<SpeciesItem> {
    await this.getSpeciesOrFail(id);
    const name = dto.name !== undefined ? this.validName(dto.name, 'especie') : undefined;
    if (name === undefined && dto.active === undefined) throw new BadRequestException('No hay cambios para guardar');
    try {
      return await this.repository.updateSpecies(id, { name, active: dto.active });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(`Ya existe la especie «${name}»`);
      throw error;
    }
  }

  async deleteSpecies(id: number): Promise<void> {
    const species = await this.getSpeciesOrFail(id);
    if (species.petCount > 0) {
      throw new ConflictException(
        `No se puede eliminar «${species.name}»: ${species.petCount} mascota(s) la usan. Puedes desactivarla para que no se ofrezca.`,
      );
    }
    await this.repository.deleteSpecies(id);
    this.logger.log(`[deleteSpecies] especie eliminada: ${species.name}`);
  }

  // ─── Razas ───

  async getBreeds(speciesId: number, includeInactive: boolean): Promise<BreedItem[]> {
    await this.getSpeciesOrFail(speciesId);
    return this.repository.getBreeds(speciesId, includeInactive);
  }

  async createBreed(speciesId: number, dto: CreateBreedDto): Promise<BreedItem> {
    const species = await this.getSpeciesOrFail(speciesId);
    const name = this.validName(dto.name, 'raza');
    try {
      return await this.repository.createBreed(speciesId, name);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(`Ya existe la raza «${name}» para ${species.name}`);
      throw error;
    }
  }

  async updateBreed(id: number, dto: UpdateBreedDto): Promise<BreedItem> {
    await this.getBreedOrFail(id);
    const name = dto.name !== undefined ? this.validName(dto.name, 'raza') : undefined;
    if (name === undefined && dto.active === undefined) throw new BadRequestException('No hay cambios para guardar');
    try {
      return await this.repository.updateBreed(id, { name, active: dto.active });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(`Ya existe la raza «${name}» en esta especie`);
      throw error;
    }
  }

  async deleteBreed(id: number): Promise<void> {
    const breed = await this.getBreedOrFail(id);
    if (breed.petCount > 0) {
      throw new ConflictException(
        `No se puede eliminar «${breed.name}»: ${breed.petCount} mascota(s) la usan. Puedes desactivarla para que no se ofrezca.`,
      );
    }
    await this.repository.deleteBreed(id);
    this.logger.log(`[deleteBreed] raza eliminada: ${breed.name}`);
  }
}
