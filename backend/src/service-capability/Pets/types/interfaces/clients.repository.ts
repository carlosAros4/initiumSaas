import { PetItem, PetDetail, PetResponse, CreatePetDto, UpdatePetDto, PetSearchItem, PetSearchQuery } from '../dto/Pets.dto';

export const PETS_REPOSITORY = 'PETS_REPOSITORY';

export interface IPetsRepository {
  getPets(clientId?: number): Promise<PetItem[]>;
  getPetById(petId: number): Promise<PetDetail | null>;
  getPetsSearch(query: PetSearchQuery): Promise<PetSearchItem[]>;
  existsMicrochip(microchip: string, excludePetId?: number): Promise<boolean>;
  createPet(data: CreatePetDto): Promise<PetResponse>;
  updatePet(petId: number, data: UpdatePetDto): Promise<PetResponse>;
  deletePet(petId: number): Promise<PetResponse>;
}
