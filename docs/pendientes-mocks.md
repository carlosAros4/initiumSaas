# Pendientes — Módulos con datos mock

> Fecha: 2026-12-04
> Alcance: pantallas del front que todavía usan datos simulados (o están vacías) y necesitan backend real.
> Al conectar una pantalla a la API, moverla fuera de `front/src/sections/private/pages/nuevas/` y quitar su badge "Esta página es un mock".

Resumen de estado:

| Módulo | Key `componentRegistry` | Estado |
|---|---|---|
| Inicio (panel de hospitalizados) | `home` / `Home.tsx` | 🔴 100 % mock |
| Hospitalización | `Hospitalization` | 🔴 100 % mock |
| Consultas médicas | `medicalConsultation` | 🔴 100 % mock |
| Ficha de mascota (`Animals`) | `animalProfile` | 🟡 mixto (vacunas, desparasitaciones y edición reales; el resto mock) |
| Productos | `productos`, `ventasProductos` | ⚪ vacía (placeholder) |
| WhatsApp (config) | `whatsApp` | 🟢 API real, solo falta quitar el badge "mock" y moverla de `nuevas/` |

Mocks fuente: `nuevas/animals/animals.mock.ts` y `nuevas/clinical/clinical.mock.ts`
(ruta base: `front/src/sections/private/pages/`).

---

## 1. 🔴 Consultas médicas (`nuevas/clinical/MedicalConsultation.tsx`, `ConsultationDetailPage.tsx`)

Usa `clinical.mock.ts`: `getConsultations`, `getConsultation`, `createConsultation`, `updateConsultation`,
`addConsultExam`, `addConsultPrescription`, `addConsultDocument`, `finalizeConsultation`.

- [ ] Tabla `consultation` en el schema del tenant (`initCompany.ts`/`typeVeretinaria.ts` + migración). Con `branch_id`, `pet_id`, `vet_user_id`, tipo, estado, fechas.
- [ ] Tablas hijas: exámenes de laboratorio, recetas (ítems), documentos adjuntos.
- [ ] Módulo backend `Consultations` (GET lista con filtros sucursal/veterinario/tipo, GET `:id`, POST, PUT `:id`, POST `:id/finalize`, sub-recursos exams/prescriptions/documents).
- [ ] Reemplazar las constantes `BRANCHES` y `VETS` por datos reales (sucursales del tenant y usuarios con rol veterinario). Hoy `createConsultation` usa `VETS[0]` y `BRANCHES[0]` fijos: debe usar el usuario y la sucursal de la sesión.
- [ ] Almacenamiento real de documentos adjuntos (hoy solo metadatos simulados).
- [ ] Integrar con la receta real ya existente (`settings/prescription`, firma del doctor) en vez de `Prescription` mock.
- [ ] Página `page` + `access_rule` en `INSERT_CONFIG_MAIN.sql` y migración (verificar que `medicalConsultation` ya esté, y definir acciones: `.new`, `.finalize`).

## 2. 🔴 Hospitalización (`nuevas/clinical/Hospitalization.tsx`, `HospitalizationDetailPage.tsx`, `components/HospitalizationDetail.tsx`)

Usa `clinical.mock.ts`: `getHospitalizations`, `getHospitalization`, `dischargeHospitalization`,
`addEvolutionNote`, `addMedication`, `addVitalSign`, `addExam`, `addPrescription`, `addFluid`.

- [ ] Tabla `hospitalization` (estado: En curso / Crítico / Estable / Alta, fecha ingreso/alta, `branch_id`, `pet_id`).
- [ ] Tablas hijas: notas de evolución, medicación administrada, signos vitales/controles horarios, exámenes, fluidoterapia, recetas.
- [ ] Módulo backend `Hospitalizations` (lista, detalle, alta, y un POST por cada sub-registro).
- [ ] Nota: `HospitalizationDetail` está duplicado en `nuevas/animals/components/` y `nuevas/clinical/components/` con tipos distintos (`Hospitalization` vs `HospitalizationCase`). Unificar tipos al crear los DTO.
- [ ] Decidir si hay estado "alta" automático y quién puede darla (permiso `hospitalization.discharge`).

## 3. 🔴 Inicio / Home (`home/Home.tsx`, `home/HospitalizedPanel.tsx`)

- [ ] `HospitalizedPanel` consume `getHospitalizations()` del mock → pasar al endpoint real de Hospitalización (depende del punto 2).
- [ ] Quitar el badge "Esta página es un mock" de `Home.tsx`.
- [ ] Agregar resúmenes reales al dashboard (consultas del día, vacunas por vencer, etc.) si se quieren; hoy solo hay el panel de hospitalizados.
- [ ] Nota: la key `home` del registry apunta a `AnimalsSearch` (buscador de mascotas), no a `Home.tsx`. Confirmar cuál debe ser la página de inicio; `Home.tsx` hoy no está registrada.

## 4. 🟡 Ficha de mascota (`nuevas/animals/Animals.tsx`)

Ya real: detalle de mascota, vacunas, desparasitaciones y edición (módulo `Pets`).
Sigue en mock (vía `getAnimalProfile` de `animals.mock.ts`, ver comentario "Datos mock" en `Animals.tsx:59`):

- [ ] **Enfermedades** (`profile.diseases`) — tabla + CRUD.
- [ ] **Alergias** (`profile.allergies`) — tabla + CRUD.
- [ ] **Cirugías** (`profile.surgeries`) — tabla + CRUD.
- [ ] **Consultas** del paciente (`profile.consultations`) — salen del módulo Consultas (punto 1): endpoint `GET pets/:id/consultations`.
- [ ] **Hospitalizaciones** del paciente (`profile.hospitalizations`) — salen del punto 2: `GET pets/:id/hospitalizations`.
- [ ] **Documentos** (`profile.documents`) — almacenamiento de archivos + filtro por origen (`DOC_SOURCES`).
- [ ] **Recetas** desde la ficha: `handleSavePrescription` solo hace `console.log` ("Receta creada (mock)", `Animals.tsx:142`). Conectar con el POST real.
- [ ] **Alta de hospitalización** desde la ficha: también solo local (`Animals.tsx:147`).
- [ ] Reemplazar `searchAnimals` mock en `clinical/components/SelectPatientModal.tsx` por el buscador real de mascotas (el que ya usa `AnimalsSearch` con `fetcher`).
- [ ] Quitar `profile` mock completo, el `Promise.all` con `getAnimalProfile` y el aviso "Mock" (`s.mockNote`, `Animals.tsx:265`).

## 5. ⚪ Productos (`Products/Productos.tsx`)

Componente placeholder (imprime "productos"). Registrado dos veces: `productos` y `ventasProductos`.

- [ ] Definir alcance: catálogo de productos/servicios para ventas (el CLAUDE.md lo menciona como "ventas").
- [ ] Tabla `product` en el schema del tenant + migración; módulo backend `Products`.
- [ ] UI real (listado con `DataTable`, crear/editar, stock/precio) y página/`access_rule` en la BD.
- [ ] Decidir si `productos` y `ventasProductos` son la misma página o dos distintas.

## 6. 🟢 WhatsApp (`nuevas/whatsApp/WhatsApp.tsx`)

Ya usa la API real (`GET/PUT settings/whatsapp`).

- [ ] Quitar el badge "Esta página es un mock" (`WhatsApp.tsx:86`) y mover la pantalla fuera de `nuevas/`.
- [ ] Revisar que el token no vuelva completo al front (regla de seguridad del proyecto): hoy `data.token` se carga en el formulario.
- [ ] Verificación `X-Hub-Signature-256` del webhook (pendiente ya listado en CLAUDE.md).

---

## Tareas transversales

- [ ] Mover las pantallas conectadas fuera de `pages/nuevas/` y actualizar `componentRegistry.ts` (hoy tiene un `import type` de `Hospitalization` sin uso).
- [ ] Eliminar `animals.mock.ts` y `clinical.mock.ts` cuando ya nada los importe.
- [ ] Tipos de respuesta del front = DTO del backend (hoy hay duplicados: `Prescription`, `LabExam`, `HourlyControl`, `MedicationLog` existen en ambos mocks con formas distintas).
- [ ] Agregar los nuevos endpoints a `.postman.json`.
- [ ] Respetar el checklist de página nueva del `CLAUDE.md` (page + access_rule + migración + tablas en `initCompany.ts`/`typeVeretinaria.ts` + migración tenants existentes).
- [ ] Todos los endpoints nuevos deben validar `access_key` (no existen guards hoy) y tomar tenant/sucursal solo de la sesión.

## Orden sugerido

1. Consultas médicas (base de la mayoría de datos clínicos).
2. Hospitalización.
3. Ficha de mascota: antecedentes (enfermedades, alergias, cirugías), luego consultas/hospitalizaciones/documentos/recetas.
4. Home (se resuelve casi solo tras 2).
5. Productos.
6. Limpieza de WhatsApp y de los mocks.
