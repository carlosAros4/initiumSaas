import { Module } from '@nestjs/common';

import { UsersController } from './controllers/users.controller';
import { ProfilesController } from './controllers/profiles.controller';
import { BranchesController } from './controllers/branches.controller';
import { GlobalAccessController } from './controllers/global-access.controller';
import { PrescriptionController } from './controllers/prescription.controller';

import { UsersService } from './service/users.service';
import { ProfilesService } from './service/profiles.service';
import { BranchesService } from './service/branches.service';
import { GlobalAccessService } from './service/global-access.service';
import { PrescriptionService } from './service/prescription.service';
import { DocumentGenerator } from '../../core/utils/document/DocumentGenerator';

import { UsersRepositoryImpl } from './implements/users.repository.impl';
import { ProfilesRepositoryImpl } from './implements/profiles.repository.impl';
import { BranchesRepositoryImpl } from './implements/branches.repository.impl';
import { GlobalAccessRepositoryImpl } from './implements/global-access.repository.impl';
import { PrescriptionRepositoryImpl } from './implements/prescription.repository.impl';

import { USERS_REPOSITORY } from './types/interfaces/users.repository';
import { PROFILES_REPOSITORY } from './types/interfaces/profiles.repository';
import { BRANCHES_REPOSITORY } from './types/interfaces/branches.repository';
import { GLOBAL_ACCESS_REPOSITORY } from './types/interfaces/global-access.repository';
import { PRESCRIPTION_REPOSITORY } from './types/interfaces/prescription.repository';
import { DoctorSignatureController } from './controllers/doctor-signature.controller';
import { DoctorSignatureService } from './service/doctor-signature.service';
import { DOCTORSIGNATURE_REPOSITORY } from './types/interfaces/doctorSignature.repository';
import { DoctorSignatureRepositoryImpl } from './implements/doctor-signature.repository.impl';

import { SiteDesignController } from './controllers/site-design.controller';
import { SiteDesignService } from './service/site-design.service';
import { SITE_DESIGN_REPOSITORY } from './types/interfaces/site-design.repository';
import { SiteDesignRepositoryImpl } from './implements/site-design.repository.impl';

import { WhatsAppConfigController } from './controllers/whatsapp-config.controller';
import { WhatsAppConfigService } from './service/whatsapp-config.service';
import { WHATSAPP_CONFIG_REPOSITORY } from './types/interfaces/whatsapp-config.repository';
import { WhatsAppConfigRepositoryImpl } from './implements/whatsapp-config.repository.impl';

@Module({
  controllers: [
    UsersController,
    ProfilesController,
    BranchesController,
    GlobalAccessController,
    PrescriptionController,
    DoctorSignatureController,
    SiteDesignController,
    WhatsAppConfigController,
  ],
  providers: [
    UsersService,
    ProfilesService,
    BranchesService,
    GlobalAccessService,
    PrescriptionService,
    DocumentGenerator,
    DoctorSignatureService,
    SiteDesignService,
    WhatsAppConfigService,
    { provide: USERS_REPOSITORY, useClass: UsersRepositoryImpl },
    { provide: PROFILES_REPOSITORY, useClass: ProfilesRepositoryImpl },
    { provide: BRANCHES_REPOSITORY, useClass: BranchesRepositoryImpl },
    { provide: GLOBAL_ACCESS_REPOSITORY, useClass: GlobalAccessRepositoryImpl },
    { provide: PRESCRIPTION_REPOSITORY, useClass: PrescriptionRepositoryImpl },
    { provide: DOCTORSIGNATURE_REPOSITORY, useClass: DoctorSignatureRepositoryImpl },
    { provide: SITE_DESIGN_REPOSITORY, useClass: SiteDesignRepositoryImpl },
    { provide: WHATSAPP_CONFIG_REPOSITORY, useClass: WhatsAppConfigRepositoryImpl },
  ],
})
export class SettingsModule {}
