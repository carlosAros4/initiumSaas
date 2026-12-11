import { Body, Controller, Get, HttpCode, HttpStatus, Logger, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PetConsultationsService } from '../service/pet-consultations.service';
import {
  CreatePetConsultationDto,
  PetConsultationItem,
  UpdatePetConsultationDto,
} from '../types/dto/pet-consultation.dto';

@ApiTags('pets')
@Controller({ path: 'pets/:petId/consultations' })
export class PetConsultationsController {
  private readonly logger = new Logger(PetConsultationsController.name);

  constructor(private readonly consultationsService: PetConsultationsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista las consultas médicas de una mascota (con exámenes y recetas)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 200, description: 'Consultas de la mascota' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async getConsultations(@Param('petId', ParseIntPipe) petId: number): Promise<PetConsultationItem[]> {
    this.logger.log(`[getConsultations] petId: ${petId}`);
    return this.consultationsService.getConsultations(petId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Detalle de una consulta médica' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Consulta' })
  @ApiResponse({ status: 404, description: 'La consulta no existe' })
  async getConsultation(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PetConsultationItem> {
    this.logger.log(`[getConsultation] petId: ${petId}, id: ${id}`);
    return this.consultationsService.getConsultation(petId, id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registra una consulta (sucursal y veterinario salen de la sesión)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 201, description: 'Consulta registrada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  async createConsultation(
    @Param('petId', ParseIntPipe) petId: number,
    @Body() dto: CreatePetConsultationDto,
  ): Promise<PetConsultationItem> {
    this.logger.log(`[createConsultation] petId: ${petId}, reason: ${dto.reason}`);
    return this.consultationsService.createConsultation(petId, dto);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualiza una consulta (si se envía `exams`, reemplaza la lista)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Consulta actualizada' })
  @ApiResponse({ status: 404, description: 'La consulta no existe' })
  async updateConsultation(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePetConsultationDto,
  ): Promise<PetConsultationItem> {
    this.logger.log(`[updateConsultation] petId: ${petId}, id: ${id}`);
    return this.consultationsService.updateConsultation(petId, id, dto);
  }

  @Put(':id/finalize')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Finaliza una consulta en curso (exige motivo; el peso pasa a la ficha)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Consulta finalizada' })
  @ApiResponse({ status: 400, description: 'Falta el motivo de consulta' })
  @ApiResponse({ status: 409, description: 'La consulta ya estaba finalizada' })
  async finishConsultation(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PetConsultationItem> {
    this.logger.log(`[finishConsultation] petId: ${petId}, id: ${id}`);
    return this.consultationsService.finishConsultation(petId, id);
  }
}
