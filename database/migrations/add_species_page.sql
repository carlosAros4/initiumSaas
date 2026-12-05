-- =====================================================================
-- Migración: página "Especies y Razas" (Configuración) — solo veterinarias
-- Mismos INSERT que en INSERT_CONFIG_MAIN.sql. Idempotente: se puede re-ejecutar.
-- =====================================================================
INSERT INTO "CONFIG_MAIN".access_rule (access_key, description, parent_rule_id)
SELECT 'species', 'Mantenedor de especies y razas', NULL
WHERE NOT EXISTS (SELECT 1 FROM "CONFIG_MAIN".access_rule WHERE access_key = 'species');

INSERT INTO "CONFIG_MAIN".page (slug, module, name, url, type_id, parent_id, access_id, scope_type, "order", active)
SELECT 'species', 'species', 'Especies y Razas', 'species',
    (SELECT id FROM "CONFIG_MAIN".page_type WHERE name = 'module'),
    (SELECT id FROM "CONFIG_MAIN".page WHERE slug = 'settings'),
    (SELECT id FROM "CONFIG_MAIN".access_rule WHERE access_key = 'species'),
    'global', 760, true
WHERE NOT EXISTS (SELECT 1 FROM "CONFIG_MAIN".page WHERE slug = 'species');

INSERT INTO "CONFIG_MAIN".page_company_type (page_id, company_type_id)
SELECT (SELECT id FROM "CONFIG_MAIN".page WHERE slug = 'species'),
       (SELECT id FROM "CONFIG_MAIN".company_type WHERE key = 'VETERINARY')
WHERE NOT EXISTS (
    SELECT 1 FROM "CONFIG_MAIN".page_company_type
    WHERE page_id = (SELECT id FROM "CONFIG_MAIN".page WHERE slug = 'species')
);
