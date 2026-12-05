# Pendientes críticos — Auditoría multi-tenant

> Fecha de la auditoría: 2026-11-19
> Alcance: backend NestJS (aislamiento entre empresas/schemas, permisos, sesión) + scripts de BD.
> Resultado general: **no se encontró acceso de una empresa al schema de otra**. Sí hay escaladas de privilegio
> dentro de una empresa, fuga de datos de usuarios entre empresas y un bug que rompe el registro de veterinarias.

Orden sugerido: 1 → 2 → 3 → 4 → 5 → 6.

---

## 1. 🔴 Registro de veterinarias roto (`pet` fuera del schema)

**Archivo:** `backend/src/service-capability/registerCompany/utils/typeVeretinaria.ts` (cambio sin commit)

**Problema**
- `CREATE TABLE pet (...)`, `REFERENCES client(id)` y `CREATE INDEX ... ON pet(client_id)` no llevan el prefijo `"__SCHEMA__".`.
- El script apunta a `public.client`, que no existe → el SQL falla → `ROLLBACK`.
- `Register.service.ts` ejecuta los pasos por separado (createSchema → insertTablescompany → insertCompanyVeterinaria → …),
  así que queda un **schema huérfano** y la empresa no se crea.
- Las veterinarias existentes **no tienen tabla `pet`**, por lo que el módulo `Pets` falla para ellas.

**Solución**
- [ ] Agregar el prefijo `"__SCHEMA__".` en `CREATE TABLE`, `REFERENCES` y `CREATE INDEX` de `pet`.
- [ ] Crear `database/migrations/add_pet_table.sql` que recorra los tenants `VETERINARY` (modelo: `add_client_table.sql`, con `format('%I')` e `IF NOT EXISTS`).
- [ ] Probar el registro de una empresa veterinaria nueva de punta a punta.

---

## 2. 🔴 Cualquier usuario puede convertirse en "Creador" (dueño)

**Archivos**
- `backend/src/service-capability/PostLogin/implements/post-login.repository.impl.ts` (`getAccessRuleUser`, ~línea 147)
- `backend/src/service-capability/Session/implements/session.repository.impl.ts` (`getAccessRuleUser`)
- `backend/src/service-capability/Settings/service/profiles.service.ts`
- `backend/src/service-capability/Settings/implements/profiles.repository.impl.ts`
- `backend/src/service-capability/registerCompany/utils/initCompany.ts` (tabla `profile`)

**Problema**
- Se considera dueño a quien tenga un perfil cuyo **nombre** sea `'Creador'` (`p.name = 'Creador'`). Ese perfil recibe **todas** las `access_rule`.
- `profile.name` **no tiene `UNIQUE`** y ningún endpoint bloquea ese nombre.
- Cualquier usuario autenticado de la empresa puede:
  1. `POST settings/profiles` con `name: "Creador"` → crear un segundo perfil "Creador".
  2. `PUT settings/users/<su id>/profiles` con ese `profileId` → asignárselo y obtener acceso total.
  3. `PUT settings/profiles/<id Creador>` → renombrar el perfil Creador real y **dejar al dueño sin acceso**.
  4. `DELETE settings/profiles/<id Creador>` → borrarlo.
  5. Asignarse el `profileId` del Creador real (solo se oculta en los listados, no se bloquea al asignar).

**Solución**
- [ ] Identificar al Creador por algo que no se pueda editar: columna `is_owner BOOLEAN` o `system BOOLEAN` en `profile`, no por nombre.
- [ ] En `profiles.service`: rechazar crear, editar o borrar perfiles de sistema y el nombre `Creador` (sin importar mayúsculas).
- [ ] En `assignProfilesToUser`: rechazar `profileIds` que sean del perfil de sistema.
- [ ] Agregar `UNIQUE (name, branch_id)` en `profile` (`initCompany.ts` + migración).
- [ ] Validar que los `accessKeys` de `createProfile` y `updateProfile` existan en `CONFIG_MAIN.access_rule` y correspondan a páginas `branch` visibles para el tipo de empresa (como ya hace `global-access.service`).

---

## 3. 🔴 El backend no valida permisos (`access_rule`)

**Problema**
- No existe ningún `Guard` (`UseGuards`, `CanActivate`) en todo el backend.
- Las `access_rule` solo filtran el menú y los botones en el front (`access('branches.new')`).
- Cualquier usuario con sesión en una empresa puede llamar directo a **todos** los endpoints: `settings/*` (usuarios, perfiles,
  sucursales, accesos globales, recetas), `clients`, `pets`, `sales-company`, etc.

**Solución**
- [ ] Crear un decorador `@RequireAccess('settingsAccessBranch')` y un `AccessGuard` que lea las `accessRules` de la sesión
      (Redis `accessRules` o recalculadas con `getAccessRuleUser`) y responda 403 si falta la key.
- [ ] Aplicarlo primero en todo `Settings`:
  - `settings/users`, `settings/profiles` → `settingsAccessBranch`
  - `settings/branches` → `branches` (+ `branches.new` en POST, `branches.profile` en usuarios de sucursal)
  - `settings/global-access` → `globalAccess`
  - `settings/prescription` → `prescription`
  - `settings/doctor-signature` → `doctor-signature`
- [ ] Después en el resto de módulos de negocio.
- [ ] Documentar en `CLAUDE.md` (Paso 3) que todo endpoint nuevo lleva `@RequireAccess`.

---

## 4. 🔴 Fuga de datos de usuarios entre empresas

**Archivos**
- `backend/src/service-capability/Settings/implements/users.repository.impl.ts` (`searchUsersNotInCompany`, `addUserToCompany`)
- `backend/src/service-capability/Settings/service/users.service.ts` (`createUserAndAddToCompany`)

**Problema**
- `GET settings/users/search?q=a` busca con `ILIKE '%q%'` en `CONFIG_MAIN.users` **sin filtrar por empresa** y devuelve
  nombre, apellido, email y RUT de usuarios de **cualquier empresa** (10 por consulta, repetible con otros términos).
- `POST settings/users { userId }` agrega a la empresa a **cualquier usuario del sistema por id**, sin su consentimiento.
- `POST settings/users/create` responde 409 con `existingUser` (nombre, email, RUT) cuando el RUT ya existe → sirve para consultar datos por RUT.

**Solución**
- [ ] Reemplazar la búsqueda parcial por **RUT exacto** (válido con `validateRut`) y devolver solo lo mínimo (nombre enmascarado o solo "existe / no existe").
- [ ] No devolver `existingUser` completo en el 409.
- [ ] (Ideal) Agregar a otra empresa mediante una **invitación** que el usuario acepta, en vez de agregarlo directo por `userId`.
- [ ] Proteger estos endpoints con el guard del punto 3.

---

## 5. 🟠 Bloquear o sacar a un usuario no le quita el acceso

**Archivos**
- `backend/src/service-capability/Session/service/session.service.ts` (`refreshToken`, `generateTokens`, `selectCompany`)
- `backend/src/service-capability/Session/implements/session.repository.impl.ts` (`getCompanies`)
- `backend/src/core/middlewares/introspect/Instrospect.middleware.ts`

**Problema**
- `refreshToken` vuelve a firmar el mismo payload (incluido `tenant_id`) **sin revisar** que el usuario siga en `user_company` ni que no esté `blocked`.
- El refresh es deslizante (7 días cada vez), así que un usuario bloqueado o despedido **mantiene el acceso indefinidamente**.
- `Session.getCompanies` (usado por `POST session/company`) **no filtra `uc.blocked`**, a diferencia de PostLogin.
- Logout solo borra cookies; el `session_id` no se invalida en Redis ni se revisa en `IntrospectMiddleware`.

**Solución**
- [ ] En `refreshToken`: si el token trae tenant, verificar en BD que exista `user_company` con `blocked = false` y `company.active`.
      Si trae `branch_id`, revisar `user_branch` activo y no bloqueado. Si falla → 401 y limpiar cookies.
- [ ] Agregar `AND uc.blocked = FALSE` en `Session.getCompanies`.
- [ ] Logout: borrar las claves `session_id:*` en Redis. En `IntrospectMiddleware`, rechazar tokens cuyo `session_id` ya no exista.
- [ ] Revisar también `users.blocked` global en `CONFIG_MAIN.users`.

---

## 6. 🟠 SSRF en la generación de PDF (receta digital)

**Archivos**
- `backend/src/core/utils/document/index/sectionPDF.ts`
- `backend/src/service-capability/Settings/controllers/prescription.controller.ts` (`PUT settings/prescription` permite subir `content`)

**Problema**
- La plantilla HTML la edita la empresa y se renderiza con `puppeteer.launch({ args: ['--no-sandbox', ...] })` y
  `page.setContent(html)` con **JavaScript activo y red libre**.
- Una plantilla con `<script>fetch('http://host-interno/...')</script>` o `<img src="http://169.254.169.254/...">` puede hacer
  peticiones a la red interna del servidor y mostrar la respuesta en el PDF.

**Solución**
- [ ] `await page.setJavaScriptEnabled(false)` antes de `setContent`.
- [ ] `await page.setRequestInterception(true)` y abortar todo lo que no sea `data:` (las imágenes como la firma ya van en base64).
- [ ] Sanitizar el HTML subido (quitar `<script>`, `<iframe>`, `<object>`, atributos `on*`).
- [ ] Reutilizar una instancia de browser en vez de lanzar uno por PDF (rendimiento).

---

## Otros (medio/bajo) — para después

- [ ] **El refresh token sirve como access token**: mismo secreto y payload. Agregar `typ: 'access' | 'refresh'` al payload (o usar un secreto distinto) y validarlo en `IntrospectMiddleware`.
- [ ] **Creación de empresa no atómica** (`Register.service.ts`): ejecutar schema + tablas + SP + initData en **una sola transacción** con el mismo `client`. Si falla, `DROP SCHEMA ... CASCADE`.
- [ ] **El nombre del schema se expone**: `tenant_id` va al front en login, post-login y `session/company`. Quitarlo de los DTO de respuesta y usar `company.id`.
- [ ] **Defensa en profundidad**: en `SessionContextService.getTenant()`, validar el formato con regex `^[A-Z0-9]{0,10}_\d{14}$` antes de devolverlo.
- [ ] Agregar `KEY_TENANT_ID` (y `REDIS_*`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `DOMAIN_COOKIE`) a `.env.example`.
- [ ] Webhook `POST /whatsapp/webhook`: validar `X-Hub-Signature-256`. En `GET`, fallar si `WHATSAPP_WEBHOOK_VERIFY_TOKEN` no está definido.
- [ ] Swagger (`api/docs`) solo fuera de producción.
- [ ] Quitar la duplicación de `getPageTree` / `getAccessRuleUser` entre `PostLogin` y `Session`.
- [ ] Front: corregir los 51 errores de TypeScript para que `npm run build` funcione.
