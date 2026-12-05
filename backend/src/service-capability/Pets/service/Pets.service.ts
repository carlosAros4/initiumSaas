import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { IPetsRepository, PETS_REPOSITORY } from '../types/interfaces/clients.repository';
import {
  PetItem,
  PetDetail,
  PetResponse,
  CreatePetDto,
  UpdatePetDto,
  PetSearchItem,
  PetSearchQuery,
} from '../types/dto/Pets.dto';
import { isFutureDate, isPgForeignKeyError } from './pet-health.utils';

// Campos de texto libre que se normalizan con trim ('' → null)
const TEXT_FIELDS = [
  'breed', 'color', 'microchip', 'nationalRegistry', 'diet',
  'distinctiveMarks', 'alertNote', 'deceasedReason',
] as const;

@Injectable()
export class PetsService {
  private readonly logger = new Logger(PetsService.name);

  constructor(
    @Inject(PETS_REPOSITORY) private readonly repository: IPetsRepository,
  ) {}

  async getPets(clientId?: number): Promise<PetItem[]> {
    this.logger.log(`[getPets] clientId: ${clientId}`);
    return this.repository.getPets(clientId);
  }

  async getPetById(petId: number): Promise<PetDetail> {
    this.logger.log(`[getPetById] id: ${petId}`);
    const pet = await this.repository.getPetById(petId);
    if (!pet) throw new NotFoundException('La mascota no existe');
    return pet;
  }

  async getPetsSearch(query: PetSearchQuery): Promise<PetSearchItem[]> {
    this.logger.log(`[getPetsSearch] search: ${query.search}`);
    return this.repository.getPetsSearch(query);
  }

  async createPet(dto: CreatePetDto): Promise<PetResponse> {
    this.logger.log(`[createPet] clientId: ${dto.clientId}, name: ${dto.name}`);
    const data = this.normalize(dto);
    data.name = dto.name.trim();
    data.species = dto.species.trim();
    await this.validate(data);
    try {
      return await this.repository.createPet(data);
    } catch (err) {
      if (isPgForeignKeyError(err)) throw new BadRequestException('El cliente no existe');
      throw err;
    }
  }

  async updatePet(petId: number, dto: UpdatePetDto): Promise<PetResponse> {
    this.logger.log(`[updatePet] id: ${petId}`);
    await this.getPetById(petId);

    const data = this.normalize(dto);
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.species !== undefined) data.species = dto.species.trim();
    await this.validate(data, petId);

    return this.repository.updatePet(petId, data);
  }

  async deletePet(petId: number): Promise<PetResponse> {
    this.logger.log(`[deletePet] id: ${petId}`);
    await this.getPetById(petId);
    try {
      return await this.repository.deletePet(petId);
    } catch (err) {
      if (isPgForeignKeyError(err)) {
        throw new ConflictException(
          'No se puede eliminar la mascota porque tiene historial clínico registrado',
        );
      }
      throw err;
    }
  }

  /** trim de textos ('' → null) y neutered null → se ignora (columna NOT NULL) */
  private normalize<T extends UpdatePetDto>(dto: T): T {
    const data = { ...dto };
    for (const field of TEXT_FIELDS) {
      const value = data[field];
      if (typeof value === 'string') {
        const trimmed = value.trim();
        (data[field] as string | null) = trimmed === '' ? null : trimmed;
      }
    }
    if (data.neutered === null) delete data.neutered;
    if (data.birthDate === '') data.birthDate = null;
    if (data.deceasedAt === '') data.deceasedAt = null;
    return data;
  }

  private async validate(data: UpdatePetDto, petId?: number): Promise<void> {
    if (data.birthDate && isFutureDate(data.birthDate)) {
      throw new BadRequestException('La fecha de nacimiento no puede ser futura');
    }
    if (data.deceasedAt && isFutureDate(data.deceasedAt)) {
      throw new BadRequestException('La fecha de fallecimiento no puede ser futura');
    }
    if (data.birthDate && data.deceasedAt && data.deceasedAt < data.birthDate) {
      throw new BadRequestException('La fecha de fallecimiento no puede ser anterior al nacimiento');
    }
    if (data.microchip && (await this.repository.existsMicrochip(data.microchip, petId))) {
      throw new ConflictException('Ya existe otra mascota con ese microchip');
    }
  }
}
