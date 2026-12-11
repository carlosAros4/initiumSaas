import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PetHistoryService } from '../service/pet-history.service';
import {
  CreatePetAllergyDto,
  CreatePetDiseaseDto,
  CreatePetSurgeryDto,
  PetAllergyItem,
  PetDiseaseItem,
  PetSurgeryItem,
  UpdatePetAllergyDto,
  UpdatePetDiseaseDto,
  UpdatePetSurgeryDto,
} from '../types/dto/pet-history.dto';
import { PetResponse } from '../types/dto/Pets.dto';

/** Antecedentes: enfermedades, alergias y cirugías de la mascota */
@ApiTags('pets')
@Controller({ path: 'pets/:petId' })
export class PetHistoryController {
  private readonly logger = new Logger(PetHistoryController.name);

  constructor(private readonly historyService: PetHistoryService) {}

  // ═══════════════════ Enfermedades ═══════════════════

  @Get('diseases')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista las enfermedades de una mascota' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 200, description: 'Enfermedades de la mascota' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async getDiseases(@Param('petId', ParseIntPipe) petId: number): Promise<PetDiseaseItem[]> {
    this.logger.log(`[getDiseases] petId: ${petId}`);
    return this.historyService.getDiseases(petId);
  }

  @Post('diseases')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registra una enfermedad' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 201, description: 'Enfermedad registrada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  async createDisease(
    @Param('petId', ParseIntPipe) petId: number,
    @Body() dto: CreatePetDiseaseDto,
  ): Promise<PetDiseaseItem> {
    this.logger.log(`[createDisease] petId: ${petId}, name: ${dto.name}`);
    return this.historyService.createDisease(petId, dto);
  }

  @Put('diseases/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualiza una enfermedad' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Enfermedad actualizada' })
  @ApiResponse({ status: 404, description: 'La enfermedad no existe' })
  async updateDisease(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePetDiseaseDto,
  ): Promise<PetDiseaseItem> {
    this.logger.log(`[updateDisease] petId: ${petId}, id: ${id}`);
    return this.historyService.updateDisease(petId, id, dto);
  }

  @Delete('diseases/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Elimina una enfermedad' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Enfermedad eliminada' })
  @ApiResponse({ status: 404, description: 'La enfermedad no existe' })
  async deleteDisease(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PetResponse> {
    this.logger.log(`[deleteDisease] petId: ${petId}, id: ${id}`);
    return this.historyService.deleteDisease(petId, id);
  }

  // ═══════════════════ Alergias ═══════════════════

  @Get('allergies')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista las alergias de una mascota' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 200, description: 'Alergias de la mascota' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async getAllergies(@Param('petId', ParseIntPipe) petId: number): Promise<PetAllergyItem[]> {
    this.logger.log(`[getAllergies] petId: ${petId}`);
    return this.historyService.getAllergies(petId);
  }

  @Post('allergies')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registra una alergia' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 201, description: 'Alergia registrada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  async createAllergy(
    @Param('petId', ParseIntPipe) petId: number,
    @Body() dto: CreatePetAllergyDto,
  ): Promise<PetAllergyItem> {
    this.logger.log(`[createAllergy] petId: ${petId}, allergen: ${dto.allergen}`);
    return this.historyService.createAllergy(petId, dto);
  }

  @Put('allergies/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualiza una alergia' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Alergia actualizada' })
  @ApiResponse({ status: 404, description: 'La alergia no existe' })
  async updateAllergy(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePetAllergyDto,
  ): Promise<PetAllergyItem> {
    this.logger.log(`[updateAllergy] petId: ${petId}, id: ${id}`);
    return this.historyService.updateAllergy(petId, id, dto);
  }

  @Delete('allergies/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Elimina una alergia' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Alergia eliminada' })
  @ApiResponse({ status: 404, description: 'La alergia no existe' })
  async deleteAllergy(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PetResponse> {
    this.logger.log(`[deleteAllergy] petId: ${petId}, id: ${id}`);
    return this.historyService.deleteAllergy(petId, id);
  }

  // ═══════════════════ Cirugías ═══════════════════

  @Get('surgeries')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista las cirugías de una mascota' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 200, description: 'Cirugías de la mascota' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async getSurgeries(@Param('petId', ParseIntPipe) petId: number): Promise<PetSurgeryItem[]> {
    this.logger.log(`[getSurgeries] petId: ${petId}`);
    return this.historyService.getSurgeries(petId);
  }

  @Post('surgeries')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registra una cirugía' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 201, description: 'Cirugía registrada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  async createSurgery(
    @Param('petId', ParseIntPipe) petId: number,
    @Body() dto: CreatePetSurgeryDto,
  ): Promise<PetSurgeryItem> {
    this.logger.log(`[createSurgery] petId: ${petId}, name: ${dto.name}`);
    return this.historyService.createSurgery(petId, dto);
  }

  @Put('surgeries/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualiza una cirugía' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Cirugía actualizada' })
  @ApiResponse({ status: 404, description: 'La cirugía no existe' })
  async updateSurgery(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePetSurgeryDto,
  ): Promise<PetSurgeryItem> {
    this.logger.log(`[updateSurgery] petId: ${petId}, id: ${id}`);
    return this.historyService.updateSurgery(petId, id, dto);
  }

  @Delete('surgeries/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Elimina una cirugía' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Cirugía eliminada' })
  @ApiResponse({ status: 404, description: 'La cirugía no existe' })
  async deleteSurgery(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PetResponse> {
    this.logger.log(`[deleteSurgery] petId: ${petId}, id: ${id}`);
    return this.historyService.deleteSurgery(petId, id);
  }
}
