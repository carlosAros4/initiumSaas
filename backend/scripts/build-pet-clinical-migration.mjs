// Genera database/migrations/add_pet_clinical_tables.sql desde la DDL clínica del backend.
// Uso (Node 22.6+ por el soporte de TypeScript):  node backend/scripts/build-pet-clinical-migration.mjs
// Vuelve a ejecutarlo si cambias backend/src/service-capability/registerCompany/utils/pet-clinical-ddl.ts.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const ddlPath = join(here, '../src/service-capability/registerCompany/utils/pet-clinical-ddl.ts');
const { PET_CLINICAL_DDL } = await import(`file://${ddlPath.replace(/\\/g, '/')}`);

const placeholder = '"__SCHEMA__"';

const sql = `-- =====================================================================
-- Migración: historia clínica de la mascota para veterinarias existentes
-- (enfermedades, alergias, cirugías, consultas, hospitalizaciones, recetas, documentos,
--  y la ampliación para las páginas de Consultas médicas y Hospitalización).
-- GENERADO por backend/scripts/build-pet-clinical-migration.mjs — no editar a mano.
--
-- Idempotente (IF NOT EXISTS en todo): se puede re-ejecutar.
-- Se salta los tenants que todavía no tienen la tabla pet.
-- =====================================================================
DO $migration$
DECLARE
  tenant RECORD;
  schema_ref TEXT;
  ddl TEXT := $ddl$${PET_CLINICAL_DDL}$ddl$;
BEGIN
  FOR tenant IN
    SELECT c.tenant_id
    FROM "CONFIG_MAIN".company c
    JOIN "CONFIG_MAIN".company_type ct ON ct.id = c.type_id
    WHERE c.tenant_id IS NOT NULL AND ct.key = 'VETERINARY'
  LOOP
    schema_ref := quote_ident(tenant.tenant_id);
    IF to_regclass(schema_ref || '.pet') IS NULL THEN
      RAISE NOTICE 'Historia clínica → % (omitido: no tiene tabla pet)', tenant.tenant_id;
      CONTINUE;
    END IF;
    RAISE NOTICE 'Historia clínica → %', tenant.tenant_id;
    EXECUTE replace(ddl, '${placeholder}', schema_ref);
  END LOOP;
END $migration$;
`;

const out = join(here, '../../database/migrations/add_pet_clinical_tables.sql');
writeFileSync(out, sql);
console.log(`Migración generada: ${out}`);
