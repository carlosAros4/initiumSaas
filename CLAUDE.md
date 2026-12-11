# InitiumSaaS — Reglas del proyecto

SaaS multi-empresa (multi-tenant) de gestión, con foco actual en **clínicas veterinarias**
(clientes, mascotas, consultas, hospitalización, recetas, firma del doctor, ventas, WhatsApp).

- Respuestas al usuario y comentarios de código en **español**.
- Stack: **NestJS 10** (backend/BFF) · **React 19 + Vite + TypeScript** (front) · **PostgreSQL 16** · **Redis 7** · **nginx** · Docker Compose.
- Contexto de negocio heredado de Kiro en `.kiro/specs/veterinary-clinic-management/` y `.kiro/informe-benchmark-veterinario.md`;
  docs de módulos en `docs/`. **La spec de Kiro describe Express + login por email: está desactualizada. Si discrepa del código, manda el código.**

---

## Estructura

```
initiumSaas/
├── backend/src/
│   ├── core/                     # server, database (PG_POOL), redis, middlewares, user-session, utils
│   └── service-capability/<Modulo>/
├── front/src/
│   ├── sections/public/          # home, login, registro (RegisterCompany con stages)
│   ├── sections/private/         # layout, pages/, router/ (componentRegistry)
│   ├── sections/sales/           # sitio público de ventas
│   ├── sections/transversal/     # UI reutilizable: Alert, Badge, Button, DataTable, Spinner, modal central/lateral
│   ├── context/ hooks/ utils/ types/
│   └── ../conf/nginx.conf
├── database/
│   ├── TABLAS_CONFIG_MAIN.sql    # DDL del schema global "CONFIG_MAIN"
│   ├── INSERT_CONFIG_MAIN.sql    # seed: page_type, company_type, árbol de páginas y access_rules
│   └── migrations/               # SOLO .sql incrementales para BD/tenants existentes (doc en docs/migraciones.md;
│                                 #   generadores en backend/scripts/; lo de empresas nuevas va en initCompany.ts / typeVeretinaria.ts)
└── docker-compose.yml            # db, redis, backend, nginx
```

## Comandos

```bash
docker compose up db nginx redis        # infra local
cd backend && npm start                 # NestJS watch (PORT, default 3000)
cd backend && npx tsc --noEmit          # verificar tipos backend
cd front && npm run dev                 # Vite 5173
cd front && npx tsc -b --noEmit         # verificar tipos front (npm run build lo exige)
cd front && npm run lint
ngrok http 3000                         # webhooks WhatsApp en local
```

Antes de dar una tarea por terminada: verificar tipos del lado que se tocó y no introducir errores nuevos.

Red: navegador → **nginx :80** → `/` a Vite · `/api/*` y `/_api/*` al backend reescrito a `/initium-saas/*`
(nginx inyecta `Authorization` desde la cookie). Swagger en `/api/docs`.

---

## Modelo de datos: dos niveles de schema

### 1. `"CONFIG_MAIN"` (global, compartido)
`company_type`, `company` (con `tenant_id` = nombre del schema de la empresa), `users`, `user_company`,
`page_type` (`module` | `label` | `link`), `access_rule`, `page`, `page_company_type`, `sales_sites`.

### 2. Schema por empresa (`tenant_id`)
Se crea al registrar la empresa (`registerCompany/service/Register.service.ts`):
1. `initCompany.ts` → tablas comunes a toda empresa: `branch`, `profile`, `users`, `user_branch`,
   `user_profile`, `profile_user_access`, `user_global_access`, `document_template`, `client`; perfiles `Creador` y `Default`.
2. Si `type === 'VETERINARY'` → `typeVeretinaria.ts` (`INIT_VETERINARIA_SQL`): `doctor_signature`, `pet`, plantillas.
3. Los scripts usan el placeholder **`"__SCHEMA__"`**, que se reemplaza por el tenant. **Toda tabla, FK e índice
   debe ir con el prefijo `"__SCHEMA__".`**; sin él, el objeto se crea fuera del schema de la empresa.

### Reglas multi-tenant (invariantes, no romper nunca)
1. **El tenant sale solo del JWT**, vía `SessionContextService.getTenant()` / `getValidatedSession()`.
   En el token va cifrado (`encryptTenantId`, `KEY_TENANT_ID`). Nunca aceptar `tenant_id` ni nombres de schema
   desde body, query, params o headers.
2. **Nombre de schema** = `NOMBRE(máx. 10 caracteres [A-Z0-9])_YYYYMMDDHHMMSS`, generado en `Register.service.ts`.
   Es lo único que se interpola en SQL (`"${tenant}".tabla`). Cualquier otro valor va como `$n`.
3. **Las tablas compartidas de `CONFIG_MAIN` (`users`, `user_company`, `company`) se filtran siempre por la empresa
   de la sesión** (`JOIN company c ON c.tenant_id = $1`). Una consulta sobre `CONFIG_MAIN.users` sin ese filtro
   expone datos de otras empresas.
4. Al cambiar de empresa o sucursal hay que **validar la pertenencia del usuario** (como `Session.getCompanies` y `getBranch`)
   y respetar `user_company.blocked` y `user_branch.blocked/active`.
5. El perfil dueño es el que se llama **`Creador`** (se identifica por nombre). Ningún endpoint puede crear,
   renombrar, borrar ni asignar un perfil con ese nombre.
6. Los ids recibidos en la URL (`:userId`, `:branchId`, `:profileId`) se refieren al schema del tenant actual;
   siempre se consultan con `"${tenant}".`.
7. Un dato nuevo de negocio va en el schema del tenant, no en `CONFIG_MAIN`, salvo que sea global por diseño.

---

## 🧭 Cómo crear una página nueva (paso a paso)

Ejemplo: página "Vacunas" (`vaccines`). Seguir **todos** los pasos; si falta uno, la página no aparece.

### Paso 1 — Base de datos: registrar la página en el menú (`INSERT_CONFIG_MAIN.sql`)

Cómo funciona el menú:
- Árbol de `page` vía `parent_id`. Raíz `main` → `menu-principal` → páginas nivel 1 → hijas.
- `type`: `module` = página con componente · `label` = agrupador no clicable (ej. `settings`, `Ventas-menu-principal`) · `link` = externo.
- `slug`: clave única del registro. `module`: **key del `componentRegistry` del front**. `url`: segmento friendly de la URL.
- `scope_type`: `'branch'` (permiso por perfil de sucursal) o `'global'` (permiso por usuario en `user_global_access`). Siempre explícito.
- `order`: orden en el menú. `active=false` oculta la página.
- `access_id`: regla de acceso. **Si es `null`, cualquiera con sesión la ve.** Si tiene regla, solo la ve quien tenga esa `access_key`
  (el perfil `Creador` tiene todas).
- `page_company_type`: **sin filas → visible para todos los tipos de empresa; con filas → exclusiva de esos tipos.**

Plantilla (agregar en la sección del nivel correspondiente, con su comentario de cabecera como las demás):

```sql
-- =====================================================================
-- NIVEL 1 — [VACUNAS] [branch]
-- =====================================================================
INSERT INTO "CONFIG_MAIN".access_rule (access_key, description, parent_rule_id) VALUES
    ('vaccines', 'Acceso a la página de vacunas', NULL);
-- acciones dentro de la página (opcional): hijas con parent_rule_id
INSERT INTO "CONFIG_MAIN".access_rule (access_key, description, parent_rule_id) VALUES
    ('vaccines.new', 'Acción para registrar vacuna',
     (SELECT id FROM "CONFIG_MAIN".access_rule WHERE access_key = 'vaccines'));

INSERT INTO "CONFIG_MAIN".page (slug, module, name, url, type_id, parent_id, access_id, scope_type, "order", active) VALUES
    ( 'vaccines', 'vaccines', 'Vacunas', 'vaccines',
    (SELECT id FROM "CONFIG_MAIN".page_type WHERE name = 'module'),
    (SELECT id FROM "CONFIG_MAIN".page WHERE slug = 'menu-principal'),   -- o el slug del label padre
    (SELECT id FROM "CONFIG_MAIN".access_rule WHERE access_key = 'vaccines'),
    'branch', 300, true);

-- solo si es exclusiva de un tipo de empresa
INSERT INTO "CONFIG_MAIN".page_company_type (page_id, company_type_id) VALUES
    ((SELECT id FROM "CONFIG_MAIN".page WHERE slug = 'vaccines'),
     (SELECT id FROM "CONFIG_MAIN".company_type WHERE key = 'VETERINARY'));
```

Como la BD local ya existe, **además** crear `database/migrations/add_<nombre>_page.sql` con los mismos INSERT
para aplicarlos sin recrear todo.

### Paso 2 — Base de datos: tablas de negocio (si la página guarda datos)

Las tablas de negocio viven en el **schema de cada empresa**, nunca en `CONFIG_MAIN`. Hacer las dos cosas:

**a) Empresas nuevas** → agregar el DDL en `initCompany.ts` (todas las empresas) o en `typeVeretinaria.ts`
(solo veterinarias), con el prefijo `"__SCHEMA__".` en tabla, FKs e índices:

```sql
CREATE TABLE "__SCHEMA__".vaccine (
    id          SERIAL PRIMARY KEY,
    pet_id      BIGINT NOT NULL,
    branch_id   INT,                         -- solo si el dato es por sucursal
    name        VARCHAR(150) NOT NULL,
    applied_at  DATE NOT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_vaccine_pet FOREIGN KEY (pet_id) REFERENCES "__SCHEMA__".pet(id)
);
CREATE INDEX idx_vaccine_pet ON "__SCHEMA__".vaccine (pet_id);
```

**b) Empresas existentes** → migración en `database/migrations/add_<tabla>_table.sql` que recorre los tenants
(modelo: `migrations/add_client_table.sql`). Usar `format('%I', ...)` e `IF NOT EXISTS`:

```sql
DO $$
DECLARE tenant RECORD;
BEGIN
  FOR tenant IN
    SELECT c.tenant_id FROM "CONFIG_MAIN".company c
    JOIN "CONFIG_MAIN".company_type ct ON ct.id = c.type_id
    WHERE c.tenant_id IS NOT NULL AND ct.key = 'VETERINARY'   -- quitar filtro si aplica a todas
  LOOP
    EXECUTE format('CREATE TABLE IF NOT EXISTS %I.vaccine (...)', tenant.tenant_id);
    EXECUTE format('CREATE INDEX IF NOT EXISTS idx_vaccine_pet ON %I.vaccine (pet_id)', tenant.tenant_id);
  END LOOP;
END $$;
```

Convenciones: snake_case, `id SERIAL`, `created_at`/`updated_at`, RUT separado en `rut` + `dv`,
`branch_id` solo si el dato es por sucursal (ej. `client` es por empresa y no lo tiene).

### Paso 3 — Backend: módulo NestJS

Crear `backend/src/service-capability/<Modulo>/` copiando la estructura de **Clients** (referencia canónica):

```
Vaccines/
├── Vaccines.module.ts
├── controllers/vaccines.controller.ts       # HTTP + Swagger, sin lógica
├── service/vaccines.service.ts              # validaciones y reglas de negocio
├── implements/vaccines.repository.impl.ts   # SQL con pg
└── types/
    ├── dto/vaccine.dto.ts                   # DTOs request (class-validator) y response
    └── interfaces/vaccines.repository.ts    # interfaz + token VACCINES_REPOSITORY
```

Reglas:
- **Module**: `providers: [VaccinesService, { provide: VACCINES_REPOSITORY, useClass: VaccinesRepositoryImpl }]`.
  **Registrarlo en `app.module.ts` → `imports`.**
- **Controller**: `@ApiTags`, `@Controller({ path: 'vaccines' })`, `@ApiOperation`/`@ApiResponse` por endpoint,
  `@HttpCode` explícito, `Logger` con formato `[metodo] dato: valor`. Rutas REST: `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`.
- **Service**: `@Inject(VACCINES_REPOSITORY)`; valida y normaliza (`trim`, `splitRut` de `core/utils/rut.utils`);
  lanza excepciones NestJS (`BadRequestException`, `NotFoundException`, `ConflictException`…) con mensajes en español.
- **Repository**: inyecta `@Inject(PG_POOL) pool: Pool` y `SessionContextService`.
  - Tenant y sucursal **solo** de `this.session.getValidatedSession()` → `{ tenant, branchId }`. Nunca del request.
  - SQL: `FROM "${tenant}".tabla` y **todos los valores como `$1, $2…`**. Nunca interpolar datos del usuario.
  - Mapear snake_case (BD) → camelCase (DTO de respuesta).
- **Seguridad de rutas**: por defecto quedan protegidas por `IntrospectMiddleware` (JWT) y cifradas por
  `SecurityMiddleware`. Solo si es pública, agregar el `exclude` en `app.module.ts`.
- Agregar los endpoints a `.postman.json`.

### Paso 4 — Frontend: página

1. Crear `front/src/sections/private/pages/<seccion>/<Pagina>.tsx` + `<Pagina>.module.css`
   (las de configuración van en `pages/settings/module/<nombre>/`).
2. **Registrar en `front/src/sections/private/router/componentRegistry.ts`** con la key = `page.module` de la BD:
   ```ts
   vaccines: lazy(() => import('../pages/vaccines/Vaccines')),
   ```
   La ruta final es `/site/<empresa-slug>/<page.url>`; el menú y las rutas se arman solos desde `useSession().modules`.
3. Llamadas a la API con `useCallApi()` y **siempre con el tipo genérico**:
   ```ts
   const { fetcher } = useCallApi();
   fetcher<VaccineItem[]>({ clientType: 'InitiumSaaS-Private', path: 'vaccines', method: 'GET' })
     .then((data) => setItems(data ?? []))
     .catch(() => setError('No se pudo cargar la información'))
     .finally(() => setLoading(false));
   ```
   `clientType`: `'InitiumSaaS-Private'` (con sesión) · `'InitiumSaaS-Public'` (sin sesión) · `'other'`.
4. Acciones con permiso: `const { access } = useSession();` → `{access('vaccines.new') && <ButtonInitium …/>}`
   (ver `settings/module/branches/tabs/BranchList.tsx`).
5. Tipos de respuesta en `front/src/types/` o junto a la página, iguales a los DTO del backend.

### Checklist final
- [ ] `access_rule` + `page` (+ `page_company_type` si es exclusiva) en `INSERT_CONFIG_MAIN.sql` **y** en una migración
- [ ] Tabla(s) en `initCompany.ts` / `typeVeretinaria.ts` con `"__SCHEMA__".` **y** en una migración para tenants existentes
- [ ] Módulo backend creado y registrado en `app.module.ts`
- [ ] `page.module` === key en `componentRegistry`
- [ ] `npx tsc --noEmit` (backend) y `npx tsc -b --noEmit` (front) sin errores nuevos

---

## Convenciones generales

### Backend — core
- `server.ts`: `bodyParser: false` (+ `express.json`/`express.raw` manuales), `ValidationPipe({ transform, whitelist })`,
  `ErrorsInterceptor`, prefijo global `initium-saas/`.
- `SecurityMiddleware`: AES-256-CTR + HMAC-SHA256 con claves derivadas de los headers `channel-name`,
  `channel-id`, `transaction-id`, `span-id`.
- `IntrospectMiddleware`: deja en `req.user` → `id, rut, dv, tenant_id, session_id, branch_id`.
- `SessionContextService` (scope REQUEST): `getTenant()`, `getBranchId()`, `getValidatedSession()`, `getRut()`.
- Login por RUT + password (bcrypt). JWT de acceso de 15 min y refresh de 7 días en cookies httpOnly.
  Flujo: login → empresa → sucursal → el token incluye `tenant_id` / `branch_id`.
- Permisos: `getAccessRuleUser` une los perfiles del usuario (globales + sucursal activa) con `profile_user_access`.
  El perfil `Creador` recibe todas las `access_rule`. Con eso se filtra el árbol de páginas.

### Frontend
- **CSS Modules** siempre; variables globales de `index.css` (`--color-primary` = `#6d28d9`, `--radius-md`, `--font-sans`…).
  No hardcodear colores existentes.
- Reutilizar `sections/transversal/ui` (`ButtonInitium`, `Alert`, `Badge`, `DataTable`, `Spinner`) y los modales central y lateral.
- Íconos: `@mui/icons-material`.
- Formularios: validación local con un estado `errors` por campo, `loading` que deshabilita el botón y
  `Alert variant="error"` para los errores del servicio.
- Flujos de varios pasos con el patrón de stages (ver `RegisterCompany`).
- `pages/nuevas/` = pantallas con **datos mock**. Al conectarlas a la API real, moverlas fuera de `nuevas/`.

### Seguridad
- Nunca commitear `.env` ni secretos; solo `.env.example`.
- Tokens de terceros (WhatsApp, etc.): no loguearlos ni devolverlos completos al front.
- Endpoints protegidos por defecto; excluir solo los realmente públicos.

## Pendientes conocidos (auditoría 2026-11-19)
- **Seguridad crítica**:
  - Ningún endpoint valida la `access_key` (no hay guards); los permisos solo esconden menús y botones.
  - Cualquier usuario puede crear o asignarse un perfil `Creador` (no hay `UNIQUE` en `profile.name` ni bloqueo por nombre).
  - `GET settings/users/search` busca en usuarios de **todas** las empresas.
- Bloquear o sacar a un usuario de una empresa no le quita el acceso: el refresh vuelve a firmar el token sin revisar `user_company`.
- La plantilla HTML de la receta (editable por el usuario) se renderiza en Puppeteer `--no-sandbox` con JS activo: riesgo de SSRF.
- El refresh token se acepta como access token (mismo secreto y payload).
- Crear una empresa no es atómico (schema → tablas → SP → initData en pasos separados).
- Front con errores de TypeScript (`fetcher` sin tipo, `string | undefined` en `RegisterCompany` y `transition.tsx`):
  `npm run build` falla.
- `typeVeretinaria.ts`: `CREATE TABLE pet` / `REFERENCES client(id)` / `ON pet(...)` sin prefijo `"__SCHEMA__".`
  (rompe el registro de veterinarias). No hay migración de `pet` para los tenants existentes.
- `getPageTree` / `getAccessRuleUser` duplicados en los repos de `PostLogin` y `Session`.
- Sin tests. Webhook `POST /whatsapp/webhook` sin verificación `X-Hub-Signature-256`. Swagger expuesto en todos los entornos.
- Typos heredados (`wathsappApi`, `utilitatios`, `Instrospect.middleware`, `typeVeretinaria`): no renombrar sin pedirlo,
  pero no repetirlos en código nuevo.
