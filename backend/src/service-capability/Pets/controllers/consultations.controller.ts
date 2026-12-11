import { Body, Controller, Get, HttpCode, HttpStatus, Logger, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PetConsultationsService } from '../service/pet-consultations.service';
import { StartConsultationDto } from '../types/dto/pet-consultation.dto';
import { ConsultationDetail, ConsultationListItem } from '../types/dto/clinical.dto';

/**
 * Vista global de consultas (página "Consultas médicas"). La edición, los exámenes y la
 * finalización usan las rutas por mascota: pets/:petId/consultations/:id.
 */
@ApiTags('consultations')
@Controller({ path: 'consultations' })
export class ConsultationsController {
  private readonly logger = new Logger(ConsultationsController.name);

  constructor(private readonly consultationsService: PetConsultationsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Consultas de la empresa: en curso + últimos 90 días (máx. 500)' })
  @ApiResponse({ status: 200, description: 'Listado de consultas' })
  async listConsultations(): Promise<ConsultationListItem[]> {
    this.logger.log('[listConsultations]');
    return this.consultationsService.listConsultations();
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Detalle de una consulta con los datos del paciente' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Consulta' })
  @ApiResponse({ status: 404, description: 'La consulta no existe' })
  async getConsultation(@Param('id', ParseIntPipe) id: number): Promise<ConsultationDetail> {
    this.logger.log(`[getConsultation] id: ${id}`);
    return this.consultationsService.getConsultationDetail(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Abre una consulta EN CURSO para una mascota (sucursal y veterinario de la sesión)' })
  @ApiResponse({ status: 201, description: 'Consulta abierta' })
  @ApiResponse({ status: 400, description: 'Mascota fallecida o datos inválidos' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async startConsultation(@Body() dto: StartConsultationDto): Promise<ConsultationDetail> {
    this.logger.log(`[startConsultation] petId: ${dto.petId}`);
    return this.consultationsService.startConsultation(dto);
  }
}
