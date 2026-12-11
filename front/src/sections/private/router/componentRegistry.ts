import { lazy, type ComponentType } from 'react';

/**
 * Registry de componentes de páginas privadas.
 * Cada key corresponde al identificador que viene del backend en module.
 * Se usa lazy() para code-splitting automático.
 */
const componentRegistry: Record<string, React.LazyExoticComponent<ComponentType>> = {
 home: lazy(() => import('../pages/home/Home')),


  productos: lazy(() => import('../pages/Products/Productos')),
  ventasProductos: lazy(() => import('../pages/Products/Productos')),
  ventasSettings: lazy(() => import('../pages/sales/config/Config')),
  clients:lazy(() => import('../pages/clients/Clients')),
  // Clínica veterinaria
  animals: lazy(() => import('../pages/animals/AnimalsSearch')),
  animalProfile: lazy(() => import('../pages/animals/Animals')),
  whatsApp: lazy(() => import('../pages/settings/module/whatsApp/WhatsApp')),
  Hospitalization: lazy(() => import('../pages/clinical/Hospitalization')),
  medicalConsultation: lazy(() => import('../pages/clinical/MedicalConsultation')),

  //configuracion
  access: lazy(() => import('../pages/settings/module/settingsbranch/Settings')),
  branches: lazy(() => import('../pages/settings/module/branches/Branches')),
  globalAccess: lazy(() => import('../pages/settings/module/globalAccess/GlobalAccess')),
  prescriptionConfig: lazy(() => import('../pages/settings/module/prescription/Prescriptions')),
  siteDesign: lazy(() => import('../pages/settings/module/siteDesign/SiteDesign')),
  doctorSignature: lazy(() =>import('../pages/settings/module/doctorSignature/DoctorSignature')),
  species: lazy(() => import('../pages/settings/module/species/SpeciesCatalog')),
  


};
export default componentRegistry;
