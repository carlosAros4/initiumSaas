# Migraciones

Scripts incrementales para bases que ya existen (las empresas nuevas reciben todo al registrarse).
Son idempotentes: se pueden ejecutar más de una vez.

| Script | Qué hace |
|---|---|
| `add_species_breed_catalog.sql` | Crea `species` y `breed` en cada tenant VETERINARY, carga el catálogo inicial e importa las especies/razas que ya usan sus mascotas. |
| `add_species_page.sql` | Registra la página "Especies y Razas" (Configuración) y su `access_rule` `species`. |

```bash
docker compose exec -T db psql -U $POSTGRES_USER -d $POSTGRES_DB < database/migrations/add_species_breed_catalog.sql
docker compose exec -T db psql -U $POSTGRES_USER -d $POSTGRES_DB < database/migrations/add_species_page.sql
```

## Catálogo de especies y razas

`add_species_breed_catalog.sql` se **genera** desde
`backend/src/service-capability/Species/utils/species-catalog.ts` (la misma fuente que usa el alta de empresas).
Si cambias el catálogo, regenera la migración:

```bash
node database/migrations/tools/build-species-catalog-migration.mjs
```
