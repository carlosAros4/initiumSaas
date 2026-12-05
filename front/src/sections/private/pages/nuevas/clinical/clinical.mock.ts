// Mock front-only compartido para los módulos de Hospitalización y Consulta médica.
// Cuando exista el API real, reemplazar las funciones get*/update* por llamadas con fetcher.

/* ───────────────── Tipos comunes ───────────────── */

export interface PatientRef {
  animalId: number;
  name: string;
  species: string;
  breed: string;
  sex: 'Macho' | 'Hembra';
  ownerName: string;
}

export interface PrescriptionItem {
  drug: string;
  dose: string;
  frequency: string;
  duration: string;
}

export interface Prescription {
  id: number;
  date: string;
  vet: string;
  items: PrescriptionItem[];
  notes: string;
}

/* ───────────────── Hospitalización ───────────────── */

export interface HourlyControl {
  id: number;
  time: string;
  temperature: string;
  heartRate: string;
  respRate: string;
  mucous: string;      // mucosas
  painScale: string;   // escala de dolor 0-10
  notes: string;
  by: string;
}

export interface MedicationLog {
  id: number;
  drug: string;
  dose: string;
  route: string;       // IV, IM, SC, oral
  time: string;
  administeredBy: string;
  status: 'Administrado' | 'Pendiente' | 'Suspendido';
}

export interface FluidTherapy {
  id: number;
  solution: string;
  rate: string;        // ml/h
  startTime: string;
  volume: string;
}

export interface EvolutionNote {
  id: number;
  datetime: string;
  vet: string;
  note: string;
}

export type HospStatus = 'En curso' | 'Crítico' | 'Estable' | 'Alta';

export interface HospExam {
  id: number;
  name: string;
  type: 'Laboratorio' | 'Imagenología' | 'Otro';
  requestedAt: string;
  status: 'Solicitado' | 'En proceso' | 'Listo';
  result: string;
  fileName: string | null;
}

export interface VitalSignLog {
  id: number;
  time: string;
  spo2: string;        // saturación de oxígeno %
  temperature: string;
  heartRate: string;
  respRate: string;
  bloodPressure: string;
  glucose: string;
  by: string;
}

export interface HospitalizationCase {
  id: number;
  patient: PatientRef;
  cage: string;              // jaula/box
  branch: string;
  vet: string;
  admissionDate: string;
  dischargeDate: string | null;
  status: HospStatus;
  reason: string;
  diagnosis: string;
  plan: string;
  diet: string;
  weightKg: number;
  controls: HourlyControl[];
  medications: MedicationLog[];
  fluids: FluidTherapy[];
  evolution: EvolutionNote[];
  prescriptions: Prescription[];
  exams: HospExam[];
  vitalsLog: VitalSignLog[];
}

/* ───────────────── Consulta médica ───────────────── */

export interface LabExam {
  id: number;
  name: string;
  result: string;
  status: 'Normal' | 'Alterado' | 'Pendiente';
}

export interface ConsultDocument {
  id: number;
  name: string;
  type: 'Examen' | 'Imagen' | 'Receta' | 'Informe' | 'Consentimiento';
  date: string;
}

export interface Consultation {
  id: number;
  patient: PatientRef;
  date: string;
  branch: string;
  vet: string;
  type: 'General' | 'Control' | 'Urgencia' | 'Especialidad';
  status: 'En curso' | 'Finalizada';
  reason: string;
  anamnesis: string;
  vitals: { temperature: string; heartRate: string; respRate: string; weight: string; bodyCondition: string };
  physicalExam: string;
  diagnosis: string;
  differentials: string;
  treatment: string;
  prognosis: string;
  nextControl: string | null;
  exams: LabExam[];
  prescriptions: Prescription[];
  documents: ConsultDocument[];
}

/* ───────────────── Datos mock ───────────────── */

const HOSPITALIZATIONS: HospitalizationCase[] = [
  {
    id: 1,
    patient: { animalId: 1, name: 'Toby', species: 'Perro', breed: 'Labrador', sex: 'Macho', ownerName: 'María González' },
    cage: 'Box 3',
    branch: 'Sucursal Centro',
    vet: 'Dr. Pérez',
    admissionDate: '2024-01-22 09:30',
    dischargeDate: null,
    status: 'Estable',
    reason: 'Gastroenteritis aguda con deshidratación',
    diagnosis: 'Gastroenteritis inespecífica, deshidratación 7%',
    plan: 'Fluidoterapia IV, antieméticos, protector gástrico y ayuno controlado 24h.',
    diet: 'Ayuno 24h, luego dieta blanda gastrointestinal',
    weightKg: 28.4,
    controls: [
      { id: 1, time: '22/01 10:00', temperature: '39.4 °C', heartRate: '120 lpm', respRate: '32 rpm', mucous: 'Secas, rosadas', painScale: '3/10', notes: 'Ingreso. Decaído.', by: 'TM Ríos' },
      { id: 2, time: '22/01 14:00', temperature: '39.1 °C', heartRate: '110 lpm', respRate: '28 rpm', mucous: 'Húmedas', painScale: '2/10', notes: 'Tolera fluidos.', by: 'TM Ríos' },
      { id: 3, time: '22/01 20:00', temperature: '38.8 °C', heartRate: '104 lpm', respRate: '26 rpm', mucous: 'Rosadas', painScale: '1/10', notes: 'Mejoría del ánimo.', by: 'TM Díaz' },
    ],
    medications: [
      { id: 1, drug: 'Ringer Lactato', dose: '500 ml', route: 'IV', time: '22/01 10:15', administeredBy: 'TM Ríos', status: 'Administrado' },
      { id: 2, drug: 'Maropitant', dose: '28 mg', route: 'SC', time: '22/01 10:30', administeredBy: 'TM Ríos', status: 'Administrado' },
      { id: 3, drug: 'Omeprazol', dose: '20 mg', route: 'IV', time: '22/01 11:00', administeredBy: 'TM Díaz', status: 'Administrado' },
      { id: 4, drug: 'Maropitant', dose: '28 mg', route: 'SC', time: '23/01 10:30', administeredBy: '—', status: 'Pendiente' },
    ],
    fluids: [
      { id: 1, solution: 'Ringer Lactato', rate: '60 ml/h', startTime: '22/01 10:15', volume: '500 ml' },
    ],
    evolution: [
      { id: 1, datetime: '22/01 10:00', vet: 'Dr. Pérez', note: 'Ingresa por vómitos y diarrea de 24h. Se inicia fluidoterapia y antieméticos.' },
      { id: 2, datetime: '22/01 20:00', vet: 'Dr. Pérez', note: 'Buena respuesta al tratamiento. Sin vómitos en las últimas 6h.' },
    ],
    prescriptions: [],
    exams: [
      { id: 1, name: 'Hemograma completo', type: 'Laboratorio', requestedAt: '22/01 10:00', status: 'Listo', result: 'Leucocitosis leve. Resto normal.', fileName: 'hemograma_22-01.pdf' },
      { id: 2, name: 'Radiografía abdominal', type: 'Imagenología', requestedAt: '22/01 10:20', status: 'Listo', result: 'Sin cuerpos extraños ni obstrucción.', fileName: 'rx_abdomen.jpg' },
    ],
    vitalsLog: [
      { id: 1, time: '22/01 10:00', spo2: '96%', temperature: '39.4 °C', heartRate: '120 lpm', respRate: '32 rpm', bloodPressure: '130/80', glucose: '95 mg/dL', by: 'TM Ríos' },
      { id: 2, time: '22/01 16:00', spo2: '98%', temperature: '38.9 °C', heartRate: '108 lpm', respRate: '26 rpm', bloodPressure: '125/78', glucose: '98 mg/dL', by: 'TM Díaz' },
    ],
  },
  {
    id: 2,
    patient: { animalId: 2, name: 'Luna', species: 'Gato', breed: 'Siamés', sex: 'Hembra', ownerName: 'María González' },
    cage: 'Box 1',
    branch: 'Sucursal Providencia',
    vet: 'Dra. Soto',
    admissionDate: '2024-01-23 16:00',
    dischargeDate: null,
    status: 'Crítico',
    reason: 'Obstrucción urinaria',
    diagnosis: 'Obstrucción uretral, azotemia',
    plan: 'Sondaje urinario, fluidoterapia, monitoreo de electrolitos y diuresis.',
    diet: 'Dieta urinaria húmeda',
    weightKg: 4.2,
    controls: [
      { id: 1, time: '23/01 16:30', temperature: '37.8 °C', heartRate: '160 lpm', respRate: '36 rpm', mucous: 'Pálidas', painScale: '6/10', notes: 'Ingreso crítico. Globo vesical.', by: 'TM Díaz' },
      { id: 2, time: '23/01 22:00', temperature: '38.2 °C', heartRate: '150 lpm', respRate: '30 rpm', mucous: 'Rosadas pálidas', painScale: '4/10', notes: 'Sonda permeable, buena diuresis.', by: 'TM Ríos' },
    ],
    medications: [
      { id: 1, drug: 'Suero fisiológico 0.9%', dose: '250 ml', route: 'IV', time: '23/01 16:45', administeredBy: 'TM Díaz', status: 'Administrado' },
      { id: 2, drug: 'Buprenorfina', dose: '0.04 mg', route: 'IV', time: '23/01 17:00', administeredBy: 'TM Díaz', status: 'Administrado' },
    ],
    fluids: [
      { id: 1, solution: 'NaCl 0.9%', rate: '15 ml/h', startTime: '23/01 16:45', volume: '250 ml' },
    ],
    evolution: [
      { id: 1, datetime: '23/01 16:30', vet: 'Dra. Soto', note: 'Ingresa con obstrucción uretral. Se realiza desobstrucción y sondaje.' },
    ],
    prescriptions: [],
    exams: [
      { id: 1, name: 'Perfil bioquímico (BUN/Crea/K+)', type: 'Laboratorio', requestedAt: '23/01 16:30', status: 'Listo', result: 'Azotemia e hiperkalemia moderada.', fileName: 'bioquimico_23-01.pdf' },
      { id: 2, name: 'Ecografía vesical', type: 'Imagenología', requestedAt: '23/01 17:00', status: 'En proceso', result: '', fileName: null },
    ],
    vitalsLog: [
      { id: 1, time: '23/01 16:30', spo2: '94%', temperature: '37.8 °C', heartRate: '160 lpm', respRate: '36 rpm', bloodPressure: '110/70', glucose: '110 mg/dL', by: 'TM Díaz' },
    ],
  },
  {
    id: 3,
    patient: { animalId: 8, name: 'Max', species: 'Perro', breed: 'Pastor Alemán', sex: 'Macho', ownerName: 'Carlos Rojas' },
    cage: 'Box 5',
    branch: 'Sucursal Centro',
    vet: 'Dr. Pérez',
    admissionDate: '2024-01-20 11:00',
    dischargeDate: '2024-01-24 12:00',
    status: 'Alta',
    reason: 'Post-operatorio cirugía ortopédica',
    diagnosis: 'Fractura de fémur reducida quirúrgicamente',
    plan: 'Manejo del dolor, reposo y curación de herida.',
    diet: 'Alimento habitual',
    weightKg: 34.2,
    controls: [
      { id: 1, time: '20/01 12:00', temperature: '38.6 °C', heartRate: '90 lpm', respRate: '22 rpm', mucous: 'Rosadas', painScale: '4/10', notes: 'Recuperación anestésica normal.', by: 'TM Ríos' },
    ],
    medications: [
      { id: 1, drug: 'Tramadol', dose: '100 mg', route: 'IV', time: '20/01 12:30', administeredBy: 'TM Ríos', status: 'Administrado' },
    ],
    fluids: [],
    evolution: [
      { id: 1, datetime: '24/01 12:00', vet: 'Dr. Pérez', note: 'Paciente estable, herida limpia. Se otorga alta con indicaciones.' },
    ],
    prescriptions: [
      { id: 1, date: '2024-01-24', vet: 'Dr. Pérez', items: [{ drug: 'Tramadol 50 mg', dose: '1 comprimido', frequency: 'Cada 8h', duration: '5 días' }], notes: 'Reposo estricto 4 semanas.' },
    ],
    exams: [
      { id: 1, name: 'Radiografía de fémur (control)', type: 'Imagenología', requestedAt: '20/01 11:30', status: 'Listo', result: 'Osteosíntesis en buena posición.', fileName: 'rx_femur_control.jpg' },
    ],
    vitalsLog: [
      { id: 1, time: '20/01 12:00', spo2: '97%', temperature: '38.6 °C', heartRate: '90 lpm', respRate: '22 rpm', bloodPressure: '128/82', glucose: '92 mg/dL', by: 'TM Ríos' },
    ],
  },
];

const CONSULTATIONS: Consultation[] = [
  {
    id: 1,
    patient: { animalId: 1, name: 'Toby', species: 'Perro', breed: 'Labrador', sex: 'Macho', ownerName: 'María González' },
    date: '2024-06-18',
    branch: 'Sucursal Providencia',
    vet: 'Dra. Soto',
    type: 'Especialidad',
    status: 'Finalizada',
    reason: 'Control dermatológico y prurito',
    anamnesis: 'Tutor refiere rascado intenso hace 1 semana, sin cambios de alimentación.',
    vitals: { temperature: '38.6 °C', heartRate: '96 lpm', respRate: '24 rpm', weight: '28.4 kg', bodyCondition: '5/9' },
    physicalExam: 'Eritema en zona ventral y axilas. Oídos limpios.',
    diagnosis: 'Reagudización de dermatitis atópica',
    differentials: 'Dermatitis por pulgas, alergia alimentaria, sarna.',
    treatment: 'Apoquel 16 mg c/24h por 14 días. Shampoo medicado.',
    prognosis: 'Favorable',
    nextControl: '2024-07-02',
    exams: [
      { id: 1, name: 'Citología cutánea', result: 'Sin levaduras ni bacterias relevantes', status: 'Normal' },
      { id: 2, name: 'Raspado de piel', result: 'Negativo a ácaros', status: 'Normal' },
    ],
    prescriptions: [
      { id: 1, date: '2024-06-18', vet: 'Dra. Soto', items: [{ drug: 'Oclacitinib 16 mg', dose: '1 comprimido', frequency: 'Cada 24h', duration: '14 días' }], notes: 'Administrar con alimento.' },
    ],
    documents: [
      { id: 1, name: 'Citología cutánea - informe.pdf', type: 'Informe', date: '2024-06-18' },
      { id: 2, name: 'Receta dermatológica.pdf', type: 'Receta', date: '2024-06-18' },
    ],
  },
  {
    id: 2,
    patient: { animalId: 6, name: 'Nina', species: 'Perro', breed: 'Poodle', sex: 'Hembra', ownerName: 'Pedro Lagos' },
    date: '2024-06-15',
    branch: 'Sucursal Centro',
    vet: 'Dr. Pérez',
    type: 'General',
    status: 'Finalizada',
    reason: 'Chequeo general y vacunación',
    anamnesis: 'Paciente sana, al día en desparasitación.',
    vitals: { temperature: '38.4 °C', heartRate: '100 lpm', respRate: '26 rpm', weight: '7.5 kg', bodyCondition: '5/9' },
    physicalExam: 'Examen físico general dentro de parámetros normales.',
    diagnosis: 'Paciente clínicamente sana',
    differentials: '—',
    treatment: 'Refuerzo vacunal óctuple.',
    prognosis: 'Excelente',
    nextControl: null,
    exams: [],
    prescriptions: [],
    documents: [],
  },
  {
    id: 3,
    patient: { animalId: 2, name: 'Luna', species: 'Gato', breed: 'Siamés', sex: 'Hembra', ownerName: 'María González' },
    date: '2024-05-30',
    branch: 'Sucursal Providencia',
    vet: 'Dra. Soto',
    type: 'Urgencia',
    status: 'Finalizada',
    reason: 'Vómitos y decaimiento',
    anamnesis: 'Vómitos de 12h, rechazo al alimento.',
    vitals: { temperature: '39.0 °C', heartRate: '180 lpm', respRate: '34 rpm', weight: '4.2 kg', bodyCondition: '4/9' },
    physicalExam: 'Dolor abdominal leve a la palpación. Deshidratación 5%.',
    diagnosis: 'Gastritis aguda',
    differentials: 'Cuerpo extraño, intoxicación.',
    treatment: 'Antiemético, fluidos SC, dieta blanda.',
    prognosis: 'Bueno',
    nextControl: '2024-06-03',
    exams: [
      { id: 1, name: 'Ecografía abdominal', result: 'Sin cuerpos extraños. Pared gástrica engrosada.', status: 'Alterado' },
    ],
    prescriptions: [
      { id: 1, date: '2024-05-30', vet: 'Dra. Soto', items: [{ drug: 'Maropitant 16 mg', dose: '0.5 comprimido', frequency: 'Cada 24h', duration: '3 días' }], notes: 'Control si persisten vómitos.' },
    ],
    documents: [
      { id: 1, name: 'Ecografía abdominal.jpg', type: 'Imagen', date: '2024-05-30' },
    ],
  },
];

/* ───────────────── Funciones mock (simulan API) ───────────────── */

let hospCache: HospitalizationCase[] = HOSPITALIZATIONS.map((h) => ({ ...h }));

export function getHospitalizations(): Promise<HospitalizationCase[]> {
  return new Promise((resolve) => setTimeout(() => resolve(hospCache.map((h) => ({ ...h }))), 400));
}

export function dischargeHospitalization(id: number, date: string): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      hospCache = hospCache.map((h) =>
        h.id === id ? { ...h, status: 'Alta' as HospStatus, dischargeDate: date } : h,
      );
      resolve();
    }, 300);
  });
}

export function getHospitalization(id: number): Promise<HospitalizationCase | null> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const found = hospCache.find((h) => h.id === id);
      resolve(found ? { ...found } : null);
    }, 350);
  });
}

/* ── Operaciones de escritura (mock) sobre una hospitalización ── */

function mutate(id: number, fn: (h: HospitalizationCase) => HospitalizationCase): Promise<HospitalizationCase> {
  return new Promise((resolve) => {
    setTimeout(() => {
      hospCache = hospCache.map((h) => (h.id === id ? fn(h) : h));
      resolve({ ...hospCache.find((h) => h.id === id)! });
    }, 300);
  });
}

const nextId = (arr: { id: number }[]) => (arr.length ? Math.max(...arr.map((x) => x.id)) + 1 : 1);

export function addEvolutionNote(id: number, data: Omit<EvolutionNote, 'id'>) {
  return mutate(id, (h) => ({ ...h, evolution: [...h.evolution, { ...data, id: nextId(h.evolution) }] }));
}

export function addMedication(id: number, data: Omit<MedicationLog, 'id'>) {
  return mutate(id, (h) => ({ ...h, medications: [...h.medications, { ...data, id: nextId(h.medications) }] }));
}

export function addVitalSign(id: number, data: Omit<VitalSignLog, 'id'>) {
  return mutate(id, (h) => ({ ...h, vitalsLog: [...h.vitalsLog, { ...data, id: nextId(h.vitalsLog) }] }));
}

export function addExam(id: number, data: Omit<HospExam, 'id'>) {
  return mutate(id, (h) => ({ ...h, exams: [...h.exams, { ...data, id: nextId(h.exams) }] }));
}

export function addPrescription(id: number, data: Omit<Prescription, 'id'>) {
  return mutate(id, (h) => ({ ...h, prescriptions: [...h.prescriptions, { ...data, id: nextId(h.prescriptions) }] }));
}

export function addFluid(id: number, data: Omit<FluidTherapy, 'id'>) {
  return mutate(id, (h) => ({ ...h, fluids: [...h.fluids, { ...data, id: nextId(h.fluids) }] }));
}

/* ── Consultas (lectura + escritura mock) ── */

let consultCache: Consultation[] = CONSULTATIONS.map((c) => ({ ...c }));

export function getConsultations(): Promise<Consultation[]> {
  return new Promise((resolve) => setTimeout(() => resolve(consultCache.map((c) => ({ ...c }))), 400));
}

export function getConsultation(id: number): Promise<Consultation | null> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const found = consultCache.find((c) => c.id === id);
      resolve(found ? { ...found } : null);
    }, 300);
  });
}

/** Crea una consulta "En curso" seleccionando solo el paciente. */
export function createConsultation(patient: PatientRef, vet: string, branch: string): Promise<Consultation> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const id = consultCache.length ? Math.max(...consultCache.map((c) => c.id)) + 1 : 1;
      const consultation: Consultation = {
        id,
        patient,
        date: new Date().toISOString().slice(0, 10),
        branch,
        vet,
        type: 'General',
        status: 'En curso',
        reason: '',
        anamnesis: '',
        vitals: { temperature: '', heartRate: '', respRate: '', weight: '', bodyCondition: '' },
        physicalExam: '',
        diagnosis: '',
        differentials: '',
        treatment: '',
        prognosis: '',
        nextControl: null,
        exams: [],
        prescriptions: [],
        documents: [],
      };
      consultCache = [consultation, ...consultCache];
      resolve({ ...consultation });
    }, 300);
  });
}

function mutateConsult(id: number, fn: (c: Consultation) => Consultation): Promise<Consultation> {
  return new Promise((resolve) => {
    setTimeout(() => {
      consultCache = consultCache.map((c) => (c.id === id ? fn(c) : c));
      resolve({ ...consultCache.find((c) => c.id === id)! });
    }, 250);
  });
}

/** Actualiza campos clínicos de la consulta (anamnesis, examen, diagnóstico, etc.). */
export function updateConsultation(id: number, patch: Partial<Consultation>): Promise<Consultation> {
  return mutateConsult(id, (c) => ({ ...c, ...patch }));
}

export function addConsultExam(id: number, data: Omit<LabExam, 'id'>) {
  return mutateConsult(id, (c) => ({ ...c, exams: [...c.exams, { ...data, id: (c.exams.length ? Math.max(...c.exams.map((e) => e.id)) + 1 : 1) }] }));
}

export function addConsultPrescription(id: number, data: Omit<Prescription, 'id'>) {
  return mutateConsult(id, (c) => ({ ...c, prescriptions: [...c.prescriptions, { ...data, id: (c.prescriptions.length ? Math.max(...c.prescriptions.map((p) => p.id)) + 1 : 1) }] }));
}

export function addConsultDocument(id: number, data: Omit<ConsultDocument, 'id'>) {
  return mutateConsult(id, (c) => ({ ...c, documents: [...c.documents, { ...data, id: (c.documents.length ? Math.max(...c.documents.map((d) => d.id)) + 1 : 1) }] }));
}

export function finalizeConsultation(id: number) {
  return mutateConsult(id, (c) => ({ ...c, status: 'Finalizada' }));
}

export const BRANCHES = ['Sucursal Centro', 'Sucursal Providencia'] as const;
export const VETS = ['Dr. Pérez', 'Dra. Soto'] as const;
