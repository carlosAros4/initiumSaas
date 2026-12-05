import { Module } from '@nestjs/common';
import { ClientsController } from './controllers/clients.controller';
import { ClientsService } from './service/clients.service';
import { ClientsRepositoryImpl } from './implements/clients.repository.impl';
import { CLIENTS_REPOSITORY } from './types/interfaces/clients.repository';

@Module({
  controllers: [ClientsController],
  providers: [
    ClientsService,
    { provide: CLIENTS_REPOSITORY, useClass: ClientsRepositoryImpl },
  ],
})
export class ClientsModule {}
