// Catálogo de especies y razas; refleja los DTO de backend/src/service-capability/Species/types/dto

export interface CatalogBreed {
  id: number;
  name: string;
}

/** GET species/catalog — especies activas con sus razas activas */
export interface CatalogSpecies {
  id: number;
  name: string;
  breeds: CatalogBreed[];
}

/** GET species — mantenedor */
export interface SpeciesItem {
  id: number;
  name: string;
  active: boolean;
  breedCount: number;
  petCount: number;
}

/** GET species/:id/breeds — mantenedor */
export interface BreedItem {
  id: number;
  speciesId: number;
  name: string;
  active: boolean;
  petCount: number;
}
