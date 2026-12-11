-- =====================================================================
-- Migración: página "Pacientes" (búsqueda de mascotas, solo veterinarias)
-- con su access_rule 'animals'. Mismo contenido que INSERT_CONFIG_MAIN.sql.
-- Idempotente: se puede re-ejecutar.
--
-- Antes la búsqueda se mostraba en "inicio" (module 'home'); ahora 'home'
-- vuelve a ser el dashboard y la búsqueda tiene su propia página.
-- =====================================================================
BEGIN;

INSERT INTO "CONFIG_MAIN".access_rule (access_key, description, parent_rule_id)
SELECT 'animals', 'Acceso a la página de pacientes (búsqueda y ficha de mascotas)', NULL
WHERE NOT EXISTS (SELECT 1 FROM "CONFIG_MAIN".access_rule WHERE access_key = 'animals');

INSERT INTO "CONFIG_MAIN".page (slug, module, name, url, type_id, parent_id, access_id, scope_type, "order", active)
SELECT 'animals', 'animals', 'Pacientes', 'patients',
       (SELECT id FROM "CONFIG_MAIN".page_type WHERE name = 'module'),
       (SELECT id FROM "CONFIG_MAIN".page WHERE slug = 'menu-principal'),
       (SELECT id FROM "CONFIG_MAIN".access_rule WHERE access_key = 'animals'),
       'branch', 150, true
WHERE NOT EXISTS (SELECT 1 FROM "CONFIG_MAIN".page WHERE slug = 'animals' OR module = 'animals');

INSERT INTO "CONFIG_MAIN".page_company_type (page_id, company_type_id)
SELECT p.id, ct.id
FROM "CONFIG_MAIN".page p
CROSS JOIN "CONFIG_MAIN".company_type ct
WHERE p.module = 'animals' AND ct.key = 'VETERINARY'
  AND NOT EXISTS (
    SELECT 1 FROM "CONFIG_MAIN".page_company_type x WHERE x.page_id = p.id AND x.company_type_id = ct.id
  );

COMMIT;
