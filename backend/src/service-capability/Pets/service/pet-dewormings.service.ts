import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { IPetsRepository, PETS_REPOSITORY } from '../types/interfaces/clients.repository';
import { IPetDewormingsRepository, PET_DEWORMINGS_REPOSITORY } from '../types/interfaces/pet-health.repository';
import {
  CreatePetDewormingDto,
  PetDewormingItem,
  UpdatePetDewormingDto,
} from '../types/dto/pet-deworming.dto';
import { PetResponse } from '../types/dto/Pets.dto';
import { cleanText, validateHealthDates } from './pet-health.utils';

@Injectable()
export class PetDewormingsService {
  private readonly logger = new Logger(PetDewormingsService.name);

  constructor(
    @Inject(PET_DEWORMINGS_REPOSITORY) private readonly repository: IPetDewormingsRepository,
    @Inject(PETS_REPOSITORY) private readonly petsRepository: IPetsRepository,
  ) {}

  async getDewormings(petId: number): Promise<PetDewormingItem[]> {
    this.logger.log(`[getDewormings] petId: ${petId}`);
    await this.ensurePet(petId);
    return this.repository.getDewormings(petId);
  }

  async createDeworming(petId: number, dto: CreatePetDewormingDto): Promise<PetDewormingItem> {
    this.logger.log(`[createDeworming] petId: ${petId}, product: ${dto.product}`);
    const deceasedAt = await this.ensurePet(petId);

    const data: CreatePetDewormingDto = {
      product: dto.product.trim(),
      type: dto.type,
      dose: cleanText(dto.dose),
      weightKg: dto.weightKg ?? null,
      appliedAt: dto.appliedAt,
      nextDueAt: dto.nextDueAt || null,
      notes: cleanText(dto.notes),
    };
    if (!data.product) throw new BadRequestException('El producto es obligatorio');
    validateHealthDates(data.appliedAt, data.nextDueAt ?? null, deceasedAt);

    return this.repository.createDeworming(petId, data);
  }

  async updateDeworming(petId: number, id: number, dto: UpdatePetDewormingDto): Promise<PetDewormingItem> {
    this.logger.log(`[updateDeworming] petId: ${petId}, id: ${id}`);
    const deceasedAt = await this.ensurePet(petId);
    const current = await this.repository.getDewormingById(petId, id);
    if (!current) throw new NotFoundException('La desparasitación no existe');

    const data: UpdatePetDewormingDto = {};
    if (dto.product !== undefined) {
      data.product = (dto.product ?? '').trim();
      if (!data.product) throw new BadRequestException('El producto es obligatorio');
    }
    if (dto.type !== undefined) {
      if (!dto.type) throw new BadRequestException('El tipo es obligatorio');
      data.type = dto.type;
    }
    if (dto.appliedAt !== undefined) {
      if (!dto.appliedAt) throw new BadRequestException('La fecha de aplicación es obligatoria');
      data.appliedAt = dto.appliedAt;
    }
    if (dto.dose !== undefined) data.dose = cleanText(dto.dose);
    if (dto.weightKg !== undefined) data.weightKg = dto.weightKg;
    if (dto.nextDueAt !== undefined) data.nextDueAt = dto.nextDueAt || null;
    if (dto.notes !== undefined) data.notes = cleanText(dto.notes);

    // Se valida contra el estado final (lo enviado + lo que ya estaba guardado)
    validateHealthDates(
      data.appliedAt ?? current.appliedAt,
      data.nextDueAt !== undefined ? data.nextDueAt : current.nextDueAt,
      deceasedAt,
    );

    await this.repository.updateDeworming(petId, id, data);
    return (await this.repository.getDewormingById(petId, id)) as PetDewormingItem;
  }

  async deleteDeworming(petId: number, id: number): Promise<PetResponse> {
    this.logger.log(`[deleteDeworming] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    const deleted = await this.repository.deleteDeworming(petId, id);
    if (!deleted) throw new NotFoundException('La desparasitación no existe');
    return { message: 'Desparasitación eliminada exitosamente' };
  }

  /** Verifica que la mascota exista en el tenant; devuelve su fecha de fallecimiento */
  private async ensurePet(petId: number): Promise<string | null> {
    const pet = await this.petsRepository.getPetById(petId);
    if (!pet) throw new NotFoundException('La mascota no existe');
    return pet.deceasedAt;
  }
}
