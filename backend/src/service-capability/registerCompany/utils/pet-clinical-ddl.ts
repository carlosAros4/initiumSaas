/**
 * DDL de la historia clínica de la mascota (solo veterinarias).
 * Se usa al registrar la empresa (typeVeretinaria.ts) y la migración para los tenants
 * existentes, database/migrations/add_pet_clinical_tables.sql, se GENERA desde aquí con
 * `node backend/scripts/build-pet-clinical-migration.mjs` (regenerarla si cambias este archivo).
 *
 * Todo objeto va con el prefijo "__SCHEMA__". y con IF NOT EXISTS (idempotente).
 * Sucursal y veterinario (branch_id / vet_user_id) se toman siempre de la sesión.
 */
export const PET_CLINICAL_DDL = `
-- =========================================
-- TABLE: pet_disease (enfermedades / diagnósticos de base)
-- status: ACTIVE | TREATMENT | CHRONIC | RESOLVED
-- =========================================
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_disease (
    id            SERIAL PRIMARY KEY,
    pet_id        BIGINT NOT NULL,
    branch_id     INT,
    vet_user_id   INT,
    name          VARCHAR(150) NOT NULL,
    diagnosed_at  DATE NOT NULL,
    status        VARCHAR(10) NOT NULL DEFAULT 'ACTIVE',
    notes         VARCHAR(500),
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_disease_pet    FOREIGN KEY (pet_id)      REFERENCES "__SCHEMA__".pet(id),
    CONSTRAINT fk_pet_disease_branch FOREIGN KEY (branch_id)   REFERENCES "__SCHEMA__".branch(id),
    CONSTRAINT fk_pet_disease_vet    FOREIGN KEY (vet_user_id) REFERENCES "__SCHEMA__".users(id),
    CONSTRAINT chk_pet_disease_status CHECK (status IN ('ACTIVE', 'TREATMENT', 'CHRONIC', 'RESOLVED'))
);
CREATE INDEX IF NOT EXISTS idx_pet_disease_pet ON "__SCHEMA__".pet_disease (pet_id);

-- =========================================
-- TABLE: pet_allergy (alergias)
-- severity: MILD | MODERATE | SEVERE
-- =========================================
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_allergy (
    id            SERIAL PRIMARY KEY,
    pet_id        BIGINT NOT NULL,
    vet_user_id   INT,
    allergen      VARCHAR(150) NOT NULL,
    reaction      VARCHAR(255),
    severity      VARCHAR(10) NOT NULL DEFAULT 'MILD',
    notes         VARCHAR(500),
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_allergy_pet FOREIGN KEY (pet_id)      REFERENCES "__SCHEMA__".pet(id),
    CONSTRAINT fk_pet_allergy_vet FOREIGN KEY (vet_user_id) REFERENCES "__SCHEMA__".users(id),
    CONSTRAINT chk_pet_allergy_severity CHECK (severity IN ('MILD', 'MODERATE', 'SEVERE'))
);
CREATE INDEX IF NOT EXISTS idx_pet_allergy_pet ON "__SCHEMA__".pet_allergy (pet_id);

-- =========================================
-- TABLE: pet_surgery (cirugías / procedimientos)
-- =========================================
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_surgery (
    id            SERIAL PRIMARY KEY,
    pet_id        BIGINT NOT NULL,
    branch_id     INT,
    vet_user_id   INT,
    name          VARCHAR(150) NOT NULL,
    performed_at  DATE NOT NULL,
    surgeon       VARCHAR(150),          -- cirujano (texto libre: puede ser externo)
    anesthesia    VARCHAR(150),
    notes         VARCHAR(1000),
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_surgery_pet    FOREIGN KEY (pet_id)      REFERENCES "__SCHEMA__".pet(id),
    CONSTRAINT fk_pet_surgery_branch FOREIGN KEY (branch_id)   REFERENCES "__SCHEMA__".branch(id),
    CONSTRAINT fk_pet_surgery_vet    FOREIGN KEY (vet_user_id) REFERENCES "__SCHEMA__".users(id)
);
CREATE INDEX IF NOT EXISTS idx_pet_surgery_pet ON "__SCHEMA__".pet_surgery (pet_id);

-- =========================================
-- TABLE: pet_consultation (consulta médica)
-- =========================================
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_consultation (
    id             SERIAL PRIMARY KEY,
    pet_id         BIGINT NOT NULL,
    branch_id      INT,
    vet_user_id    INT,
    consulted_at   TIMESTAMP NOT NULL DEFAULT NOW(),
    reason         VARCHAR(255) NOT NULL,
    anamnesis      TEXT,
    temperature_c  NUMERIC(4,1),
    heart_rate     INT,
    resp_rate      INT,
    weight_kg      NUMERIC(6,2),
    physical_exam  TEXT,
    diagnosis      TEXT,
    treatment      TEXT,
    prognosis      VARCHAR(255),
    created_at     TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_consultation_pet    FOREIGN KEY (pet_id)      REFERENCES "__SCHEMA__".pet(id),
    CONSTRAINT fk_pet_consultation_branch FOREIGN KEY (branch_id)   REFERENCES "__SCHEMA__".branch(id),
    CONSTRAINT fk_pet_consultation_vet    FOREIGN KEY (vet_user_id) REFERENCES "__SCHEMA__".users(id),
    CONSTRAINT chk_pet_consultation_weight CHECK (weight_kg IS NULL OR weight_kg > 0)
);
CREATE INDEX IF NOT EXISTS idx_pet_consultation_pet ON "__SCHEMA__".pet_consultation (pet_id, consulted_at DESC);

-- Exámenes complementarios de la consulta (status: NORMAL | ALTERED | PENDING)
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_consultation_exam (
    id               SERIAL PRIMARY KEY,
    consultation_id  INT NOT NULL,
    name             VARCHAR(150) NOT NULL,
    result           VARCHAR(500),
    status           VARCHAR(10) NOT NULL DEFAULT 'PENDING',
    CONSTRAINT fk_pet_consultation_exam FOREIGN KEY (consultation_id)
        REFERENCES "__SCHEMA__".pet_consultation(id) ON DELETE CASCADE,
    CONSTRAINT chk_pet_consultation_exam_status CHECK (status IN ('NORMAL', 'ALTERED', 'PENDING'))
);
CREATE INDEX IF NOT EXISTS idx_pet_consultation_exam ON "__SCHEMA__".pet_consultation_exam (consultation_id);

-- =========================================
-- TABLE: pet_hospitalization
-- discharged_at NULL = en curso (máximo una en curso por mascota)
-- =========================================
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_hospitalization (
    id               SERIAL PRIMARY KEY,
    pet_id           BIGINT NOT NULL,
    branch_id        INT,
    vet_user_id      INT,
    admitted_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    discharged_at    TIMESTAMP,
    reason           VARCHAR(255) NOT NULL,
    diagnosis        TEXT,
    plan             TEXT,
    cage             VARCHAR(50),        -- jaula / box
    discharge_notes  TEXT,
    created_at       TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_hosp_pet    FOREIGN KEY (pet_id)      REFERENCES "__SCHEMA__".pet(id),
    CONSTRAINT fk_pet_hosp_branch FOREIGN KEY (branch_id)   REFERENCES "__SCHEMA__".branch(id),
    CONSTRAINT fk_pet_hosp_vet    FOREIGN KEY (vet_user_id) REFERENCES "__SCHEMA__".users(id),
    CONSTRAINT chk_pet_hosp_dates CHECK (discharged_at IS NULL OR discharged_at >= admitted_at)
);
CREATE INDEX IF NOT EXISTS idx_pet_hosp_pet ON "__SCHEMA__".pet_hospitalization (pet_id, admitted_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_pet_hosp_active
    ON "__SCHEMA__".pet_hospitalization (pet_id) WHERE discharged_at IS NULL;

-- Controles de signos vitales durante la hospitalización
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_hospitalization_control (
    id                  SERIAL PRIMARY KEY,
    hospitalization_id  INT NOT NULL,
    user_id             INT,
    recorded_at         TIMESTAMP NOT NULL DEFAULT NOW(),
    temperature_c       NUMERIC(4,1),
    heart_rate          INT,
    resp_rate           INT,
    notes               VARCHAR(500),
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_hosp_control FOREIGN KEY (hospitalization_id)
        REFERENCES "__SCHEMA__".pet_hospitalization(id) ON DELETE CASCADE,
    CONSTRAINT fk_pet_hosp_control_user FOREIGN KEY (user_id) REFERENCES "__SCHEMA__".users(id)
);
CREATE INDEX IF NOT EXISTS idx_pet_hosp_control ON "__SCHEMA__".pet_hospitalization_control (hospitalization_id);

-- Medicamentos administrados durante la hospitalización
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_hospitalization_medication (
    id                  SERIAL PRIMARY KEY,
    hospitalization_id  INT NOT NULL,
    user_id             INT,
    drug                VARCHAR(150) NOT NULL,
    dose                VARCHAR(100),
    route               VARCHAR(30),       -- IV, IM, SC, oral…
    administered_at     TIMESTAMP NOT NULL DEFAULT NOW(),
    notes               VARCHAR(500),
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_hosp_med FOREIGN KEY (hospitalization_id)
        REFERENCES "__SCHEMA__".pet_hospitalization(id) ON DELETE CASCADE,
    CONSTRAINT fk_pet_hosp_med_user FOREIGN KEY (user_id) REFERENCES "__SCHEMA__".users(id)
);
CREATE INDEX IF NOT EXISTS idx_pet_hosp_med ON "__SCHEMA__".pet_hospitalization_medication (hospitalization_id);

-- =========================================
-- TABLE: pet_prescription (recetas emitidas)
-- Puede venir de una consulta, de una hospitalización o ser general.
-- =========================================
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_prescription (
    id                  SERIAL PRIMARY KEY,
    pet_id              BIGINT NOT NULL,
    branch_id           INT,
    vet_user_id         INT,
    consultation_id     INT,
    hospitalization_id  INT,
    issued_at           TIMESTAMP NOT NULL DEFAULT NOW(),
    diagnosis           VARCHAR(500),
    notes               VARCHAR(1000),
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_rx_pet    FOREIGN KEY (pet_id)      REFERENCES "__SCHEMA__".pet(id),
    CONSTRAINT fk_pet_rx_branch FOREIGN KEY (branch_id)   REFERENCES "__SCHEMA__".branch(id),
    CONSTRAINT fk_pet_rx_vet    FOREIGN KEY (vet_user_id) REFERENCES "__SCHEMA__".users(id),
    CONSTRAINT fk_pet_rx_consultation FOREIGN KEY (consultation_id)
        REFERENCES "__SCHEMA__".pet_consultation(id) ON DELETE SET NULL,
    CONSTRAINT fk_pet_rx_hosp FOREIGN KEY (hospitalization_id)
        REFERENCES "__SCHEMA__".pet_hospitalization(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_pet_rx_pet ON "__SCHEMA__".pet_prescription (pet_id, issued_at DESC);

CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_prescription_item (
    id               SERIAL PRIMARY KEY,
    prescription_id  INT NOT NULL,
    position         SMALLINT NOT NULL DEFAULT 0,
    drug             VARCHAR(150) NOT NULL,
    dose             VARCHAR(100),
    frequency        VARCHAR(100),
    duration         VARCHAR(100),
    CONSTRAINT fk_pet_rx_item FOREIGN KEY (prescription_id)
        REFERENCES "__SCHEMA__".pet_prescription(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_pet_rx_item ON "__SCHEMA__".pet_prescription_item (prescription_id);

-- =========================================
-- TABLE: pet_document (archivos adjuntos de la ficha)
-- type: EXAM | IMAGE | REPORT | CONSENT | PRESCRIPTION | OTHER
-- El archivo se guarda en la BD (content BYTEA, máx. 5 MB validado en el backend).
-- =========================================
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_document (
    id                  SERIAL PRIMARY KEY,
    pet_id              BIGINT NOT NULL,
    branch_id           INT,
    uploaded_by         INT,
    consultation_id     INT,
    hospitalization_id  INT,
    name                VARCHAR(200) NOT NULL,
    type                VARCHAR(15) NOT NULL DEFAULT 'OTHER',
    file_name           VARCHAR(255) NOT NULL,
    mime_type           VARCHAR(100) NOT NULL,
    size_bytes          INT NOT NULL,
    content             BYTEA NOT NULL,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_doc_pet    FOREIGN KEY (pet_id)      REFERENCES "__SCHEMA__".pet(id),
    CONSTRAINT fk_pet_doc_branch FOREIGN KEY (branch_id)   REFERENCES "__SCHEMA__".branch(id),
    CONSTRAINT fk_pet_doc_user   FOREIGN KEY (uploaded_by) REFERENCES "__SCHEMA__".users(id),
    CONSTRAINT fk_pet_doc_consultation FOREIGN KEY (consultation_id)
        REFERENCES "__SCHEMA__".pet_consultation(id) ON DELETE SET NULL,
    CONSTRAINT fk_pet_doc_hosp FOREIGN KEY (hospitalization_id)
        REFERENCES "__SCHEMA__".pet_hospitalization(id) ON DELETE SET NULL,
    CONSTRAINT chk_pet_doc_type CHECK (type IN ('EXAM', 'IMAGE', 'REPORT', 'CONSENT', 'PRESCRIPTION', 'OTHER'))
);
CREATE INDEX IF NOT EXISTS idx_pet_doc_pet ON "__SCHEMA__".pet_document (pet_id, created_at DESC);
-- Las notas de documentos se eliminaron (2026-12): se quita la columna en tenants que ya la tenían.
ALTER TABLE "__SCHEMA__".pet_document DROP COLUMN IF EXISTS notes;

-- =====================================================================
-- Ampliación para las páginas globales de Consultas médicas y Hospitalización.
-- Va con ALTER ... ADD COLUMN IF NOT EXISTS para que el mismo script sirva a
-- empresas nuevas y a tenants que ya tenían las tablas de arriba.
-- =====================================================================

-- Consulta: tipo, estado y campos clínicos extra.
-- status: IN_PROGRESS (abierta desde "Consultas médicas") | FINISHED.
-- Las consultas registradas desde la ficha nacen FINISHED (default).
ALTER TABLE "__SCHEMA__".pet_consultation
    ADD COLUMN IF NOT EXISTS type VARCHAR(12) NOT NULL DEFAULT 'GENERAL'
        CHECK (type IN ('GENERAL', 'CONTROL', 'EMERGENCY', 'SPECIALTY')),
    ADD COLUMN IF NOT EXISTS status VARCHAR(12) NOT NULL DEFAULT 'FINISHED'
        CHECK (status IN ('IN_PROGRESS', 'FINISHED')),
    ADD COLUMN IF NOT EXISTS body_condition  VARCHAR(10),
    ADD COLUMN IF NOT EXISTS differentials   TEXT,
    ADD COLUMN IF NOT EXISTS next_control_at DATE,
    ADD COLUMN IF NOT EXISTS finished_at     TIMESTAMP;
CREATE INDEX IF NOT EXISTS idx_pet_consultation_date ON "__SCHEMA__".pet_consultation (consulted_at DESC);

-- Hospitalización: estado clínico (NULL = en observación) y dieta indicada
ALTER TABLE "__SCHEMA__".pet_hospitalization
    ADD COLUMN IF NOT EXISTS clinical_status VARCHAR(10)
        CHECK (clinical_status IN ('STABLE', 'CRITICAL')),
    ADD COLUMN IF NOT EXISTS diet VARCHAR(500);
CREATE INDEX IF NOT EXISTS idx_pet_hosp_open
    ON "__SCHEMA__".pet_hospitalization (admitted_at DESC) WHERE discharged_at IS NULL;

-- Controles: saturación, presión arterial y glucosa
ALTER TABLE "__SCHEMA__".pet_hospitalization_control
    ADD COLUMN IF NOT EXISTS spo2           SMALLINT CHECK (spo2 BETWEEN 0 AND 100),
    ADD COLUMN IF NOT EXISTS blood_pressure VARCHAR(20),
    ADD COLUMN IF NOT EXISTS glucose_mg_dl  NUMERIC(5,1);

-- Medicamentos: estado (ADMINISTERED | PENDING | SUSPENDED)
ALTER TABLE "__SCHEMA__".pet_hospitalization_medication
    ADD COLUMN IF NOT EXISTS status VARCHAR(12) NOT NULL DEFAULT 'ADMINISTERED'
        CHECK (status IN ('ADMINISTERED', 'PENDING', 'SUSPENDED'));

-- Notas de evolución de la hospitalización
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_hospitalization_note (
    id                  SERIAL PRIMARY KEY,
    hospitalization_id  INT NOT NULL,
    user_id             INT,
    recorded_at         TIMESTAMP NOT NULL DEFAULT NOW(),
    note                TEXT NOT NULL,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_hosp_note FOREIGN KEY (hospitalization_id)
        REFERENCES "__SCHEMA__".pet_hospitalization(id) ON DELETE CASCADE,
    CONSTRAINT fk_pet_hosp_note_user FOREIGN KEY (user_id) REFERENCES "__SCHEMA__".users(id)
);
CREATE INDEX IF NOT EXISTS idx_pet_hosp_note ON "__SCHEMA__".pet_hospitalization_note (hospitalization_id);

-- Exámenes solicitados durante la hospitalización
-- type: LAB | IMAGING | OTHER · status: REQUESTED | IN_PROGRESS | READY
-- document_id: archivo del resultado (pet_document de la misma mascota)
CREATE TABLE IF NOT EXISTS "__SCHEMA__".pet_hospitalization_exam (
    id                  SERIAL PRIMARY KEY,
    hospitalization_id  INT NOT NULL,
    user_id             INT,
    document_id         INT,
    name                VARCHAR(150) NOT NULL,
    type                VARCHAR(10) NOT NULL DEFAULT 'LAB',
    status              VARCHAR(12) NOT NULL DEFAULT 'REQUESTED',
    result              VARCHAR(2000),
    requested_at        TIMESTAMP NOT NULL DEFAULT NOW(),
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pet_hosp_exam FOREIGN KEY (hospitalization_id)
        REFERENCES "__SCHEMA__".pet_hospitalization(id) ON DELETE CASCADE,
    CONSTRAINT fk_pet_hosp_exam_user FOREIGN KEY (user_id) REFERENCES "__SCHEMA__".users(id),
    CONSTRAINT fk_pet_hosp_exam_doc FOREIGN KEY (document_id)
        REFERENCES "__SCHEMA__".pet_document(id) ON DELETE SET NULL,
    CONSTRAINT chk_pet_hosp_exam_type CHECK (type IN ('LAB', 'IMAGING', 'OTHER')),
    CONSTRAINT chk_pet_hosp_exam_status CHECK (status IN ('REQUESTED', 'IN_PROGRESS', 'READY'))
);
CREATE INDEX IF NOT EXISTS idx_pet_hosp_exam ON "__SCHEMA__".pet_hospitalization_exam (hospitalization_id);
`;
