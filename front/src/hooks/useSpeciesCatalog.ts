import { useCallback, useEffect, useState } from 'react';
import { useCallApi } from './useCallApi';
import type { BreedItem, CatalogSpecies, SpeciesItem } from '../types/species';

// Caché compartida entre formularios (crear / editar mascota) mientras dure la sesión de la página
let cache: CatalogSpecies[] | null = null;

const sameName = (a: string, b: string) =>
  a.trim().localeCompare(b.trim(), 'es', { sensitivity: 'base' }) === 0;

/**
 * Catálogo de especies y razas para los selectores del formulario de mascota.
 * Permite crear una especie o una raza nueva desde el mismo selector.
 */
export function useSpeciesCatalog() {
  const { fetcher } = useCallApi();
  const [catalog, setCatalog] = useState<CatalogSpecies[]>(cache ?? []);
  const [loading, setLoading] = useState(cache === null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    return fetcher<CatalogSpecies[]>({ clientType: 'InitiumSaaS-Private', path: 'species/catalog', method: 'GET' })
      .then((data) => {
        cache = data ?? [];
        setCatalog(cache);
        setError('');
      })
      .catch(() => setError('No se pudo cargar el catálogo de especies'))
      .finally(() => setLoading(false));
  }, [fetcher]);

  useEffect(() => {
    // fetcher no está memoizado: el catálogo se carga solo al montar
    load();
  }, []);

  const findSpecies = useCallback(
    (name: string) => catalog.find((s) => sameName(s.name, name)) ?? null,
    [catalog],
  );

  /** Crea la especie y devuelve el nombre normalizado que guardó el backend */
  const createSpecies = useCallback(async (name: string): Promise<string> => {
    const created = await fetcher<SpeciesItem>({
      clientType: 'InitiumSaaS-Private', path: 'species', method: 'POST', body: { name },
    });
    await load();
    return created.name;
  }, [fetcher, load]);

  /** Crea la raza dentro de la especie (creando la especie si aún no existe) */
  const createBreed = useCallback(async (speciesName: string, name: string): Promise<{ species: string; breed: string }> => {
    let species = cache?.find((s) => sameName(s.name, speciesName)) ?? null;
    let speciesFinal = species?.name ?? speciesName;
    if (!species) {
      const created = await fetcher<SpeciesItem>({
        clientType: 'InitiumSaaS-Private', path: 'species', method: 'POST', body: { name: speciesName },
      });
      species = { id: created.id, name: created.name, breeds: [] };
      speciesFinal = created.name;
    }
    const breed = await fetcher<BreedItem>({
      clientType: 'InitiumSaaS-Private', path: `species/${species.id}/breeds`, method: 'POST', body: { name },
    });
    await load();
    return { species: speciesFinal, breed: breed.name };
  }, [fetcher, load]);

  return { catalog, loading, error, findSpecies, createSpecies, createBreed, reload: load };
}

/** Invalida la caché (la usa el mantenedor tras cambios) */
export function invalidateSpeciesCatalog() {
  cache = null;
}
