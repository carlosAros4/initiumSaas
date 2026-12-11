import { Module } from '@nestjs/common';
import { DocumentGenerator } from '../../core/utils/document/DocumentGenerator';
import { PetsController } from './controllers/Pets.controller';
import { PetVaccinesController } from './controllers/pet-vaccines.controller';
import { PetDewormingsController } from './controllers/pet-dewormings.controller';
import { PetHistoryController } from './controllers/pet-history.controller';
import { PetConsultationsController } from './controllers/pet-consultations.controller';
import { PetHospitalizationsController } from './controllers/pet-hospitalizations.controller';
import { PetPrescriptionsController } from './controllers/pet-prescriptions.controller';
import { PetDocumentsController } from './controllers/pet-documents.controller';
import { ConsultationsController } from './controllers/consultations.controller';
import { HospitalizationsController } from './controllers/hospitalizations.controller';
import { PetsService } from './service/Pets.service';
import { PetVaccinesService } from './service/pet-vaccines.service';
import { PetDewormingsService } from './service/pet-dewormings.service';
import { PetHistoryService } from './service/pet-history.service';
import { PetConsultationsService } from './service/pet-consultations.service';
import { PetHospitalizationsService } from './service/pet-hospitalizations.service';
import { PetPrescriptionsService } from './service/pet-prescriptions.service';
import { PetDocumentsService } from './service/pet-documents.service';
import { PetsRepositoryImpl } from './implements/Pets.repository.impl';
import { PetVaccinesRepositoryImpl } from './implements/pet-vaccines.repository.impl';
import { PetDewormingsRepositoryImpl } from './implements/pet-dewormings.repository.impl';
import { PetHistoryRepositoryImpl } from './implements/pet-history.repository.impl';
import { PetConsultationsRepositoryImpl } from './implements/pet-consultations.repository.impl';
import { PetHospitalizationsRepositoryImpl } from './implements/pet-hospitalizations.repository.impl';
import { PetPrescriptionsRepositoryImpl } from './implements/pet-prescriptions.repository.impl';
import { PetDocumentsRepositoryImpl } from './implements/pet-documents.repository.impl';
import { PETS_REPOSITORY } from './types/interfaces/clients.repository';
import { PET_DEWORMINGS_REPOSITORY, PET_VACCINES_REPOSITORY } from './types/interfaces/pet-health.repository';
import {
  PET_CONSULTATIONS_REPOSITORY,
  PET_DOCUMENTS_REPOSITORY,
  PET_HISTORY_REPOSITORY,
  PET_HOSPITALIZATIONS_REPOSITORY,
  PET_PRESCRIPTIONS_REPOSITORY,
} from './types/interfaces/pet-clinical.repository';

@Module({
  controllers: [
    PetsController,
    PetVaccinesController,
    PetDewormingsController,
    PetHistoryController,
    PetConsultationsController,
    PetHospitalizationsController,
    PetPrescriptionsController,
    PetDocumentsController,
    ConsultationsController,
    HospitalizationsController,
  ],
  providers: [
    PetsService,
    PetVaccinesService,
    PetDewormingsService,
    PetHistoryService,
    PetConsultationsService,
    PetHospitalizationsService,
    PetPrescriptionsService,
    PetDocumentsService,
    DocumentGenerator,
    { provide: PETS_REPOSITORY, useClass: PetsRepositoryImpl },
    { provide: PET_VACCINES_REPOSITORY, useClass: PetVaccinesRepositoryImpl },
    { provide: PET_DEWORMINGS_REPOSITORY, useClass: PetDewormingsRepositoryImpl },
    { provide: PET_HISTORY_REPOSITORY, useClass: PetHistoryRepositoryImpl },
    { provide: PET_CONSULTATIONS_REPOSITORY, useClass: PetConsultationsRepositoryImpl },
    { provide: PET_HOSPITALIZATIONS_REPOSITORY, useClass: PetHospitalizationsRepositoryImpl },
    { provide: PET_PRESCRIPTIONS_REPOSITORY, useClass: PetPrescriptionsRepositoryImpl },
    { provide: PET_DOCUMENTS_REPOSITORY, useClass: PetDocumentsRepositoryImpl },
  ],
})
export class PetsModule {}
