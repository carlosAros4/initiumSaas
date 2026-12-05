import { Module } from '@nestjs/common';
import { SpeciesController } from './controllers/species.controller';
import { SpeciesService } from './service/species.service';
import { SpeciesRepositoryImpl } from './implements/species.repository.impl';
import { SPECIES_REPOSITORY } from './types/interfaces/species.repository';

/** Catálogo de especies y razas (mantenedor por empresa veterinaria) */
@Module({
  controllers: [SpeciesController],
  providers: [
    SpeciesService,
    { provide: SPECIES_REPOSITORY, useClass: SpeciesRepositoryImpl },
  ],
})
export class SpeciesModule {}
