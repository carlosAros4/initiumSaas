-- Migración: ficha de la mascota + vacunas + desparasitaciones
-- Archivo: database/migrations/add_pet_fields_vaccine_deworming.sql
-- Aplica solo a empresas VETERINARY. Es idempotente: se puede ejecutar varias veces.
--
-- 1. Crea "<tenant>".pet si no existe (antes se creaba sin prefijo de schema y fallaba).
-- 2. Agrega a pet las columnas nuevas de la ficha (microchip, esterilizado, dieta, etc.).
-- 3. Crea pet_vaccine y pet_deworming.
--
-- Nota: si existe una tabla public.pet creada por el bug anterior, NO se toca.
--       Revisarla a mano: SELECT count(*) FROM public.pet;

DO $$
DECLARE
  tenant RECORD;
BEGIN
  FOR tenant IN
    SELECT c.tenant_id
    FROM "CONFIG_MAIN".company c
    JOIN "CONFIG_MAIN".company_type ct ON ct.id = c.type_id
    WHERE c.tenant_id IS NOT NULL
      AND ct.key = 'VETERINARY'
  LOOP
    RAISE NOTICE 'Migrando tenant %', tenant.tenant_id;

    -- ───────────── pet (estructura original) ─────────────
    EXECUTE format(
      'CREATE TABLE IF NOT EXISTS %1$I.pet (
          id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          client_id   BIGINT NOT NULL,
          name        VARCHAR(150) NOT NULL,
          species     VARCHAR(100) NOT NULL,
          breed       VARCHAR(100),
          sex         VARCHAR(20),
          birth_date  DATE,
          weight_kg   NUMERIC(6,2),
          color       VARCHAR(100),
          created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at  TIMESTAMP NOT NULL DEFAULT NOW(),
          CONSTRAINT fk_pet_client  FOREIGN KEY (client_id) REFERENCES %1$I.client(id),
          CONSTRAINT chk_pet_sex    CHECK (sex IN (''MALE'', ''FEMALE'') OR sex IS NULL),
          CONSTRAINT chk_pet_weight CHECK (weight_kg IS NULL OR weight_kg > 0)
      )',
      tenant.tenant_id
    );

    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS idx_pet_client_id ON %I.pet (client_id)',
      tenant.tenant_id
    );

    -- ───────────── pet (columnas nuevas de la ficha) ─────────────
    EXECUTE format(
      'ALTER TABLE %I.pet
          ADD COLUMN IF NOT EXISTS microchip         VARCHAR(15),
          ADD COLUMN IF NOT EXISTS national_registry VARCHAR(20),
          ADD COLUMN IF NOT EXISTS neutered          BOOLEAN NOT NULL DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS diet              VARCHAR(255),
          ADD COLUMN IF NOT EXISTS distinctive_marks VARCHAR(255),
          ADD COLUMN IF NOT EXISTS alert_note        VARCHAR(255),
          ADD COLUMN IF NOT EXISTS photo_url         VARCHAR(500),
          ADD COLUMN IF NOT EXISTS deceased_at       DATE,
          ADD COLUMN IF NOT EXISTS deceased_reason   VARCHAR(255)',
      tenant.tenant_id
    );

    EXECUTE format(
      'CREATE UNIQUE INDEX IF NOT EXISTS uq_pet_microchip ON %I.pet (microchip) WHERE microchip IS NOT NULL',
      tenant.tenant_id
    );

    -- ───────────── pet_vaccine ─────────────
    EXECUTE format(
      'CREATE TABLE IF NOT EXISTS %1$I.pet_vaccine (
          id           SERIAL PRIMARY KEY,
          pet_id       BIGINT NOT NULL,
          branch_id    INT,
          vet_user_id  INT,
          name         VARCHAR(150) NOT NULL,
          applied_at   DATE NOT NULL,
          next_due_at  DATE,
          lot          VARCHAR(50),
          laboratory   VARCHAR(100),
          notes        VARCHAR(500),
          created_at   TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at   TIMESTAMP NOT NULL DEFAULT NOW(),
          CONSTRAINT fk_pet_vaccine_pet    FOREIGN KEY (pet_id)      REFERENCES %1$I.pet(id),
          CONSTRAINT fk_pet_vaccine_branch FOREIGN KEY (branch_id)   REFERENCES %1$I.branch(id),
          CONSTRAINT fk_pet_vaccine_vet    FOREIGN KEY (vet_user_id) REFERENCES %1$I.users(id),
          CONSTRAINT chk_pet_vaccine_next  CHECK (next_due_at IS NULL OR next_due_at >= applied_at)
      )',
      tenant.tenant_id
    );

    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS idx_pet_vaccine_pet ON %I.pet_vaccine (pet_id)',
      tenant.tenant_id
    );

    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS idx_pet_vaccine_next_due ON %I.pet_vaccine (next_due_at) WHERE next_due_at IS NOT NULL',
      tenant.tenant_id
    );

    -- ───────────── pet_deworming ─────────────
    EXECUTE format(
      'CREATE TABLE IF NOT EXISTS %1$I.pet_deworming (
          id           SERIAL PRIMARY KEY,
          pet_id       BIGINT NOT NULL,
          branch_id    INT,
          vet_user_id  INT,
          product      VARCHAR(150) NOT NULL,
          type         VARCHAR(10) NOT NULL,
          dose         VARCHAR(100),
          weight_kg    NUMERIC(6,2),
          applied_at   DATE NOT NULL,
          next_due_at  DATE,
          notes        VARCHAR(500),
          created_at   TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at   TIMESTAMP NOT NULL DEFAULT NOW(),
          CONSTRAINT fk_pet_deworming_pet     FOREIGN KEY (pet_id)      REFERENCES %1$I.pet(id),
          CONSTRAINT fk_pet_deworming_branch  FOREIGN KEY (branch_id)   REFERENCES %1$I.branch(id),
          CONSTRAINT fk_pet_deworming_vet     FOREIGN KEY (vet_user_id) REFERENCES %1$I.users(id),
          CONSTRAINT chk_pet_deworming_type   CHECK (type IN (''INTERNAL'', ''EXTERNAL'')),
          CONSTRAINT chk_pet_deworming_weight CHECK (weight_kg IS NULL OR weight_kg > 0),
          CONSTRAINT chk_pet_deworming_next   CHECK (next_due_at IS NULL OR next_due_at >= applied_at)
      )',
      tenant.tenant_id
    );

    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS idx_pet_deworming_pet ON %I.pet_deworming (pet_id)',
      tenant.tenant_id
    );

    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS idx_pet_deworming_next_due ON %I.pet_deworming (next_due_at) WHERE next_due_at IS NOT NULL',
      tenant.tenant_id
    );
  END LOOP;
END $$;
