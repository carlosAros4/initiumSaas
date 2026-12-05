/**
 * Catálogo inicial de especies y razas para clínicas veterinarias.
 *
 * Es la fuente única del seed:
 *  - Empresas nuevas: se incluye en INIT_VETERINARIA_SQL (registerCompany/utils/typeVeretinaria.ts).
 *  - Empresas existentes: database/migrations/add_species_breed_catalog.sql se genera desde aquí
 *    (ver database/migrations/README.md).
 *
 * Cada empresa puede luego crear, renombrar o desactivar especies y razas desde el mantenedor.
 * El orden de las especies define cómo aparecen en el selector.
 */
export const SPECIES_CATALOG: Record<string, string[]> = {
  Perro: [
    'Mestizo',
    'Affenpinscher', 'Airedale Terrier', 'Akita Americano', 'Akita Inu', 'Alaskan Malamute',
    'American Bully', 'American Staffordshire Terrier', 'Basenji', 'Basset Hound', 'Beagle',
    'Bearded Collie', 'Bedlington Terrier', 'Bichón Frisé', 'Bichón Habanero', 'Bichón Maltés',
    'Bloodhound', 'Bóxer', 'Border Collie', 'Border Terrier', 'Borzoi', 'Boston Terrier',
    'Boyero de Berna', 'Boyero de Flandes', 'Braco Alemán', 'Braco de Weimar', 'Briard',
    'Bull Terrier', 'Bulldog Americano', 'Bulldog Francés', 'Bulldog Inglés', 'Bullmastiff',
    'Cairn Terrier', 'Cane Corso', 'Caniche Enano', 'Caniche Mediano', 'Caniche Estándar',
    'Caniche Toy', 'Cavalier King Charles Spaniel', 'Chihuahua', 'Chow Chow', 'Cocker Spaniel Americano',
    'Cocker Spaniel Inglés', 'Collie', 'Corgi Galés de Pembroke', 'Corgi Galés de Cardigan',
    'Crestado Chino', 'Dálmata', 'Dachshund (Teckel)', 'Dachshund Miniatura', 'Doberman',
    'Dogo Argentino', 'Dogo de Burdeos', 'Fila Brasileño', 'Fox Terrier de Pelo Duro',
    'Fox Terrier de Pelo Liso', 'Galgo Español', 'Galgo Inglés (Greyhound)', 'Galgo Italiano',
    'Golden Retriever', 'Gran Danés', 'Husky Siberiano', 'Jack Russell Terrier', 'Kerry Blue Terrier',
    'Labrador Retriever', 'Lhasa Apso', 'Leonberger', 'Mastín del Pirineo', 'Mastín Español',
    'Mastín Inglés', 'Mastín Napolitano', 'Montaña de los Pirineos', 'Papillón', 'Pastor Alemán',
    'Pastor Australiano', 'Pastor Belga Malinois', 'Pastor Belga Tervuren', 'Pastor Blanco Suizo',
    'Pastor de Shetland', 'Pastor Ganadero Australiano', 'Pekinés', 'Perro de Agua Español',
    'Perro de Agua Portugués', 'Perro sin Pelo del Perú', 'Pinscher Miniatura', 'Pit Bull Terrier',
    'Pointer Inglés', 'Pomerania', 'Presa Canario', 'Pug (Carlino)', 'Rhodesian Ridgeback',
    'Rottweiler', 'Saluki', 'Samoyedo', 'San Bernardo', 'Schipperke', 'Schnauzer Gigante',
    'Schnauzer Mediano', 'Schnauzer Miniatura', 'Scottish Terrier', 'Setter Inglés', 'Setter Irlandés',
    'Shar Pei', 'Shiba Inu', 'Shih Tzu', 'Spitz Alemán', 'Spitz Japonés', 'Springer Spaniel Inglés',
    'Staffordshire Bull Terrier', 'Terranova', 'Terrier Chileno (Ratonero)', 'Viejo Pastor Inglés (Bobtail)',
    'Vizsla', 'West Highland White Terrier', 'Whippet', 'Xoloitzcuintle', 'Yorkshire Terrier',
  ],
  Gato: [
    'Mestizo',
    'Abisinio', 'American Curl', 'American Shorthair', 'Angora Turco', 'Azul Ruso', 'Balinés',
    'Bengalí', 'Birmano (Sagrado de Birmania)', 'Bobtail Japonés', 'Bombay', 'Bosque de Noruega',
    'British Longhair', 'British Shorthair', 'Burmés', 'Burmilla', 'Chartreux', 'Cornish Rex',
    'Devon Rex', 'Esfinge (Sphynx)', 'Exótico de Pelo Corto', 'Havana Brown', 'Himalayo',
    'Korat', 'LaPerm', 'Maine Coon', 'Manx', 'Mau Egipcio', 'Munchkin', 'Nebelung', 'Ocicat',
    'Oriental de Pelo Corto', 'Persa', 'Peterbald', 'Ragamuffin', 'Ragdoll', 'Savannah',
    'Scottish Fold', 'Selkirk Rex', 'Siamés', 'Siberiano', 'Singapura', 'Snowshoe', 'Somalí',
    'Tonkinés', 'Toyger', 'Van Turco',
  ],
  Conejo: [
    'Mestizo', 'Angora', 'Belier (Lop)', 'Belier Holandés (Holland Lop)', 'Cabeza de León',
    'Californiano', 'Enano Holandés', 'Gigante de Flandes', 'Hotot', 'Mini Lop', 'Mini Rex',
    'Neozelandés', 'Polish', 'Rex', 'Ruso (Himalayo)', 'Toy (Enano)',
  ],
  Hámster: ['Sirio (Dorado)', 'Ruso (Campbell)', 'Ruso Blanco (Winter White)', 'Roborovski', 'Chino'],
  Cobayo: ['Americano', 'Abisinio', 'Peruano', 'Coronet', 'Sheltie (Silkie)', 'Texel', 'Teddy', 'Rex', 'Skinny'],
  Chinchilla: ['Estándar (Gris)', 'Beige', 'Ébano', 'Blanca', 'Violeta', 'Terciopelo negro'],
  Hurón: ['Estándar', 'Angora', 'Albino'],
  Degú: [],
  Erizo: ['Erizo de tierra africano (Pigmeo)'],
  Jerbo: [],
  Rata: ['Doméstica estándar', 'Dumbo', 'Rex', 'Sin pelo (Hairless)'],
  Ratón: ['Doméstico'],
  Ave: [
    'Agapornis', 'Cacatúa', 'Canario', 'Cata Australiana (Periquito)', 'Diamante Mandarín', 'Gallina',
    'Guacamayo', 'Inseparable', 'Jilguero', 'Loro Amazona', 'Loro Gris Africano', 'Ninfa (Carolina)',
    'Paloma', 'Pato', 'Pavo', 'Tórtola', 'Tucán',
  ],
  Tortuga: ['Tortuga de tierra (Mediterránea)', 'Tortuga de orejas rojas', 'Tortuga rusa', 'Tortuga sulcata'],
  Reptil: [
    'Dragón barbudo (Pogona)', 'Gecko leopardo', 'Iguana verde', 'Camaleón', 'Pitón bola',
    'Serpiente del maíz', 'Boa constrictor', 'Serpiente real',
  ],
  Anfibio: ['Ajolote', 'Rana', 'Salamandra'],
  Pez: ['Betta', 'Carpa Koi', 'Disco', 'Escalar (Pez ángel)', 'Goldfish', 'Guppy', 'Molly', 'Neón', 'Platy'],
  Caballo: [
    'Mestizo', 'Appaloosa', 'Árabe', 'Chileno (Corralero)', 'Criollo', 'Cuarto de Milla', 'Frisón',
    'Hackney', 'Mustang', 'Percherón', 'Pony', 'Pura Raza Española', 'Pura Sangre Inglés', 'Shetland',
  ],
  Burro: ['Doméstico', 'Mula / Mulo'],
  Bovino: ['Angus', 'Hereford', 'Holstein (Holando)', 'Jersey', 'Overo Colorado', 'Simmental'],
  Ovino: ['Corriedale', 'Merino', 'Suffolk', 'Texel'],
  Caprino: ['Boer', 'Saanen', 'Nubiana', 'Criolla'],
  Porcino: ['Cerdo vietnamita (Mini pig)', 'Large White', 'Landrace', 'Duroc'],
  Alpaca: ['Huacaya', 'Suri'],
  Llama: [],
};

const quote = (s: string) => `'${s.replace(/'/g, "''")}'`;

/** DDL de las tablas del catálogo. `schema` debe venir ya entre comillas (ej. '"__SCHEMA__"'). */
export function buildSpeciesDdl(schema: string): string {
  return `
CREATE TABLE IF NOT EXISTS ${schema}.species (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    sort_order  INT NOT NULL DEFAULT 100,           -- orden en el selector (las de fábrica primero)
    active      BOOLEAN NOT NULL DEFAULT TRUE,      -- inactiva = no se ofrece al crear mascotas
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_species_name ON ${schema}.species (lower(name));

CREATE TABLE IF NOT EXISTS ${schema}.breed (
    id          SERIAL PRIMARY KEY,
    species_id  INT NOT NULL,
    name        VARCHAR(100) NOT NULL,
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_breed_species FOREIGN KEY (species_id) REFERENCES ${schema}.species(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_breed_species_name ON ${schema}.breed (species_id, lower(name));
CREATE INDEX IF NOT EXISTS idx_breed_species ON ${schema}.breed (species_id);
`;
}

/** INSERT idempotente del catálogo inicial. `schema` debe venir ya entre comillas. */
export function buildSpeciesSeedSql(schema: string): string {
  const species = Object.keys(SPECIES_CATALOG);
  const speciesValues = species.map((s, i) => `(${quote(s)}, ${i + 1})`).join(',\n  ');
  const breedValues = species
    .flatMap((s) => SPECIES_CATALOG[s].map((b) => `(${quote(s)}, ${quote(b)})`))
    .join(',\n  ');

  return `
INSERT INTO ${schema}.species (name, sort_order) VALUES
  ${speciesValues}
ON CONFLICT DO NOTHING;

INSERT INTO ${schema}.breed (species_id, name)
SELECT s.id, v.name
FROM (VALUES
  ${breedValues}
) AS v(species, name)
JOIN ${schema}.species s ON lower(s.name) = lower(v.species)
ON CONFLICT DO NOTHING;
`;
}
