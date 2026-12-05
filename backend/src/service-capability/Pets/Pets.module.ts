import { Module } from '@nestjs/common';
import { PetsController } from './controllers/Pets.controller';
import { PetVaccinesController } from './controllers/pet-vaccines.controller';
import { PetDewormingsController } from './controllers/pet-dewormings.controller';
import { PetsService } from './service/Pets.service';
import { PetVaccinesService } from './service/pet-vaccines.service';
import { PetDewormingsService } from './service/pet-dewormings.service';
import { PetsRepositoryImpl } from './implements/Pets.repository.impl';
import { PetVaccinesRepositoryImpl } from './implements/pet-vaccines.repository.impl';
import { PetDewormingsRepositoryImpl } from './implements/pet-dewormings.repository.impl';
import { PETS_REPOSITORY } from './types/interfaces/clients.repository';
import { PET_DEWORMINGS_REPOSITORY, PET_VACCINES_REPOSITORY } from './types/interfaces/pet-health.repository';

@Module({
  controllers: [PetsController, PetVaccinesController, PetDewormingsController],
  providers: [
    PetsService,
    PetVaccinesService,
    PetDewormingsService,
    { provide: PETS_REPOSITORY, useClass: PetsRepositoryImpl },
    { provide: PET_VACCINES_REPOSITORY, useClass: PetVaccinesRepositoryImpl },
    { provide: PET_DEWORMINGS_REPOSITORY, useClass: PetDewormingsRepositoryImpl },
  ],
})
export class PetsModule {}
