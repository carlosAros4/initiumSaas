import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { IPetsRepository, PETS_REPOSITORY } from '../types/interfaces/clients.repository';
import { IPetHistoryRepository, PET_HISTORY_REPOSITORY } from '../types/interfaces/pet-clinical.repository';
import {
  CreatePetAllergyDto,
  CreatePetDiseaseDto,
  CreatePetSurgeryDto,
  PetAllergyItem,
  PetDiseaseItem,
  PetSurgeryItem,
  UpdatePetAllergyDto,
  UpdatePetDiseaseDto,
  UpdatePetSurgeryDto,
} from '../types/dto/pet-history.dto';
import { PetResponse } from '../types/dto/Pets.dto';
import { cleanText, validateClinicalDate } from './pet-health.utils';

/** Antecedentes de la mascota: enfermedades, alergias y cirugías */
@Injectable()
export class PetHistoryService {
  private readonly logger = new Logger(PetHistoryService.name);

  constructor(
    @Inject(PET_HISTORY_REPOSITORY) private readonly repository: IPetHistoryRepository,
    @Inject(PETS_REPOSITORY) private readonly petsRepository: IPetsRepository,
  ) {}

  // ═══════════════════ Enfermedades ═══════════════════

  async getDiseases(petId: number): Promise<PetDiseaseItem[]> {
    this.logger.log(`[getDiseases] petId: ${petId}`);
    await this.ensurePet(petId);
    return this.repository.getDiseases(petId);
  }

  async createDisease(petId: number, dto: CreatePetDiseaseDto): Promise<PetDiseaseItem> {
    this.logger.log(`[createDisease] petId: ${petId}`);
    const deceasedAt = await this.ensurePet(petId);
    const data: CreatePetDiseaseDto = {
      name: this.required(dto.name, 'El nombre de la enfermedad es obligatorio'),
      diagnosedAt: dto.diagnosedAt,
      status: dto.status,
      notes: cleanText(dto.notes),
    };
    validateClinicalDate(data.diagnosedAt, 'La fecha de diagnóstico', deceasedAt);
    const id = await this.repository.createDisease(petId, data);
    return (await this.repository.getDiseaseById(petId, id)) as PetDiseaseItem;
  }

  async updateDisease(petId: number, id: number, dto: UpdatePetDiseaseDto): Promise<PetDiseaseItem> {
    this.logger.log(`[updateDisease] petId: ${petId}, id: ${id}`);
    const deceasedAt = await this.ensurePet(petId);
    const data: UpdatePetDiseaseDto = {};
    if (dto.name !== undefined) data.name = this.required(dto.name, 'El nombre de la enfermedad es obligatorio');
    if (dto.diagnosedAt !== undefined) {
      if (!dto.diagnosedAt) throw new BadRequestException('La fecha de diagnóstico es obligatoria');
      validateClinicalDate(dto.diagnosedAt, 'La fecha de diagnóstico', deceasedAt);
      data.diagnosedAt = dto.diagnosedAt;
    }
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.notes !== undefined) data.notes = cleanText(dto.notes);

    if (!(await this.repository.updateDisease(petId, id, data))) {
      throw new NotFoundException('La enfermedad no existe');
    }
    return (await this.repository.getDiseaseById(petId, id)) as PetDiseaseItem;
  }

  async deleteDisease(petId: number, id: number): Promise<PetResponse> {
    this.logger.log(`[deleteDisease] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    if (!(await this.repository.deleteDisease(petId, id))) throw new NotFoundException('La enfermedad no existe');
    return { message: 'Enfermedad eliminada exitosamente' };
  }

  // ═══════════════════ Alergias ═══════════════════

  async getAllergies(petId: number): Promise<PetAllergyItem[]> {
    this.logger.log(`[getAllergies] petId: ${petId}`);
    await this.ensurePet(petId);
    return this.repository.getAllergies(petId);
  }

  async createAllergy(petId: number, dto: CreatePetAllergyDto): Promise<PetAllergyItem> {
    this.logger.log(`[createAllergy] petId: ${petId}`);
    await this.ensurePet(petId);
    const data: CreatePetAllergyDto = {
      allergen: this.required(dto.allergen, 'El alérgeno es obligatorio'),
      reaction: cleanText(dto.reaction),
      severity: dto.severity,
      notes: cleanText(dto.notes),
    };
    const id = await this.repository.createAllergy(petId, data);
    return (await this.repository.getAllergyById(petId, id)) as PetAllergyItem;
  }

  async updateAllergy(petId: number, id: number, dto: UpdatePetAllergyDto): Promise<PetAllergyItem> {
    this.logger.log(`[updateAllergy] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    const data: UpdatePetAllergyDto = {};
    if (dto.allergen !== undefined) data.allergen = this.required(dto.allergen, 'El alérgeno es obligatorio');
    if (dto.reaction !== undefined) data.reaction = cleanText(dto.reaction);
    if (dto.severity !== undefined) data.severity = dto.severity;
    if (dto.notes !== undefined) data.notes = cleanText(dto.notes);

    if (!(await this.repository.updateAllergy(petId, id, data))) throw new NotFoundException('La alergia no existe');
    return (await this.repository.getAllergyById(petId, id)) as PetAllergyItem;
  }

  async deleteAllergy(petId: number, id: number): Promise<PetResponse> {
    this.logger.log(`[deleteAllergy] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    if (!(await this.repository.deleteAllergy(petId, id))) throw new NotFoundException('La alergia no existe');
    return { message: 'Alergia eliminada exitosamente' };
  }

  // ═══════════════════ Cirugías ═══════════════════

  async getSurgeries(petId: number): Promise<PetSurgeryItem[]> {
    this.logger.log(`[getSurgeries] petId: ${petId}`);
    await this.ensurePet(petId);
    return this.repository.getSurgeries(petId);
  }

  async createSurgery(petId: number, dto: CreatePetSurgeryDto): Promise<PetSurgeryItem> {
    this.logger.log(`[createSurgery] petId: ${petId}`);
    const deceasedAt = await this.ensurePet(petId);
    const data: CreatePetSurgeryDto = {
      name: this.required(dto.name, 'El nombre del procedimiento es obligatorio'),
      performedAt: dto.performedAt,
      surgeon: cleanText(dto.surgeon),
      anesthesia: cleanText(dto.anesthesia),
      notes: cleanText(dto.notes),
    };
    validateClinicalDate(data.performedAt, 'La fecha de la cirugía', deceasedAt);
    const id = await this.repository.createSurgery(petId, data);
    return (await this.repository.getSurgeryById(petId, id)) as PetSurgeryItem;
  }

  async updateSurgery(petId: number, id: number, dto: UpdatePetSurgeryDto): Promise<PetSurgeryItem> {
    this.logger.log(`[updateSurgery] petId: ${petId}, id: ${id}`);
    const deceasedAt = await this.ensurePet(petId);
    const data: UpdatePetSurgeryDto = {};
    if (dto.name !== undefined) data.name = this.required(dto.name, 'El nombre del procedimiento es obligatorio');
    if (dto.performedAt !== undefined) {
      if (!dto.performedAt) throw new BadRequestException('La fecha de la cirugía es obligatoria');
      validateClinicalDate(dto.performedAt, 'La fecha de la cirugía', deceasedAt);
      data.performedAt = dto.performedAt;
    }
    if (dto.surgeon !== undefined) data.surgeon = cleanText(dto.surgeon);
    if (dto.anesthesia !== undefined) data.anesthesia = cleanText(dto.anesthesia);
    if (dto.notes !== undefined) data.notes = cleanText(dto.notes);

    if (!(await this.repository.updateSurgery(petId, id, data))) throw new NotFoundException('La cirugía no existe');
    return (await this.repository.getSurgeryById(petId, id)) as PetSurgeryItem;
  }

  async deleteSurgery(petId: number, id: number): Promise<PetResponse> {
    this.logger.log(`[deleteSurgery] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    if (!(await this.repository.deleteSurgery(petId, id))) throw new NotFoundException('La cirugía no existe');
    return { message: 'Cirugía eliminada exitosamente' };
  }

  // ═══════════════════ Comunes ═══════════════════

  private required(value: string | null | undefined, message: string): string {
    const v = (value ?? '').trim();
    if (!v) throw new BadRequestException(message);
    return v;
  }

  /** Verifica que la mascota exista en el tenant; devuelve su fecha de fallecimiento */
  private async ensurePet(petId: number): Promise<string | null> {
    const pet = await this.petsRepository.getPetById(petId);
    if (!pet) throw new NotFoundException('La mascota no existe');
    return pet.deceasedAt;
  }
}
