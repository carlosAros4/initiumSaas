# Informe: Benchmark de software veterinario + plan de mejora de UI

> Investigación de las principales plataformas veterinarias del mercado y plan de mejora
> de UI/UX para el proyecto Initium (área veterinaria). Todo el contenido de fuentes externas
> está parafraseado para cumplir con licencias de contenido.

---

## 1. Qué hace el mercado (y cómo se ve)

### Vet Radar (ezyVet / IDEXX) — https://www.vetradar.com/patient-management
El estándar de oro en hospitalización. Su pantalla central es un **whiteboard / pizarra digital**:
una grilla donde cada fila es un paciente y cada columna es una franja horaria. Las tareas
(medicamentos, controles) aparecen como celdas de color que cambian de estado (pendiente, hecha,
atrasada). Vista 360° "de un vistazo". Calculadora de dosis automática, treatment sheets que se
inician solos al ingresar el paciente, y filtros para que cada rol vea solo lo suyo. Visual limpio,
mucho color funcional (no decorativo).

### Shepherd — https://www.shepherd.vet/clinical-tools/intuitive-dashboard/
Dashboard donde se ve dónde está el paciente en su visita (check-in → en consulta → listo),
SOAP activo, técnico asignado. Minimalista, foco en "menos clics".

### Digitail — https://digitail.com/features/
AI-native. SOAP generado por IA que escucha la consulta y la transcribe, app para el dueño
(pet parent), chat bidireccional, recordatorios. Diseño descrito como "navegación limpia con
mínimos clics; el nuevo personal es productivo en un turno".

### ezyVet / Provet Cloud — https://www.provet.com/product/features
Vista multi-paciente de tratamientos, monitoreo de progreso y alertas de compliance (evitar
cargos perdidos). Whiteboard con estado y responsable de cada consulta.

**Patrón común en todos:** dashboard que muestra lo crítico al primer vistazo, detalle a un clic,
color con significado clínico, y cero fricción para registrar durante la atención.

### Otras referencias consultadas
- Vetspire NOVABoard — https://www.vetspire.ai/features/nova
- OP Display (whiteboard en pantallas de clínica) — https://opdisplay.com/
- Comparativa de PIMS — https://cal.com/blog/best-veterinary-practice-management-software
- NN/g Tabs used right — https://www.nngroup.com/articles/tabs-used-right/
- Setproduct Tabs UI — https://setproduct.com/blog/tabs-ui-design
- Enterprise data tables — https://pencilandpaper.io/articles/ux-pattern-analysis-enterprise-data-tables
- Healthcare dashboard best practices — https://fuselabcreative.com/healthcare-dashboard-design-best-practices/
- Scoping review dashboards clínicos (NIH) — https://pubmed.ncbi.nlm.nih.gov/41740151/

> Nota: no se incrustan capturas de pantalla reales por derechos de autor. En su lugar se dejan
> los enlaces para verlas en vivo, descripciones precisas y CSS aplicable.

---

## 2. Dónde estamos vs. dónde están ellos

Lo que ya hicimos bien y coincide con el mercado:
- Drill-down lista → ficha completa (como Vet Radar/Shepherd).
- Panel de hospitalizados en el home con críticos destacados.
- Registro en vivo durante la atención (signos, medicamentos, exámenes).

Brechas principales frente a los líderes:
1. **No tenemos vista tipo whiteboard/timeline** de tratamientos por hora. Es LA feature estrella de hospitalización.
2. Nuestras **tablas** son planas (sin zebra, sin sticky header, sin densidad ajustable, sin estados hover claros).
3. Los **estados** (crítico/estable/pendiente) usan color pero sin un sistema visual consistente ni iconografía.
4. Faltan **gráficos de tendencia** (peso, temperatura, SpO2 a lo largo del tiempo) — estándar en dashboards clínicos.
5. La **jerarquía tipográfica** es correcta pero algo plana; falta contraste de densidad entre "escaneo rápido" y "lectura detallada".

---

## 3. Mejoras de diseño concretas (con CSS listo para usar)

### 3.1 Sistema de design tokens (ampliar `src/index.css`)

Hoy solo existen `--color-primary`, error y grises básicos. Propuesta de paleta semántica y escala:

```css
:root {
  /* Estados clínicos (semánticos) */
  --color-success: #059669;   --color-success-bg: #d1fae5;
  --color-warning: #d97706;   --color-warning-bg: #fef3c7;
  --color-danger:  #dc2626;   --color-danger-bg:  #fee2e2;
  --color-info:    #2563eb;   --color-info-bg:    #dbeafe;
  --color-critical:#b91c1c;   --color-critical-bg:#fee2e2;

  /* Escala de grises completa */
  --gray-50:#f9fafb; --gray-100:#f3f4f6; --gray-200:#e5e7eb;
  --gray-300:#d1d5db; --gray-400:#9ca3af; --gray-500:#6b7280;
  --gray-700:#374151; --gray-900:#111827;

  /* Elevación / sombras */
  --shadow-sm: 0 1px 2px rgba(16,24,40,.05);
  --shadow-md: 0 4px 12px rgba(16,24,40,.08);
  --shadow-lg: 0 12px 28px rgba(16,24,40,.12);

  /* Espaciado consistente (escala 4px) */
  --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-6:24px; --sp-8:32px;
}
```

Por qué: un sistema de tokens hace que badges, chips y bordes sean coherentes en todas las páginas,
y permite activar dark mode después con una sola capa.

### 3.2 Tablas (el mayor salto de calidad)

Las tablas clínicas deben permitir escaneo rápido: header fijo, filas con zebra sutil, hover,
alineación numérica a la derecha, y densidad ajustable.

```css
.table { width:100%; border-collapse:separate; border-spacing:0; font-size:.84rem; }

/* Header fijo al hacer scroll dentro de un panel con overflow */
.table thead th {
  position: sticky; top: 0; z-index: 1;
  background: var(--gray-50);
  text-align:left; font-size:.72rem; font-weight:700;
  text-transform:uppercase; letter-spacing:.03em; color:var(--gray-500);
  padding:.6rem .7rem; border-bottom:1px solid var(--gray-200);
}
/* Zebra + hover */
.table tbody tr:nth-child(even) { background: var(--gray-50); }
.table tbody tr:hover { background: var(--color-primary-light); }
.table tbody td { padding:.55rem .7rem; border-bottom:1px solid var(--gray-100); }

/* Números tabulares alineados (dosis, SpO2, FC) */
.table td.num { text-align:right; font-variant-numeric: tabular-nums; }

/* Densidad compacta para flowsheets */
.table.compact td, .table.compact th { padding:.35rem .5rem; }
```

Agregar un toggle de densidad (cómoda/compacta) como el treatment sheet de Vet Radar.

### 3.3 Tabs

Reglas clave (NN/g, setproduct): tabs solo para 2–6 secciones pares; indicador activo claro;
no saltar el layout al cambiar. Para toggles de "misma data, otra vista" usar segmented control.
Las tabs del perfil (Consultas/Hospitalizaciones/Documentos) están bien como tabs; el filtro
"Activos/Todos" o la densidad deberían ser segmented control.

```css
/* Tabs con indicador y transición suave */
.tab {
  padding:.7rem 1rem; border:none; background:none; cursor:pointer;
  font-size:.9rem; font-weight:600; color:var(--gray-500);
  border-bottom:2px solid transparent; transition:color .15s, border-color .15s;
}
.tab:hover { color:var(--gray-900); }
.tabActive { color:var(--color-primary); border-bottom-color:var(--color-primary); }

/* Segmented control (para "Activos / Todos", densidad, etc.) */
.segment { display:inline-flex; background:var(--gray-100); border-radius:999px; padding:3px; }
.segmentBtn { border:none; background:none; padding:.4rem .9rem; border-radius:999px;
  font-size:.82rem; font-weight:600; color:var(--gray-500); cursor:pointer; }
.segmentBtnActive { background:#fff; color:var(--color-primary); box-shadow:var(--shadow-sm); }
```

### 3.4 Botones

`ButtonInitium` ya tiene contained/outlined/text y loading. Faltan variantes semánticas
(peligro para dar de alta/eliminar) y botón-ícono consistente:

```css
.danger { background:var(--color-danger); color:#fff; }
.danger:hover { background:#b91c1c; }
.ghost { background:transparent; color:var(--color-primary); }
.ghost:hover { background:var(--color-primary-light); }
/* Botón-ícono cuadrado consistente (acciones de fila) */
.iconBtn { width:34px; height:34px; display:grid; place-items:center; border-radius:var(--radius-md); }
```

### 3.5 Badges / chips de estado (sistema unificado)

Color + forma para preatención. Unificar en un solo componente:

```css
.badge { display:inline-flex; align-items:center; gap:.3rem; font-size:.7rem; font-weight:700;
  padding:.15rem .55rem; border-radius:999px; }
.badge::before { content:''; width:6px; height:6px; border-radius:50%; background:currentColor; }
.badge.critical { color:var(--color-critical); background:var(--color-critical-bg); }
.badge.stable   { color:var(--color-success);  background:var(--color-success-bg); }
.badge.pending  { color:var(--color-warning);  background:var(--color-warning-bg); }
.badge.info     { color:var(--color-info);     background:var(--color-info-bg); }
```

El puntito de color antes del texto es lo que usan los whiteboards para lectura instantánea.

---

## 4. Mejoras de datos / funcionalidad para destacar sobre ellos

### Alto impacto (nos pone a la par de Vet Radar)
1. **Whiteboard / treatment sheet por horas**: grilla paciente × tiempo con celdas de tarea
   (medicamento/control) que cambian de estado. La feature más valorada en hospitalización.
   Se puede construir con los `vitalsLog` y `medications` que ya mockeamos.
2. **Calculadora de dosis automática** por peso al registrar un medicamento (mg/kg → dosis total).
   Diferenciador fuerte y fácil de mockear.
3. **Gráficos de tendencia** en la ficha: líneas de peso, temperatura y SpO2 en el tiempo.

### Medio impacto
4. **Plantillas de tratamiento** (hospitalización canina/felina, pre/post quirúrgico) que precargan tareas.
5. **Alertas de compliance**: resaltar medicamento atrasado o control vencido (badge rojo pulsante).
6. **Timeline unificado del paciente**: línea de tiempo con consultas, hospitalizaciones, vacunas y exámenes.

### Diferenciador (donde podemos superarlos)
7. **Portal/resumen para el dueño + integración WhatsApp** (ya empezada): enviar alta, receta y
   recordatorios por WhatsApp.
8. **Informe PDF de alta** autogenerado.
9. **Búsqueda global** (paciente/dueño/RUT) accesible desde cualquier pantalla con atajo de teclado.

---

## 5. Accesibilidad y pulido (barato y notorio)

- Foco visible en todos los interactivos (`:focus-visible` con anillo morado). Generalizarlo.
- Contraste AA en textos sobre fondos de color.
- `font-variant-numeric: tabular-nums` en toda cifra clínica para que las columnas no "bailen".
- Estados vacíos con emoji/ilustración + acción sugerida (ya existe el patrón, mantenerlo).

> Nota WCAG: la validación completa requiere pruebas manuales con lectores de pantalla y revisión
> experta; lo anterior cubre las bases automáticas.

---

## 6. Plan de implementación sugerido (orden)

1. Ampliar `src/index.css` con los tokens de estado y grises (base para todo).
2. Refactor del CSS de tablas (sticky header + zebra + hover + densidad) — impacto inmediato en todas las páginas.
3. Componente unificado `Badge`/`StatusPill` y aplicarlo en hospitalización, consultas y home.
4. Variantes `danger`/`ghost` en `ButtonInitium`.
5. Feature estrella: **whiteboard de tratamientos por hora** en la ficha de hospitalización.
6. Calculadora de dosis + gráficos de tendencia.

---

## 7. Tabla comparativa rápida

| Capacidad                         | Vet Radar | Shepherd | Digitail | ezyVet/Provet | Initium (hoy) |
|-----------------------------------|:---------:|:--------:|:--------:|:-------------:|:-------------:|
| Whiteboard / treatment sheet      |    Sí     |  Parcial |  Parcial |      Sí       |      No       |
| Ficha de paciente drill-down      |    Sí     |   Sí     |   Sí     |      Sí       |      Sí       |
| Registro en vivo en atención      |    Sí     |   Sí     |   Sí     |      Sí       |      Sí       |
| Calculadora de dosis              |    Sí     |  Parcial |  Parcial |      Sí       |      No       |
| Gráficos de tendencia             |    Sí     |  Parcial |   Sí     |      Sí       |      No       |
| SOAP con IA                       |    No     |   Sí     |   Sí     |    Parcial    |      No       |
| App / portal del dueño            |  Vía ezyVet |  Sí    |   Sí     |      Sí       |   Base (WhatsApp) |
| Integración WhatsApp              |    No     |  Parcial |  Parcial |    Parcial    |   En progreso |
| Plantillas de tratamiento         |    Sí     |   Sí     |   Sí     |      Sí       |      No       |

> "Parcial" = existe de forma limitada o requiere integración/módulo adicional, según la
> documentación pública de cada producto (parafraseada).
