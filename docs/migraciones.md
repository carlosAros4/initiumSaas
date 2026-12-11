# Migraciones

Scripts incrementales para bases que ya existen; las empresas nuevas reciben todo al registrarse
(`initCompany.ts` / `typeVeretinaria.ts`). Viven en `database/migrations/` y son **idempotentes**:
se pueden ejecutar más de una vez.

| Script | Qué hace |
|---|---|
| `add_species_breed_catalog.sql` | Crea `species` y `breed` en cada tenant VETERINARY, carga el catálogo inicial e importa las especies/razas que ya usan sus mascotas. **Generado.** |
| `add_species_page.sql` | Registra la página "Especies y Razas" (Configuración) y su `access_rule` `species`. |
| `add_pet_clinical_tables.sql` | Historia clínica en cada tenant VETERINARY: enfermedades, alergias, cirugías, consultas, hospitalizaciones (controles, medicamentos, notas, exámenes), recetas y documentos, más las columnas de tipo/estado de consulta y estado clínico de hospitalización Quita `pet_document.notes` (las notas de documentos ya no se usan). Se salta los tenants sin tabla `pet`. **Generado.** |
| `add_whatsapp_config_table.sql` | Tabla `whatsapp_config` (token cifrado) en cada empresa. |
| `add_clinical_pages.sql` | Páginas "Consultas médicas" y "Hospitalización" (solo veterinarias) y "WhatsApp" (Configuración), con sus `access_rule` (`medicalConsultation[.new/.finalize]`, `hospitalization[.discharge]`, `whatsapp`). No duplica páginas que ya existan con el mismo `module`. |

## Cómo aplicarlas

```bash
docker compose exec -T db psql -U $POSTGRES_USER -d $POSTGRES_DB < database/migrations/<script>.sql
```

Orden recomendado para una BD anterior a 2026-12: `add_species_breed_catalog.sql`, `add_species_page.sql`,
`add_pet_clinical_tables.sql`, `add_whatsapp_config_table.sql`, `add_clinical_pages.sql`.

## Migraciones generadas

Algunas migraciones se **generan** desde el mismo código TypeScript que usa el alta de empresas, para que
empresas nuevas y existentes queden iguales. No se editan a mano: se cambia la fuente y se regenera
(Node 22.6+ por el soporte de TypeScript):

| Migración | Fuente | Generador |
|---|---|---|
| `add_species_breed_catalog.sql` | `backend/src/service-capability/Species/utils/species-catalog.ts` | `node backend/scripts/build-species-catalog-migration.mjs` |
| `add_pet_clinical_tables.sql` | `backend/src/service-capability/registerCompany/utils/pet-clinical-ddl.ts` | `node backend/scripts/build-pet-clinical-migration.mjs` |

## Variables de entorno relacionadas

- `KEY_SECRETS` (backend): clave con la que se cifra el token de WhatsApp en `whatsapp_config`.
  Si cambia, los tokens guardados dejan de poder descifrarse y hay que volver a cargarlos.
