import { BreedItem, CatalogSpecies, SpeciesItem } from '../dto/species.dto';

export const SPECIES_REPOSITORY = 'SPECIES_REPOSITORY';

export interface ISpeciesRepository {
  /** Especies activas con sus razas activas (para el selector) */
  getCatalog(): Promise<CatalogSpecies[]>;

  getSpecies(includeInactive: boolean): Promise<SpeciesItem[]>;
  findSpeciesById(id: number): Promise<SpeciesItem | null>;
  createSpecies(name: string): Promise<SpeciesItem>;
  /** Renombra (propagando el nuevo nombre a las mascotas) y/o cambia el estado */
  updateSpecies(id: number, changes: { name?: string; active?: boolean }): Promise<SpeciesItem>;
  deleteSpecies(id: number): Promise<void>;

  getBreeds(speciesId: number, includeInactive: boolean): Promise<BreedItem[]>;
  findBreedById(id: number): Promise<BreedItem | null>;
  createBreed(speciesId: number, name: string): Promise<BreedItem>;
  updateBreed(id: number, changes: { name?: string; active?: boolean }): Promise<BreedItem>;
  deleteBreed(id: number): Promise<void>;
}
