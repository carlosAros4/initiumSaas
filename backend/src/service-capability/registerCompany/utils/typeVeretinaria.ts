import { buildSpeciesDdl, buildSpeciesSeedSql } from '../../Species/utils/species-catalog';
import { PET_CLINICAL_DDL } from './pet-clinical-ddl';


export const  INIT_VETERINARIA_SQL =`
CREATE TABLE "__SCHEMA__".doctor_signature (
    id                    SERIAL PRIMARY KEY,
    rut                   VARCHAR(100) NOT null UNIQUE,
    professional_registry VARCHAR(120),
    specialty             VARCHAR(150),
    rcmv                  INTEGER,
    signature_image       TEXT
);

INSERT INTO "__SCHEMA__".document_template
( code, description, "type","paperformat", "content", file, created_at, updated_at)
VALUES( 'receta-digital', 'receta digital para animales', 'pdf','a4', '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Receta Veterinaria</title><style>*{box-sizing:border-box}@page{size:A4;margin:0}html,body{margin:0;padding:0;font-family:Arial,Helvetica,sans-serif;color:#104e70;background:#fff}body{font-size:12px}.pagina{position:relative;width:210mm;min-height:297mm;margin:0 auto;padding:15mm 11mm 13mm 12mm;overflow:hidden;background:#fff;border-left:3mm solid #075777}.encabezado{position:relative;height:43mm;margin:-15mm -11mm 0 -12mm;overflow:hidden}.encabezado-fecha{position: absolute; z-index: 2;font-size:15px;font-weight: bold;letter-spacing: 2px;text-align: right;padding: 30px;}.encabezado-fondo{position:absolute;top:-37mm;right:-12mm;width:125mm;height:65mm;background:#dff2ff;border-radius:0 0 0 35mm;transform:rotate(-4deg)}.encabezado-banda{position:absolute;top:-34mm;right:-10mm;width:105mm;height:53mm;background:#56a7e8;border-radius:0 0 0 30mm;transform:rotate(-4deg)}.encabezado-titulo{position:absolute;top:7mm;right:13mm;z-index:2;color:#fff;font-size:15px;font-weight:bold;letter-spacing:2px;text-align:right}.datos{display:grid;grid-template-columns:1fr 1fr;column-gap:14mm;row-gap:3mm;position:relative;z-index:2}.campo{display:flex;align-items:baseline;min-width:0;min-height:7mm;gap:5px}.campo label{white-space:nowrap;font-size:11px;font-weight:600}.campo .valor{flex:1;min-width:0;min-height:6mm;border-bottom:1px solid #a5d4fa;padding:0 2px 2px;overflow-wrap:anywhere}.diagnostico{margin-top:4mm;display:flex;gap:5px;align-items:baseline;position:relative;z-index:2}.diagnostico label{font-weight:600;white-space:nowrap}.diagnostico .valor{flex:1;min-height:7mm;border-bottom:1px solid #a5d4fa;overflow-wrap:anywhere}.titulo-rx{position:relative;z-index:2;font-size:30px;font-weight:bold;color:#075777;margin-top:9mm;margin-bottom:3mm}.lista-medicamentos{position:relative;z-index:2;width:100%;margin-top:2mm}.medicamento{padding:4mm 0;page-break-inside:avoid;break-inside:avoid}.medicamento-nombre{font-size:14px;font-weight:bold;color:#075777;margin-bottom:2mm;overflow-wrap:anywhere}.medicamento-detalles{display:flex;flex-wrap:wrap;gap:2mm 12mm;font-size:11px;line-height:1.7}.medicamento-detalle{min-width:35mm;max-width:100%;overflow-wrap:anywhere}.medicamento-valor{color:#104e70;padding-left: 25px;}.firma-contenedor{position:absolute;z-index:2;width:65mm;text-align:center;page-break-inside:avoid;break-inside:avoid;bottom:25px;right:45px}.firma-imagen{height:17mm;display:flex;align-items:center;justify-content:center}.firma-imagen img{max-width:55mm;max-height:16mm;object-fit:contain}.firma-linea{border-top:1px solid #56a7e8;padding-top:3mm;font-size:11px;font-weight:600}.firma-detalle{font-size:10px;margin-top:2px}@media screen{body{background:#e8edf2;padding:20px 0}.pagina{box-shadow:0 3px 15px #00000015}}@media print{html,body{width:210mm;min-height:297mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pagina{margin:0;box-shadow:none}}</style></head><body><div class="pagina"><!-- ENCABEZADO --><header class="encabezado"><div  class="encabezado-fecha">Fecha: {{fecha}}</div><div><div class="encabezado-fondo"></div><div class="encabezado-banda"></div><div class="encabezado-titulo">RECETA VETERINARIA</div></div></header><!-- PACIENTE Y TUTOR --><section class="datos"><div class="campo"><label>Paciente:</label><span class="valor">{{paciente_nombre}}</span></div><div class="campo"><label>Tutor:</label><span class="valor">{{paciente_tutor}}</span></div><div class="campo"><label>Especie:</label><span class="valor">{{paciente_especie}}</span></div><div class="campo"><label>Teléfono:</label><span class="valor">{{paciente_telefono}}</span></div><div class="campo"><label>Raza:</label><span class="valor">{{paciente_raza}}</span></div><div class="campo"><label>Sexo:</label><span class="valor">{{paciente_sexo}}</span></div><div class="campo"><label>Edad:</label><span class="valor">{{paciente_edad}}</span></div><div class="campo"><label>Peso:</label><span class="valor">{{paciente_peso}}</span></div></section><!-- DIAGNÓSTICO -->{{#if diagnostico}}<section class="diagnostico"><label>Diagnóstico:</label><span class="valor">{{diagnostico}}</span></section>{{/if}}<!-- PRESCRIPCIÓN --><div class="titulo-rx">Rp.</div><!-- LISTA DE MEDICAMENTOS --><section class="lista-medicamentos">{{#each medicamentos}}<article class="medicamento"><div class="medicamento-nombre">• {{medicamento_nombre}}</div><div class="medicamento-detalles"><div class="medicamento-detalle"><span class="medicamento-valor">{{medicamento_dosis}}  {{medicamento_frecuencia}}</span></div></div></article>{{/each}}</section><!-- FIRMA DEL PROFESIONAL --><footer class="firma-contenedor"><div class="firma-imagen"><img src={{medico_firma}} alt="Firma"  /></div><div class="firma-linea">{{medico_profesion}}</div><div class="firma-detalle">{{medico_especialidad}}</div><div class="firma-detalle">{{medico_nombre}}</div><div class="firma-detalle">{{medico_rut}}</div>{{#if medico_rcmv}}<div class="firma-detalle">RCMV: {{medico_rcmv}}</div>{{/if}}</footer></div></body></html>', NULL, '2026-10-10 03:00:53.082', '2026-10-10 03:00:53.082');

-- =========================================
-- TABLE: pet (paciente / mascota)
-- =========================================
CREATE TABLE "__SCHEMA__".pet (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    client_id         BIGINT NOT NULL,
    name              VARCHAR(150) NOT NULL,
    species           VARCHAR(100) NOT NULL,
    breed             VARCHAR(100),
    sex               VARCHAR(20),
    birth_date        DATE,
    weight_kg         NUMERIC(6,2),
    color             VARCHAR(100),
    microchip         VARCHAR(15),                    -- código del chip (15 dígitos ISO)
    national_registry VARCHAR(20),                    -- n.º Registro Nacional de Mascotas (Ley 21.020)
    neutered          BOOLEAN NOT NULL DEFAULT FALSE, -- esterilizado
    diet              VARCHAR(255),
    distinctive_marks VARCHAR(255),                   -- señas particulares
    alert_note        VARCHAR(255),                   -- alerta para el equipo (agresivo, usar bozal…)
    photo_url         VARCHAR(500),
    deceased_at       DATE,                           -- NULL = vivo; bloquea recordatorios
    deceased_reason   VARCHAR(255),
    created_at        TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_pet_client
        FOREIGN KEY (client_id)
        REFERENCES "__SCHEMA__".client(id),

    CONSTRAINT chk_pet_sex
        CHECK (sex IN ('MALE', 'FEMALE') OR sex IS NULL),

    CONSTRAINT chk_pet_weight
        CHECK (weight_kg IS NULL OR weight_kg > 0)
);

CREATE INDEX idx_pet_client_id
    ON "__SCHEMA__".pet (client_id);

-- Un microchip identifica a un solo animal dentro de la empresa
CREATE UNIQUE INDEX uq_pet_microchip
    ON "__SCHEMA__".pet (microchip)
    WHERE microchip IS NOT NULL;

-- =========================================
-- TABLE: pet_vaccine (vacunas aplicadas)
-- next_due_at alimenta los recordatorios
-- =========================================
CREATE TABLE "__SCHEMA__".pet_vaccine (
    id           SERIAL PRIMARY KEY,
    pet_id       BIGINT NOT NULL,
    branch_id    INT,                   -- sucursal donde se aplicó
    vet_user_id  INT,                   -- veterinario que la aplicó
    name         VARCHAR(150) NOT NULL,
    applied_at   DATE NOT NULL,
    next_due_at  DATE,
    lot          VARCHAR(50),
    laboratory   VARCHAR(100),
    notes        VARCHAR(500),
    created_at   TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_pet_vaccine_pet    FOREIGN KEY (pet_id)      REFERENCES "__SCHEMA__".pet(id),
    CONSTRAINT fk_pet_vaccine_branch FOREIGN KEY (branch_id)   REFERENCES "__SCHEMA__".branch(id),
    CONSTRAINT fk_pet_vaccine_vet    FOREIGN KEY (vet_user_id) REFERENCES "__SCHEMA__".users(id),
    CONSTRAINT chk_pet_vaccine_next  CHECK (next_due_at IS NULL OR next_due_at >= applied_at)
);

CREATE INDEX idx_pet_vaccine_pet ON "__SCHEMA__".pet_vaccine (pet_id);
CREATE INDEX idx_pet_vaccine_next_due ON "__SCHEMA__".pet_vaccine (next_due_at) WHERE next_due_at IS NOT NULL;

-- =========================================
-- TABLE: pet_deworming (desparasitaciones)
-- type: INTERNAL | EXTERNAL
-- =========================================
CREATE TABLE "__SCHEMA__".pet_deworming (
    id           SERIAL PRIMARY KEY,
    pet_id       BIGINT NOT NULL,
    branch_id    INT,
    vet_user_id  INT,
    product      VARCHAR(150) NOT NULL,
    type         VARCHAR(10) NOT NULL,
    dose         VARCHAR(100),
    weight_kg    NUMERIC(6,2),          -- peso al momento de la dosis
    applied_at   DATE NOT NULL,
    next_due_at  DATE,
    notes        VARCHAR(500),
    created_at   TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_pet_deworming_pet    FOREIGN KEY (pet_id)      REFERENCES "__SCHEMA__".pet(id),
    CONSTRAINT fk_pet_deworming_branch FOREIGN KEY (branch_id)   REFERENCES "__SCHEMA__".branch(id),
    CONSTRAINT fk_pet_deworming_vet    FOREIGN KEY (vet_user_id) REFERENCES "__SCHEMA__".users(id),
    CONSTRAINT chk_pet_deworming_type  CHECK (type IN ('INTERNAL', 'EXTERNAL')),
    CONSTRAINT chk_pet_deworming_weight CHECK (weight_kg IS NULL OR weight_kg > 0),
    CONSTRAINT chk_pet_deworming_next  CHECK (next_due_at IS NULL OR next_due_at >= applied_at)
);

CREATE INDEX idx_pet_deworming_pet ON "__SCHEMA__".pet_deworming (pet_id);
CREATE INDEX idx_pet_deworming_next_due ON "__SCHEMA__".pet_deworming (next_due_at) WHERE next_due_at IS NOT NULL;

-- =========================================
-- Historia clínica: enfermedades, alergias, cirugías, consultas,
-- hospitalizaciones, recetas y documentos (ver pet-clinical-ddl.ts)
-- =========================================
${PET_CLINICAL_DDL}

-- =========================================
-- CATÁLOGO: species / breed (mantenedor de especies y razas)
-- Generado desde Species/utils/species-catalog.ts
-- =========================================
${buildSpeciesDdl('"__SCHEMA__"')}
${buildSpeciesSeedSql('"__SCHEMA__"')}
`;
