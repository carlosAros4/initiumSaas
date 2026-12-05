# Módulo WhatsApp — Configuración de WhatsApp Business

Documento de referencia **genérico y reutilizable** para integrar la configuración de
WhatsApp Business (Meta Cloud API) en cualquier SaaS. No asume una arquitectura concreta;
describe en detalle qué necesita el **frontend** y la **base de datos**, sin incluir código.

---

## 1. Objetivo del módulo

Permitir que cada cuenta/empresa conecte su cuenta de **WhatsApp Business (Meta Cloud API)**
guardando los datos mínimos de conexión para poder enviar mensajes desde la plataforma.

Datos que gestiona el módulo:

| Dato | Descripción | Dónde se obtiene (Meta for Developers) |
|------|-------------|-----------------------------------------|
| Versión de la API | Versión de la Graph API (ej. `v21.0`) | Changelog de versiones de la Graph API |
| ID del número de teléfono | Phone Number ID de la cuenta de WhatsApp | WhatsApp → Configuración de la API |
| Token de acceso | Token temporal o permanente del sistema | WhatsApp → Configuración de la API |

Características clave:

- Una configuración por cuenta/empresa (registro único).
- El token es **información sensible** y debe tratarse con cuidado especial.
- Se administra desde un área privada (requiere sesión).

---

## 2. Base de datos (detalle, sin código)

### 2.1 Entidad: configuración de WhatsApp

Se necesita una entidad/tabla que almacene **un registro por cuenta o empresa**. Es una tabla
de configuración, no transaccional: se crea/actualiza (upsert), rara vez se borra.

**Campos sugeridos:**

| Campo | Tipo lógico | Obligatorio | Valor por defecto | Descripción |
|-------|-------------|-------------|-------------------|-------------|
| Identificador | Entero / UUID | Sí (PK) | — | Clave primaria del registro |
| Referencia de cuenta | Entero / UUID (FK) | Sí* | — | Vincula la config a la empresa/cuenta. *Solo si el modelo es multi-cuenta en una misma tabla |
| Versión de la API | Texto corto (hasta ~20) | Sí | `v21.0` | Versión de la Graph API |
| ID del número de teléfono | Texto (hasta ~50, numérico) | Sí | — | Phone Number ID de Meta |
| Token de acceso | Texto largo | Sí | — | Token de conexión (guardar cifrado) |
| Activo | Booleano | Sí | `verdadero` | Habilita/deshabilita la integración |
| Fecha de creación | Fecha y hora | Sí | ahora | Auditoría |
| Fecha de actualización | Fecha y hora | Sí | ahora | Auditoría; se actualiza en cada guardado |

### 2.2 Reglas y restricciones

- **Unicidad**: un solo registro de configuración por cuenta/empresa.
  - Si cada cuenta tiene su propio espacio aislado (schema/base separada): basta con forzar
    una única fila (p. ej. restricción de fila única).
  - Si todas las cuentas comparten la misma tabla: añadir **restricción única** sobre la
    referencia de cuenta (una config por cuenta).
- **Integridad**: si existe referencia de cuenta, debe ser clave foránea hacia la tabla de
  empresas/cuentas, con borrado en cascada (si se elimina la cuenta, se elimina su config).
- **Longitudes**: dimensionar el token como texto largo; los tokens de Meta pueden ser extensos.
- **Auditoría**: mantener siempre `creado` y `actualizado`.

### 2.3 Seguridad del token (muy importante)

- **Nunca** almacenar el token en texto plano si se puede evitar: cifrarlo en reposo
  (cifrado simétrico con clave gestionada) o delegarlo a un gestor de secretos.
- **Nunca** registrarlo en logs ni devolverlo completo en respuestas de lectura; al leer,
  devolver el token **enmascarado** (p. ej. mostrar solo los últimos caracteres) salvo que el
  usuario pida explícitamente editarlo.
- Transportarlo siempre por canal cifrado (HTTPS y, si aplica, cifrado de payload adicional).

### 2.4 Operaciones de datos esperadas

| Operación | Descripción |
|-----------|-------------|
| Leer configuración | Obtener la config actual de la cuenta; devolver vacío/nulo si no existe |
| Crear/actualizar (upsert) | Guardar la config; si ya existe, actualizarla; si no, crearla |
| (Opcional) Activar/desactivar | Cambiar el campo `activo` sin borrar los datos |

### 2.5 Cómo aplicar los cambios de esquema

- **Cuentas nuevas**: incluir la creación de la tabla en el script/proceso de inicialización
  de una nueva cuenta o empresa.
- **Cuentas existentes**: ejecutar una migración que cree la tabla donde falte, sin afectar
  datos existentes (creación idempotente / "crear si no existe").

---

## 3. Frontend (detalle, sin código)

### 3.1 Pantalla: Configuración de WhatsApp

Una página dentro del área privada (requiere sesión) con un formulario de configuración y
un mini-manual de ayuda.

**Elementos del formulario:**

| Campo | Tipo de control | Validación | Notas de UX |
|-------|-----------------|-----------|-------------|
| Versión de la API | Texto | Obligatorio | Valor inicial sugerido `v21.0` |
| ID del número de teléfono | Texto numérico | Obligatorio; solo dígitos | Filtrar entrada no numérica al escribir |
| Token de acceso | Campo tipo contraseña | Obligatorio | Botón "mostrar/ocultar"; `autocomplete` desactivado |

**Acciones:**

- Botón **Guardar configuración** con estado de carga (deshabilitado mientras guarda).

### 3.2 Estados de la pantalla

| Estado | Comportamiento |
|--------|----------------|
| Cargando | Mostrar indicador (spinner) mientras se obtiene la config existente |
| Con datos | Precargar el formulario con la config guardada |
| Vacío | Formulario con valores por defecto (versión API sugerida) |
| Guardando | Botón en estado "cargando"; evitar doble envío |
| Éxito | Alerta de éxito; refrescar los datos mostrados |
| Error | Alerta de error con mensaje claro (validación o fallo del servicio) |

### 3.3 Validación en el cliente

- Validar los tres campos obligatorios **antes** de enviar.
- Mensajes específicos por campo (versión, ID de teléfono, token).
- El campo de teléfono acepta únicamente dígitos.

### 3.4 Flujo de interacción

1. Al abrir la pantalla, se **lee** la configuración existente y se precarga el formulario.
2. El usuario edita los campos.
3. Al **guardar**, se validan los campos y se envía la configuración al backend.
4. En éxito: mostrar confirmación y refrescar.
5. En error: mostrar alerta sin perder lo escrito.

### 3.5 Mini-manual de ayuda (contenido recomendado en pantalla)

Incluir una guía breve con enlaces oficiales para obtener los datos desde
**Meta for Developers**:

1. **Crear una app de tipo "Negocios"** y agregarle el producto **WhatsApp**.
2. **Obtener el ID del número de teléfono** (Phone Number ID) en *WhatsApp → Configuración de la API*.
3. **Copiar el token de acceso**: temporal para pruebas, o permanente (usuario del sistema) para producción.
4. **Identificar la versión de la API** en el changelog de versiones de la Graph API; usar la más reciente.

> El token se muestra oculto por seguridad.

### 3.6 Consideraciones de UX y seguridad en el front

- El token nunca debe quedar visible por defecto ni copiarse a logs/consola.
- Al mostrar una config ya guardada, considerar mostrar el token **enmascarado**.
- Mensajes de error claros y accionables; no exponer detalles internos del servidor.
- Accesibilidad: labels asociados a inputs, botón "mostrar/ocultar" con etiqueta accesible,
  foco y estados de carga perceptibles.

---

## 4. Contrato de datos (conceptual)

Sin atarse a nombres de campos concretos, el intercambio frontend ↔ backend maneja:

**Lectura (obtener configuración):**
- Versión de la API
- ID del número de teléfono
- Token (idealmente enmascarado)
- Activo (opcional)

**Escritura (guardar configuración):**
- Versión de la API (obligatorio)
- ID del número de teléfono (obligatorio)
- Token (obligatorio)
- Activo (opcional)

> Convención habitual: la interfaz de usuario y la API usan nombres "amigables"
> (p. ej. *apiVersion*, *phoneNumberId*), mientras la base de datos puede usar otra
> convención de nombres. La correspondencia entre ambos se define en la capa de acceso a datos.

---

## 5. Pendientes / TODOs

- [ ] Definir si el modelo es una tabla compartida (con referencia de cuenta) o aislada por cuenta.
- [ ] Crear la tabla de configuración con los campos y restricciones de la sección 2.
- [ ] Añadir la creación de la tabla al proceso de alta de cuentas nuevas.
- [ ] Migrar las cuentas existentes (creación idempotente).
- [ ] Definir estrategia de **cifrado/enmascarado del token** (reposo y respuestas de lectura).
- [ ] Construir la pantalla de configuración con los estados y validaciones de la sección 3.
- [ ] (Opcional) Acción de "probar conexión" que envíe un mensaje de verificación vía Cloud API.
```