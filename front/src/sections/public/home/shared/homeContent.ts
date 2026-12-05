/**
 * Contenido compartido por las variantes de la home pública.
 * Cifras, testimonios y precios son DATOS DE EJEMPLO: reemplazar por datos reales antes de publicar.
 */
import type { SvgIconComponent } from '@mui/icons-material';
import PetsIcon from '@mui/icons-material/Pets';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import DrawIcon from '@mui/icons-material/Draw';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import StoreIcon from '@mui/icons-material/Store';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import InsightsIcon from '@mui/icons-material/Insights';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import LockIcon from '@mui/icons-material/Lock';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';

export const BRAND = 'Initium';

export const NAV_LINKS = [
  { label: 'Producto', href: '#producto' },
  { label: 'Veterinarias', href: '#veterinarias' },
  { label: 'Precios', href: '#precios' },
  { label: 'Preguntas', href: '#faq' },
];

export interface Feature {
  icon: SvgIconComponent;
  title: string;
  desc: string;
}

/** Capacidades de plataforma (cualquier tipo de empresa) */
export const PLATFORM_FEATURES: Feature[] = [
  { icon: StoreIcon, title: 'Multi-sucursal', desc: 'Cada sede con su equipo, agenda y caja. Cambia de sucursal en un clic sin perder el contexto.' },
  { icon: AdminPanelSettingsIcon, title: 'Perfiles y permisos', desc: 'Define qué ve y qué puede hacer cada persona: recepción, doctores, administración.' },
  { icon: InsightsIcon, title: 'Reportes en tiempo real', desc: 'Atenciones, ventas y ocupación por sucursal para decidir con datos y no con intuición.' },
  { icon: CloudDoneIcon, title: '100% en la nube', desc: 'Sin instalaciones ni servidores. Funciona en el computador del mesón y en el celular del doctor.' },
  { icon: LockIcon, title: 'Datos aislados por empresa', desc: 'Cada empresa vive en su propio espacio de datos, con sesiones cifradas y acceso controlado.' },
  { icon: SupportAgentIcon, title: 'Soporte local', desc: 'Te ayudamos a migrar tus fichas y a capacitar al equipo, en español y en tu horario.' },
];

/** Módulos del vertical veterinario (coinciden con lo que existe/está en curso en el producto) */
export const VET_MODULES: Feature[] = [
  { icon: PetsIcon, title: 'Tutores y mascotas', desc: 'Ficha del tutor con RUT y todas sus mascotas: especie, raza, peso, alergias y antecedentes.' },
  { icon: MedicalServicesIcon, title: 'Consultas clínicas', desc: 'Anamnesis, examen físico, diagnóstico y tratamiento en una ficha ordenada y rápida de llenar.' },
  { icon: LocalHospitalIcon, title: 'Hospitalización', desc: 'Pacientes internados, controles por turno y tratamientos pendientes a la vista de todo el equipo.' },
  { icon: DrawIcon, title: 'Recetas con firma', desc: 'Genera la receta en PDF con la firma digital del doctor y tu plantilla de clínica.' },
  { icon: WhatsAppIcon, title: 'WhatsApp integrado', desc: 'Recordatorios de vacunas y controles, confirmación de horas y envío de recetas por WhatsApp.' },
  { icon: PointOfSaleIcon, title: 'Ventas y caja', desc: 'Cobra consultas, fármacos y productos desde la misma ficha. Cierre de caja por sucursal.' },
];

export const STEPS = [
  { n: '01', title: 'Crea tu empresa', desc: 'Regístrate con tu RUT, elige "Veterinaria" y tu espacio queda listo en menos de un minuto.' },
  { n: '02', title: 'Configura tu equipo', desc: 'Agrega sucursales, doctores y recepción con sus perfiles. Sube la firma de cada doctor.' },
  { n: '03', title: 'Empieza a atender', desc: 'Registra tutores y mascotas, abre consultas y envía recetas por WhatsApp desde el día uno.' },
];

/** EJEMPLO: reemplazar por métricas reales de clientes */
export const METRICS = [
  { value: '-40%', label: 'tiempo en registrar una consulta' },
  { value: '3x', label: 'más recordatorios enviados' },
  { value: '-25%', label: 'horas perdidas por inasistencia' },
  { value: '1 min', label: 'para crear tu clínica' },
];

/** EJEMPLO: reemplazar por testimonios reales con autorización */
export const TESTIMONIALS = [
  {
    quote: 'Pasamos de fichas en papel y planillas a tener todo en un solo lugar. Las recetas firmadas por WhatsApp les encantan a los tutores.',
    name: 'Dra. Camila Rojas',
    role: 'Directora médica · Clínica veterinaria (ejemplo)',
    initials: 'CR',
  },
  {
    quote: 'Con tres sucursales, ver la hospitalización y la caja de cada una sin llamar por teléfono nos cambió el día a día.',
    name: 'Matías Fuentes',
    role: 'Administrador · Red de clínicas (ejemplo)',
    initials: 'MF',
  },
  {
    quote: 'La recepción aprendió a usarlo en una mañana. Los permisos por perfil nos dieron tranquilidad con los datos.',
    name: 'Valentina Soto',
    role: 'Jefa de recepción · Hospital veterinario (ejemplo)',
    initials: 'VS',
  },
];

/** EJEMPLO: precios referenciales en CLP + IVA */
export const PLANS = [
  {
    name: 'Inicial',
    price: '$24.990',
    period: '/mes',
    desc: 'Para consultas y veterinarios a domicilio.',
    features: ['1 sucursal', 'Hasta 3 usuarios', 'Fichas, consultas y recetas', 'Recordatorios por WhatsApp'],
    highlighted: false,
    cta: 'Comenzar gratis',
  },
  {
    name: 'Clínica',
    price: '$54.990',
    period: '/mes',
    desc: 'Para clínicas con equipo completo.',
    features: ['Hasta 3 sucursales', 'Usuarios ilimitados', 'Hospitalización y ventas', 'Perfiles y permisos', 'Reportes por sucursal'],
    highlighted: true,
    cta: 'Probar 14 días gratis',
  },
  {
    name: 'Red',
    price: 'A medida',
    period: '',
    desc: 'Para hospitales y cadenas.',
    features: ['Sucursales ilimitadas', 'Migración de datos asistida', 'Soporte prioritario', 'Integraciones a medida'],
    highlighted: false,
    cta: 'Hablar con ventas',
  },
];

export const FAQ = [
  { q: '¿Necesito instalar algo?', a: 'No. Funciona desde el navegador en computador, tablet o celular. Solo necesitas conexión a internet.' },
  { q: '¿Puedo traer mis fichas actuales?', a: 'Sí. Te ayudamos a importar tutores y mascotas desde planillas Excel o desde tu sistema anterior.' },
  { q: '¿Cómo funciona la firma de la receta?', a: 'Cada doctor registra su firma una vez. Al emitir la receta se genera un PDF con tu plantilla y la firma, listo para imprimir o enviar por WhatsApp.' },
  { q: '¿Mis datos están seguros?', a: 'Cada empresa tiene su propio espacio de datos aislado. Las sesiones están cifradas y cada usuario solo ve lo que su perfil permite.' },
  { q: '¿Sirve para otros rubros además de veterinarias?', a: 'Sí. La plataforma base (sucursales, usuarios, perfiles, clientes y ventas) sirve para cualquier empresa; el módulo veterinario se activa al elegir ese tipo de empresa.' },
];

export const LOGOS = ['VetSur', 'Clínica Andes', 'PetCare', 'Hospital Austral', 'Huellitas', 'Animalia'];
