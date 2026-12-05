// Mock front-only del perfil clínico de una mascota.
// Estructura basada en el estándar de historia clínica veterinaria:
// datos del paciente, antecedentes (vacunas, desparasitación, enfermedades,
// alergias, cirugías), consultas médicas, hospitalizaciones y documentos.
// Cuando exista el API real, reemplazar `getAnimalProfile` por una llamada con fetcher.

export interface Vaccine {
  id: number;
  name: string;
  date: string;
  nextDate: string | null;
  lot: string;
  vet: string;
}

export interface Disease {
  id: number;
  name: string;
  diagnosedAt: string;
  status: 'Activa' | 'En tratamiento' | 'Resuelta' | 'Crónica';
  notes: string;
}

export interface Allergy {
  id: number;
  allergen: string;
  reaction: string;
  severity: 'Leve' | 'Moderada' | 'Severa';
}

export interface Deworming {
  id: number;
  product: string;
  type: 'Interna' | 'Externa';
  date: string;
  nextDate: string | null;
}

export interface Surgery {
  id: number;
  name: string;
  date: string;
  surgeon: string;
  branch: string;
  notes: string;
}

export interface LabExam {
  id: number;
  name: string;
  result: string;
  status: 'Normal' | 'Alterado' | 'Pendiente';
}

export interface Prescription {
  id: number;
  date: string;
  vet: string;
  items: { drug: string; dose: string; frequency: string; duration: string }[];
  notes: string;
}

export interface Consultation {
  id: number;
  date: string;
  branch: string;
  vet: string;
  reason: string;
  // detalle
  anamnesis: string;
  vitals: { temperature: string; heartRate: string; respRate: string; weight: string };
  physicalExam: string;
  diagnosis: string;
  treatment: string;
  prognosis: string;
  exams: LabExam[];
  prescriptions: Prescription[];
}

export interface HourlyControl {
  time: string;
  temperature: string;
  heartRate: string;
  respRate: string;
  notes: string;
}

export interface MedicationLog {
  id: number;
  drug: string;
  dose: string;
  route: string; // IV, IM, oral
  time: string;
  administeredBy: string;
}

export interface Hospitalization {
  id: number;
  admissionDate: string;
  dischargeDate: string | null;
  branch: string;
  vet: string;
  reason: string;
  status: 'En curso' | 'Alta';
  diagnosis: string;
  plan: string;
  controls: HourlyControl[];
  medications: MedicationLog[];
  prescriptions: Prescription[];
}

export interface VetDocument {
  id: number;
  name: string;
  type: 'Examen' | 'Imagen' | 'Receta' | 'Informe' | 'Consentimiento';
  source: 'Consulta médica' | 'Hospitalización' | 'General';
  date: string;
  sizeKb: number;
}

export interface AnimalProfile {
  id: number;
  clientId: number;
  name: string;
  species: string;
  breed: string;
  sex: 'Macho' | 'Hembra';
  birthDate: string;
  weightKg: number;
  color: string;
  microchip: string | null;
  neutered: boolean;
  diet: string;
  ownerName: string;
  vaccines: Vaccine[];
  diseases: Disease[];
  allergies: Allergy[];
  dewormings: Deworming[];
  surgeries: Surgery[];
  consultations: Consultation[];
  hospitalizations: Hospitalization[];
  documents: VetDocument[];
}

const PROFILE: AnimalProfile = {
  id: 1,
  clientId: 1,
  name: 'Toby',
  species: 'Perro',
  breed: 'Labrador',
  sex: 'Macho',
  birthDate: '2020-05-12',
  weightKg: 28.4,
  color: 'Dorado',
  microchip: '981000012345678',
  neutered: true,
  diet: 'Alimento seco premium adulto, 2 raciones/día',
  ownerName: 'María González',

  vaccines: [
    { id: 1, name: 'Óctuple (DHPPiL)', date: '2024-03-10', nextDate: '2025-03-10', lot: 'VX-8841', vet: 'Dr. Pérez' },
    { id: 2, name: 'Antirrábica', date: '2024-03-10', nextDate: '2025-03-10', lot: 'RB-2210', vet: 'Dr. Pérez' },
    { id: 3, name: 'Tos de las perreras (KC)', date: '2024-06-01', nextDate: '2025-06-01', lot: 'KC-5521', vet: 'Dra. Soto' },
  ],

  diseases: [
    { id: 1, name: 'Otitis externa', diagnosedAt: '2023-11-20', status: 'Resuelta', notes: 'Oído derecho, respondió a tratamiento tópico.' },
    { id: 2, name: 'Dermatitis atópica', diagnosedAt: '2024-02-05', status: 'Crónica', notes: 'Control estacional con antihistamínicos.' },
  ],

  allergies: [
    { id: 1, allergen: 'Pollo', reaction: 'Prurito y enrojecimiento cutáneo', severity: 'Moderada' },
    { id: 2, allergen: 'Picadura de pulga', reaction: 'Dermatitis alérgica', severity: 'Severa' },
  ],

  dewormings: [
    { id: 1, product: 'Milbemicina/Praziquantel', type: 'Interna', date: '2024-05-01', nextDate: '2024-08-01' },
    { id: 2, product: 'Fipronil spot-on', type: 'Externa', date: '2024-06-15', nextDate: '2024-07-15' },
  ],

  surgeries: [
    { id: 1, name: 'Orquiectomía (castración)', date: '2021-09-14', surgeon: 'Dr. Pérez', branch: 'Sucursal Centro', notes: 'Sin complicaciones. Recuperación normal.' },
  ],

  consultations: [
    {
      id: 1,
      date: '2024-06-18',
      branch: 'Sucursal Providencia',
      vet: 'Dra. Soto',
      reason: 'Control dermatológico y prurito',
      anamnesis: 'Tutor refiere rascado intenso hace 1 semana, sin cambios de alimentación.',
      vitals: { temperature: '38.6 °C', heartRate: '96 lpm', respRate: '24 rpm', weight: '28.4 kg' },
      physicalExam: 'Eritema en zona ventral y axilas. Oídos limpios. Resto del examen sin hallazgos.',
      diagnosis: 'Reagudización de dermatitis atópica',
      treatment: 'Apoquel 16 mg c/24h por 14 días. Shampoo medicado 2 veces/semana.',
      prognosis: 'Favorable',
      exams: [
        { id: 1, name: 'Citología cutánea', result: 'Sin levaduras ni bacterias relevantes', status: 'Normal' },
        { id: 2, name: 'Raspado de piel', result: 'Negativo a ácaros', status: 'Normal' },
      ],
      prescriptions: [
        {
          id: 1, date: '2024-06-18', vet: 'Dra. Soto',
          items: [{ drug: 'Oclacitinib (Apoquel) 16 mg', dose: '1 comprimido', frequency: 'Cada 24h', duration: '14 días' }],
          notes: 'Administrar con alimento.',
        },
      ],
    },
    {
      id: 2,
      date: '2024-03-10',
      branch: 'Sucursal Centro',
      vet: 'Dr. Pérez',
      reason: 'Vacunación anual y chequeo general',
      anamnesis: 'Paciente sano, al día en desparasitación.',
      vitals: { temperature: '38.4 °C', heartRate: '90 lpm', respRate: '22 rpm', weight: '28.0 kg' },
      physicalExam: 'Examen físico general dentro de parámetros normales.',
      diagnosis: 'Paciente clínicamente sano',
      treatment: 'Refuerzo vacunal óctuple y antirrábica.',
      prognosis: 'Excelente',
      exams: [],
      prescriptions: [],
    },
  ],

  hospitalizations: [
    {
      id: 1,
      admissionDate: '2024-01-22 09:30',
      dischargeDate: '2024-01-24 18:00',
      branch: 'Sucursal Centro',
      vet: 'Dr. Pérez',
      reason: 'Gastroenteritis aguda con deshidratación',
      status: 'Alta',
      diagnosis: 'Gastroenteritis inespecífica, deshidratación 7%',
      plan: 'Fluidoterapia IV, antieméticos, protector gástrico y ayuno controlado 24h.',
      controls: [
        { time: '22/01 10:00', temperature: '39.4 °C', heartRate: '120 lpm', respRate: '32 rpm', notes: 'Ingreso. Decaído, mucosas secas.' },
        { time: '22/01 14:00', temperature: '39.1 °C', heartRate: '110 lpm', respRate: '28 rpm', notes: 'Tolera fluidos. Sin vómitos.' },
        { time: '22/01 20:00', temperature: '38.8 °C', heartRate: '104 lpm', respRate: '26 rpm', notes: 'Mejoría del estado de ánimo.' },
        { time: '23/01 08:00', temperature: '38.6 °C', heartRate: '98 lpm', respRate: '24 rpm', notes: 'Come dieta blanda. Heces formadas.' },
        { time: '24/01 09:00', temperature: '38.5 °C', heartRate: '96 lpm', respRate: '22 rpm', notes: 'Estable. Se evalúa alta.' },
      ],
      medications: [
        { id: 1, drug: 'Ringer Lactato', dose: '500 ml', route: 'IV', time: '22/01 10:15', administeredBy: 'TM Ríos' },
        { id: 2, drug: 'Maropitant', dose: '28 mg', route: 'SC', time: '22/01 10:30', administeredBy: 'TM Ríos' },
        { id: 3, drug: 'Omeprazol', dose: '20 mg', route: 'IV', time: '22/01 11:00', administeredBy: 'TM Díaz' },
        { id: 4, drug: 'Maropitant', dose: '28 mg', route: 'SC', time: '23/01 10:30', administeredBy: 'TM Díaz' },
      ],
      prescriptions: [
        {
          id: 2, date: '2024-01-24', vet: 'Dr. Pérez',
          items: [
            { drug: 'Omeprazol 20 mg', dose: '1 comprimido', frequency: 'Cada 24h', duration: '5 días' },
            { drug: 'Probiótico canino', dose: '1 sobre', frequency: 'Cada 12h', duration: '7 días' },
          ],
          notes: 'Dieta blanda gradual. Control en 7 días.',
        },
      ],
    },
  ],

  documents: [
    { id: 1, name: 'Hemograma completo 22-01-2024.pdf', type: 'Examen', source: 'Hospitalización', date: '2024-01-22', sizeKb: 142 },
    { id: 2, name: 'Radiografía abdominal.jpg', type: 'Imagen', source: 'Hospitalización', date: '2024-01-22', sizeKb: 890 },
    { id: 3, name: 'Receta dermatológica.pdf', type: 'Receta', source: 'Consulta médica', date: '2024-06-18', sizeKb: 64 },
    { id: 4, name: 'Citología cutánea - informe.pdf', type: 'Informe', source: 'Consulta médica', date: '2024-06-18', sizeKb: 98 },
    { id: 5, name: 'Consentimiento quirúrgico.pdf', type: 'Consentimiento', source: 'General', date: '2021-09-14', sizeKb: 55 },
    { id: 6, name: 'Carnet de vacunas.pdf', type: 'Informe', source: 'General', date: '2024-06-01', sizeKb: 120 },
  ],
};

/** Simula una llamada al API: devuelve el perfil clínico de una mascota. */
export function getAnimalProfile(animalId: number): Promise<AnimalProfile> {
  return new Promise((resolve) => {
    setTimeout(() => resolve({ ...PROFILE, id: animalId }), 400);
  });
}

/* ───────────────── Búsqueda de animales ───────────────── */

export interface AnimalSearchItem {
  id: number;
  name: string;
  species: string;
  breed: string;
  sex: 'Macho' | 'Hembra';
  ownerName: string;
  ownerRut: string;
}

const ANIMAL_INDEX: AnimalSearchItem[] = [
  { id: 1, name: 'Toby', species: 'Perro', breed: 'Labrador', sex: 'Macho', ownerName: 'María González', ownerRut: '12.345.678-9' },
  { id: 2, name: 'Luna', species: 'Gato', breed: 'Siamés', sex: 'Hembra', ownerName: 'María González', ownerRut: '12.345.678-9' },
  { id: 3, name: 'Rocky', species: 'Perro', breed: 'Bulldog Francés', sex: 'Macho', ownerName: 'Pedro Lagos', ownerRut: '9.876.543-2' },
  { id: 4, name: 'Mia', species: 'Gato', breed: 'Persa', sex: 'Hembra', ownerName: 'Pedro Lagos', ownerRut: '9.876.543-2' },
  { id: 5, name: 'Zeus', species: 'Perro', breed: 'Pastor Alemán', sex: 'Macho', ownerName: 'Carlos Rojas', ownerRut: '15.222.333-4' },
  { id: 6, name: 'Nina', species: 'Perro', breed: 'Poodle', sex: 'Hembra', ownerName: 'Carlos Rojas', ownerRut: '15.222.333-4' },
  { id: 7, name: 'Simba', species: 'Gato', breed: 'Angora', sex: 'Macho', ownerName: 'Ana Martínez', ownerRut: '18.444.555-6' },
  { id: 8, name: 'Max', species: 'Perro', breed: 'Pastor Alemán', sex: 'Macho', ownerName: 'Ana Martínez', ownerRut: '18.444.555-6' },
  { id: 9, name: 'Coco', species: 'Ave', breed: 'Cacatúa', sex: 'Hembra', ownerName: 'Jorge Díaz', ownerRut: '11.777.888-9' },
  { id: 10, name: 'Pelusa', species: 'Conejo', breed: 'Cabeza de León', sex: 'Hembra', ownerName: 'Jorge Díaz', ownerRut: '11.777.888-9' },
];

/** Simula búsqueda por nombre de animal o por dueño (nombre/RUT). */
export function searchAnimals(term: string): Promise<AnimalSearchItem[]> {
  const q = term.trim().toLowerCase();
  return new Promise((resolve) => {
    setTimeout(() => {
      if (!q) {
        resolve(ANIMAL_INDEX);
        return;
      }
      resolve(
        ANIMAL_INDEX.filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            a.ownerName.toLowerCase().includes(q) ||
            a.ownerRut.toLowerCase().includes(q) ||
            a.breed.toLowerCase().includes(q),
        ),
      );
    }, 350);
  });
}
