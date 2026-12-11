# Pendientes — Módulos con datos mock

> Fecha: 2026-12-04 · actualizado 2026-12-08: Consultas médicas, Hospitalización, panel del inicio y WhatsApp conectados a la API.
> Ya no quedan pantallas con datos simulados: `pages/nuevas/` y `clinical.mock.ts` se eliminaron.

| Módulo | Key `componentRegistry` | Ubicación (`front/src/sections/private/pages/`) | Estado |
|---|---|---|---|
| Ficha de mascota + buscador | `home`, `animalProfile` | `animals/` | 🟢 API real (`pets/...`) |
| Consultas médicas | `medicalConsultation` | `clinical/MedicalConsultation.tsx` | 🟢 API real |
| Hospitalización | `Hospitalization` | `clinical/Hospitalization.tsx` | 🟢 API real |
| Inicio (panel de hospitalizados) | — (no registrada) | `home/Home.tsx` | 🟢 API real, ver pendiente 1 |
| WhatsApp (config) | `whatsApp` | `settings/module/whatsApp/` | 🟢 API real (`settings/whatsapp`) |
| Productos | `productos`, `ventasProductos` | `Products/Productos.tsx` | ⚪ vacía (placeholder) — postergado |

## Qué se conectó (2026-12-08)

**Backend (módulo `Pets`)**
- Vistas globales: `GET consultations` (en curso + 90 días), `GET consultations/:id`, `POST consultations` (abre una consulta EN CURSO solo con el paciente),
  `GET hospitalizations` (en curso + altas de 30 días), `GET hospitalizations/:id`. Devuelven el paciente (`patient`).
- Por mascota: `PUT pets/:petId/consultations/:id/finalize`, `POST pets/:petId/hospitalizations/:id/notes`,
  `POST|PUT pets/:petId/hospitalizations/:id/exams[/:examId]`. El estado clínico y la dieta van por `PUT pets/:petId/hospitalizations/:id`.
- BD (`pet-clinical-ddl.ts` → migración generada `add_pet_clinical_tables.sql`): consulta con `type`, `status`, `body_condition`, `differentials`,
  `next_control_at`, `finished_at`; hospitalización con `clinical_status` y `diet`; controles con `spo2`, `blood_pressure`, `glucose_mg_dl`;
  medicamentos con `status`; tablas nuevas `pet_hospitalization_note` y `pet_hospitalization_exam`.
- Sucursal y veterinario/autor salen siempre de la sesión (se eliminaron los selectores mock `BRANCHES`/`VETS`).

**Backend (módulo `Settings`)**: `GET/PUT settings/whatsapp`. Tabla `whatsapp_config` (una fila por empresa), token cifrado con AES-256-GCM
(`core/utils/secret.utils.ts`, variable `KEY_SECRETS`). El token nunca vuelve al front: solo `hasToken` y `tokenHint` (últimos 4).

**BD global**: páginas y `access_rule` en `INSERT_CONFIG_MAIN.sql` + `add_clinical_pages.sql`
(`medicalConsultation`, `.new`, `.finalize`; `hospitalization`, `.discharge`; `whatsapp`).

## Pendientes

1. [ ] **Página de inicio**: la key `home` abre el buscador de mascotas (`AnimalsSearch`). `Home.tsx` (bienvenida + panel de hospitalizados)
   está conectado pero no registrado. Decidir si el panel va en el inicio, en el buscador o en otra página.
2. [ ] **Productos**: definir alcance (catálogo producto/servicio, precio, stock), tabla `product` + migración, módulo backend y UI.
   Decidir si `productos` y `ventasProductos` son la misma página.
3. [ ] **Permisos en el backend**: los endpoints nuevos (como todos) no validan `access_key`; `medicalConsultation.finalize` y
   `hospitalization.discharge` solo esconden botones. Depende de crear guards (pendiente crítico del CLAUDE.md).
4. [ ] **WhatsApp**:
   - `prescription.service.ts` (`createPrescription`) todavía envía una plantilla de prueba con un token y un número fijos. Debe usar
     `whatsapp_config` de la empresa (descifrando con `decryptSecret`) y el teléfono del tutor. El token fijo ya está en el historial de git:
     revocarlo en Meta.
   - Verificación `X-Hub-Signature-256` del webhook.
5. [ ] Hospitalización: el mock tenía fluidoterapia, mucosas y escala de dolor, pero la pantalla no los mostraba; no se implementaron.
   Agregar si se necesitan.
6. [ ] Si el volumen de archivos crece, pasar `pet_document.content` a almacenamiento de objetos (S3/MinIO).
