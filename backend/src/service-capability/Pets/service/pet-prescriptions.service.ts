import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DocumentGenerator } from '../../../core/utils/document/DocumentGenerator';
import { formatRut } from '../../../core/utils/rut.utils';
import { IPetsRepository, PETS_REPOSITORY } from '../types/interfaces/clients.repository';
import {
  IPetPrescriptionsRepository,
  PET_PRESCRIPTIONS_REPOSITORY,
} from '../types/interfaces/pet-clinical.repository';
import { CreatePetPrescriptionDto, PetPrescriptionItem } from '../types/dto/pet-prescription.dto';
import { cleanText } from './pet-health.utils';

/** Código de la plantilla de receta en document_template (la misma de Configuración → Receta) */
const PRESCRIPTION_TEMPLATE_CODE = 'receta-digital';

/** Edad legible: '3 años', '5 meses' */
function ageLabel(birthDate: string | null, until: string | null): string {
  if (!birthDate) return '';
  const birth = new Date(`${birthDate.slice(0, 10)}T00:00:00`);
  const end = until ? new Date(`${until.slice(0, 10)}T00:00:00`) : new Date();
  let years = end.getFullYear() - birth.getFullYear();
  let months = end.getMonth() - birth.getMonth();
  if (end.getDate() < birth.getDate()) months -= 1;
  if (months < 0) { years -= 1; months += 12; }
  if (years <= 0) return `${months} ${months === 1 ? 'mes' : 'meses'}`;
  return `${years} ${years === 1 ? 'año' : 'años'}`;
}

/**
 * Recetas emitidas a la mascota. Una receta emitida no se edita ni se elimina;
 * el PDF se genera bajo demanda con la plantilla configurada por la empresa.
 */
@Injectable()
export class PetPrescriptionsService {
  private readonly logger = new Logger(PetPrescriptionsService.name);

  constructor(
    @Inject(PET_PRESCRIPTIONS_REPOSITORY) private readonly repository: IPetPrescriptionsRepository,
    @Inject(PETS_REPOSITORY) private readonly petsRepository: IPetsRepository,
    private readonly documentGenerator: DocumentGenerator,
  ) {}

  async getPrescriptions(petId: number): Promise<PetPrescriptionItem[]> {
    this.logger.log(`[getPrescriptions] petId: ${petId}`);
    await this.ensurePet(petId);
    return this.repository.getPrescriptions(petId);
  }

  async createPrescription(petId: number, dto: CreatePetPrescriptionDto): Promise<PetPrescriptionItem> {
    this.logger.log(`[createPrescription] petId: ${petId}`);
    const pet = await this.ensurePet(petId);
    if (pet.deceasedAt) throw new BadRequestException('No se pueden emitir recetas a una mascota fallecida');

    if (dto.consultationId && dto.hospitalizationId) {
      throw new BadRequestException('La receta debe venir de una consulta o de una hospitalización, no de ambas');
    }
    // El origen debe pertenecer a la misma mascota
    if (dto.consultationId && !(await this.repository.consultationBelongsToPet(petId, dto.consultationId))) {
      throw new NotFoundException('La consulta no existe');
    }
    if (dto.hospitalizationId && !(await this.repository.hospitalizationBelongsToPet(petId, dto.hospitalizationId))) {
      throw new NotFoundException('La hospitalización no existe');
    }

    const items = dto.items
      .map((it) => ({
        drug: (it.drug ?? '').trim(),
        dose: cleanText(it.dose),
        frequency: cleanText(it.frequency),
        duration: cleanText(it.duration),
      }))
      .filter((it) => it.drug !== '');
    if (items.length === 0) throw new BadRequestException('Agrega al menos un medicamento');

    const id = await this.repository.createPrescription(petId, {
      consultationId: dto.consultationId ?? null,
      hospitalizationId: dto.hospitalizationId ?? null,
      diagnosis: cleanText(dto.diagnosis),
      notes: cleanText(dto.notes),
      items,
    });
    return (await this.repository.getPrescriptionById(petId, id)) as PetPrescriptionItem;
  }

  /** Genera el PDF de una receta ya emitida. Devuelve el buffer y un nombre de archivo sugerido */
  async getPrescriptionPdf(petId: number, id: number): Promise<{ pdf: Buffer; fileName: string }> {
    this.logger.log(`[getPrescriptionPdf] petId: ${petId}, id: ${id}`);
    const pet = await this.ensurePet(petId);
    const data = await this.repository.getPdfData(petId, id);
    if (!data) throw new NotFoundException('La receta no existe');

    const { prescription: rx, vet, signature } = data;
    const sexLabel = pet.sex === 'MALE' ? 'Macho' : pet.sex === 'FEMALE' ? 'Hembra' : '';

    const pdf = await this.documentGenerator.createDocument({
      type: 'PDF',
      code: PRESCRIPTION_TEMPLATE_CODE,
      data: {
        medico_nombre: vet ? `${vet.firstName} ${vet.lastName}`.trim() : (rx.vetName ?? ''),
        medico_profesion: signature?.professionalRegistry ?? '',
        medico_especialidad: signature?.specialty ?? '',
        medico_rut: vet ? formatRut(vet.rut, vet.dv) : '',
        medico_firma: signature?.signatureImage ?? '',
        medico_email: vet?.email ?? '',
        medico_rcmv: signature?.rcmv ?? null,
        paciente_nombre: pet.name,
        paciente_especie: pet.species,
        paciente_raza: pet.breed ?? '',
        paciente_sexo: sexLabel,
        paciente_edad: ageLabel(pet.birthDate, pet.deceasedAt),
        paciente_peso: pet.weightKg != null ? `${pet.weightKg} kg` : '',
        paciente_tutor: pet.ownerName,
        paciente_telefono: pet.ownerPhone ?? '',
        fecha: rx.issuedAt.slice(0, 10).split('-').reverse().join('-'),
        diagnostico: rx.diagnosis ?? '',
        indicaciones: rx.notes ?? '',
        medicamentos: rx.items.map((it) => ({
          medicamento_nombre: it.drug,
          medicamento_dosis: it.dose ?? '',
          medicamento_frecuencia: [it.frequency, it.duration && `por ${it.duration}`].filter(Boolean).join(' '),
          medicamento_duracion: it.duration ?? '',
        })),
      },
    });

    const safeName = pet.name.replace(/[^\p{L}\p{N}_-]+/gu, '_');
    return { pdf, fileName: `receta_${safeName}_${rx.id}.pdf` };
  }

  private async ensurePet(petId: number) {
    const pet = await this.petsRepository.getPetById(petId);
    if (!pet) throw new NotFoundException('La mascota no existe');
    return pet;
  }
}
