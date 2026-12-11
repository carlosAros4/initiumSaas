import { Controller, Get, HttpCode, HttpStatus, Logger, Param, ParseIntPipe } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PetHospitalizationsService } from '../service/pet-hospitalizations.service';
import { HospitalizationListItem } from '../types/dto/pet-hospitalization.dto';
import { HospitalizationDetail } from '../types/dto/clinical.dto';

/**
 * Vista global de hospitalizaciones (página "Hospitalización" y panel del inicio).
 * Los registros (controles, medicamentos, notas, exámenes, alta) usan las rutas por
 * mascota: pets/:petId/hospitalizations/:id/...
 */
@ApiTags('hospitalizations')
@Controller({ path: 'hospitalizations' })
export class HospitalizationsController {
  private readonly logger = new Logger(HospitalizationsController.name);

  constructor(private readonly hospitalizationsService: PetHospitalizationsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Hospitalizaciones de la empresa: en curso + altas de los últimos 30 días' })
  @ApiResponse({ status: 200, description: 'Listado de hospitalizaciones' })
  async listHospitalizations(): Promise<HospitalizationListItem[]> {
    this.logger.log('[listHospitalizations]');
    return this.hospitalizationsService.listHospitalizations();
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Detalle de una hospitalización con los datos del paciente' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Hospitalización' })
  @ApiResponse({ status: 404, description: 'La hospitalización no existe' })
  async getHospitalization(@Param('id', ParseIntPipe) id: number): Promise<HospitalizationDetail> {
    this.logger.log(`[getHospitalization] id: ${id}`);
    return this.hospitalizationsService.getHospitalizationDetail(id);
  }
}
