import Combobox from '../../../../../../transversal/ui/Combobox/Combobox';
import type { useSpeciesCatalog } from '../../../../../../../hooks/useSpeciesCatalog';

type Catalog = ReturnType<typeof useSpeciesCatalog>;

const sameName = (a: string, b: string) =>
  a.trim().localeCompare(b.trim(), 'es', { sensitivity: 'base' }) === 0;

/** ¿La raza pertenece a la especie según el catálogo? (sin raza → sí) */
export function breedBelongsTo(catalog: Catalog, species: string, breed: string): boolean {
  if (!breed.trim()) return true;
  const sp = catalog.findSpecies(species);
  return !!sp && sp.breeds.some((b) => sameName(b.name, breed));
}

interface SpeciesSelectProps {
  catalog: Catalog;
  value: string;
  onChange: (species: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  id?: string;
}

/** Selector de especie con búsqueda y opción de crear una nueva */
export function SpeciesSelect({ catalog, value, onChange, invalid, disabled, id }: SpeciesSelectProps) {
  return (
    <Combobox
      id={id}
      value={value}
      onChange={onChange}
      invalid={invalid}
      disabled={disabled}
      loading={catalog.loading}
      placeholder="Busca o escribe: Perro, Gato, Conejo…"
      options={catalog.catalog.map((s) => ({
        value: s.name,
        hint: s.breeds.length ? `${s.breeds.length} razas` : undefined,
      }))}
      onCreate={(text) => catalog.createSpecies(text)}
      createLabel={(text) => <>Crear especie «<b>{text}</b>»</>}
    />
  );
}

interface BreedSelectProps {
  catalog: Catalog;
  species: string;
  value: string;
  onChange: (breed: string) => void;
  /** Si al crear la raza también se creó/normalizó la especie, se informa el nombre final */
  onSpeciesChange?: (species: string) => void;
  disabled?: boolean;
  id?: string;
}

/** Selector de raza (depende de la especie elegida), con opción de crear una nueva */
export function BreedSelect({ catalog, species, value, onChange, onSpeciesChange, disabled, id }: BreedSelectProps) {
  const sp = catalog.findSpecies(species);
  const noSpecies = !species.trim();

  return (
    <Combobox
      id={id}
      value={value}
      onChange={onChange}
      disabled={disabled || noSpecies}
      loading={catalog.loading}
      placeholder={noSpecies ? 'Elige primero la especie' : sp?.breeds.length ? 'Busca la raza…' : 'Escribe la raza (opcional)'}
      options={(sp?.breeds ?? []).map((b) => ({ value: b.name }))}
      emptyText="Esta especie no tiene razas registradas"
      onCreate={async (text) => {
        const result = await catalog.createBreed(species, text);
        if (onSpeciesChange && result.species !== species) onSpeciesChange(result.species);
        return result.breed;
      }}
      createLabel={(text) => <>Crear raza «<b>{text}</b>»{sp ? <> en {sp.name}</> : null}</>}
    />
  );
}
