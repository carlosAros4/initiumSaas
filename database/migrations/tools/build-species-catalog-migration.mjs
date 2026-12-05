// Genera database/migrations/add_species_breed_catalog.sql desde el catálogo del backend.
// Uso (Node 22.6+ por el soporte de TypeScript):  node database/migrations/tools/build-species-catalog-migration.mjs
// Vuelve a ejecutarlo si cambias backend/src/service-capability/Species/utils/species-catalog.ts.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const catalogPath = join(here, '../../../backend/src/service-capability/Species/utils/species-catalog.ts');
const { buildSpeciesDdl, buildSpeciesSeedSql, SPECIES_CATALOG } = await import(`file://${catalogPath.replace(/\\/g, '/')}`);

const placeholder = '"__SCHEMA__"';
const breeds = Object.values(SPECIES_CATALOG).reduce((n, list) => n + list.length, 0);

const sql = `-- =====================================================================
-- Migración: catálogo de especies y razas (mantenedor) para veterinarias existentes
-- GENERADO por database/migrations/tools/build-species-catalog-migration.mjs — no editar a mano.
-- Catálogo inicial: ${Object.keys(SPECIES_CATALOG).length} especies y ${breeds} razas.
--
-- Por cada empresa VETERINARY:
--   1. Crea las tablas species y breed (IF NOT EXISTS).
--   2. Inserta el catálogo inicial (ON CONFLICT DO NOTHING: se puede re-ejecutar).
--   3. Agrega al catálogo las especies y razas que ya usan sus mascotas (texto libre),
--      para que aparezcan en el selector y en el mantenedor.
-- =====================================================================
DO $migration$
DECLARE
  tenant RECORD;
  schema_ref TEXT;
  ddl  TEXT := $ddl$${buildSpeciesDdl(placeholder)}$ddl$;
  seed TEXT := $seed$${buildSpeciesSeedSql(placeholder)}$seed$;
BEGIN
  FOR tenant IN
    SELECT c.tenant_id
    FROM "CONFIG_MAIN".company c
    JOIN "CONFIG_MAIN".company_type ct ON ct.id = c.type_id
    WHERE c.tenant_id IS NOT NULL AND ct.key = 'VETERINARY'
  LOOP
    schema_ref := quote_ident(tenant.tenant_id);
    RAISE NOTICE 'Catálogo de especies → %', tenant.tenant_id;

    EXECUTE replace(ddl,  '${placeholder}', schema_ref);
    EXECUTE replace(seed, '${placeholder}', schema_ref);

    -- Especies y razas ya usadas por las mascotas (si la tabla pet existe en el tenant)
    IF to_regclass(schema_ref || '.pet') IS NOT NULL THEN
      EXECUTE format(
        'INSERT INTO %1$I.species (name)
           SELECT DISTINCT ON (lower(trim(species))) trim(species)
             FROM %1$I.pet WHERE trim(species) <> ''''
         ON CONFLICT DO NOTHING', tenant.tenant_id);

      EXECUTE format(
        'INSERT INTO %1$I.breed (species_id, name)
           SELECT DISTINCT ON (s.id, lower(trim(p.breed))) s.id, trim(p.breed)
             FROM %1$I.pet p
             JOIN %1$I.species s ON lower(s.name) = lower(trim(p.species))
            WHERE p.breed IS NOT NULL AND trim(p.breed) <> ''''
         ON CONFLICT DO NOTHING', tenant.tenant_id);
    END IF;
  END LOOP;
END $migration$;
`;

const out = join(here, '../add_species_breed_catalog.sql');
writeFileSync(out, sql);
console.log(`Migración generada: ${out}`);
