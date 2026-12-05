import { CreatePetVaccineDto, PetVaccineItem, UpdatePetVaccineDto } from '../dto/pet-vaccine.dto';
import { CreatePetDewormingDto, PetDewormingItem, UpdatePetDewormingDto } from '../dto/pet-deworming.dto';

export const PET_VACCINES_REPOSITORY = 'PET_VACCINES_REPOSITORY';
export const PET_DEWORMINGS_REPOSITORY = 'PET_DEWORMINGS_REPOSITORY';

export interface IPetVaccinesRepository {
  getVaccines(petId: number): Promise<PetVaccineItem[]>;
  getVaccineById(petId: number, id: number): Promise<PetVaccineItem | null>;
  createVaccine(petId: number, data: CreatePetVaccineDto): Promise<PetVaccineItem>;
  /** Devuelve false si el registro no existe para esa mascota */
  updateVaccine(petId: number, id: number, data: UpdatePetVaccineDto): Promise<boolean>;
  deleteVaccine(petId: number, id: number): Promise<boolean>;
}

export interface IPetDewormingsRepository {
  getDewormings(petId: number): Promise<PetDewormingItem[]>;
  getDewormingById(petId: number, id: number): Promise<PetDewormingItem | null>;
  createDeworming(petId: number, data: CreatePetDewormingDto): Promise<PetDewormingItem>;
  updateDeworming(petId: number, id: number, data: UpdatePetDewormingDto): Promise<boolean>;
  deleteDeworming(petId: number, id: number): Promise<boolean>;
}
