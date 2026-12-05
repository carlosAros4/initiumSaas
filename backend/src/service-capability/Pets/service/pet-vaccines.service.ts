import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { IPetsRepository, PETS_REPOSITORY } from '../types/interfaces/clients.repository';
import { IPetVaccinesRepository, PET_VACCINES_REPOSITORY } from '../types/interfaces/pet-health.repository';
import { CreatePetVaccineDto, PetVaccineItem, UpdatePetVaccineDto } from '../types/dto/pet-vaccine.dto';
import { PetResponse } from '../types/dto/Pets.dto';
import { cleanText, validateHealthDates } from './pet-health.utils';

@Injectable()
export class PetVaccinesService {
  private readonly logger = new Logger(PetVaccinesService.name);

  constructor(
    @Inject(PET_VACCINES_REPOSITORY) private readonly repository: IPetVaccinesRepository,
    @Inject(PETS_REPOSITORY) private readonly petsRepository: IPetsRepository,
  ) {}

  async getVaccines(petId: number): Promise<PetVaccineItem[]> {
    this.logger.log(`[getVaccines] petId: ${petId}`);
    await this.ensurePet(petId);
    return this.repository.getVaccines(petId);
  }

  async createVaccine(petId: number, dto: CreatePetVaccineDto): Promise<PetVaccineItem> {
    this.logger.log(`[createVaccine] petId: ${petId}, name: ${dto.name}`);
    const deceasedAt = await this.ensurePet(petId);

    const data: CreatePetVaccineDto = {
      name: dto.name.trim(),
      appliedAt: dto.appliedAt,
      nextDueAt: dto.nextDueAt || null,
      lot: cleanText(dto.lot),
      laboratory: cleanText(dto.laboratory),
      notes: cleanText(dto.notes),
    };
    if (!data.name) throw new BadRequestException('El nombre de la vacuna es obligatorio');
    validateHealthDates(data.appliedAt, data.nextDueAt ?? null, deceasedAt);

    return this.repository.createVaccine(petId, data);
  }

  async updateVaccine(petId: number, id: number, dto: UpdatePetVaccineDto): Promise<PetVaccineItem> {
    this.logger.log(`[updateVaccine] petId: ${petId}, id: ${id}`);
    const deceasedAt = await this.ensurePet(petId);
    const current = await this.repository.getVaccineById(petId, id);
    if (!current) throw new NotFoundException('La vacuna no existe');

    const data: UpdatePetVaccineDto = {};
    if (dto.name !== undefined) {
      data.name = (dto.name ?? '').trim();
      if (!data.name) throw new BadRequestException('El nombre de la vacuna es obligatorio');
    }
    if (dto.appliedAt !== undefined) {
      if (!dto.appliedAt) throw new BadRequestException('La fecha de aplicación es obligatoria');
      data.appliedAt = dto.appliedAt;
    }
    if (dto.nextDueAt !== undefined) data.nextDueAt = dto.nextDueAt || null;
    if (dto.lot !== undefined) data.lot = cleanText(dto.lot);
    if (dto.laboratory !== undefined) data.laboratory = cleanText(dto.laboratory);
    if (dto.notes !== undefined) data.notes = cleanText(dto.notes);

    // Se valida contra el estado final (lo enviado + lo que ya estaba guardado)
    validateHealthDates(
      data.appliedAt ?? current.appliedAt,
      data.nextDueAt !== undefined ? data.nextDueAt : current.nextDueAt,
      deceasedAt,
    );

    await this.repository.updateVaccine(petId, id, data);
    return (await this.repository.getVaccineById(petId, id)) as PetVaccineItem;
  }

  async deleteVaccine(petId: number, id: number): Promise<PetResponse> {
    this.logger.log(`[deleteVaccine] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    const deleted = await this.repository.deleteVaccine(petId, id);
    if (!deleted) throw new NotFoundException('La vacuna no existe');
    return { message: 'Vacuna eliminada exitosamente' };
  }

  /** Verifica que la mascota exista en el tenant; devuelve su fecha de fallecimiento */
  private async ensurePet(petId: number): Promise<string | null> {
    const pet = await this.petsRepository.getPetById(petId);
    if (!pet) throw new NotFoundException('La mascota no existe');
    return pet.deceasedAt;
  }
}
