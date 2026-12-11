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
import { PetHospitalizationsService } from '../service/pet-hospitalizations.service';
import {
  CreateHospitalizationControlDto,
  CreateHospitalizationExamDto,
  CreateHospitalizationMedicationDto,
  CreateHospitalizationNoteDto,
  UpdateHospitalizationExamDto,
  CreatePetHospitalizationDto,
  DischargePetHospitalizationDto,
  PetHospitalizationItem,
  UpdatePetHospitalizationDto,
} from '../types/dto/pet-hospitalization.dto';
import { PetResponse } from '../types/dto/Pets.dto';

@ApiTags('pets')
@Controller({ path: 'pets/:petId/hospitalizations' })
export class PetHospitalizationsController {
  private readonly logger = new Logger(PetHospitalizationsController.name);

  constructor(private readonly hospitalizationsService: PetHospitalizationsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista las hospitalizaciones (con controles, medicamentos y recetas)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 200, description: 'Hospitalizaciones de la mascota' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async getHospitalizations(@Param('petId', ParseIntPipe) petId: number): Promise<PetHospitalizationItem[]> {
    this.logger.log(`[getHospitalizations] petId: ${petId}`);
    return this.hospitalizationsService.getHospitalizations(petId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Hospitaliza a la mascota (una en curso como máximo)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 201, description: 'Hospitalización registrada' })
  @ApiResponse({ status: 409, description: 'Ya existe una hospitalización en curso' })
  async createHospitalization(
    @Param('petId', ParseIntPipe) petId: number,
    @Body() dto: CreatePetHospitalizationDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[createHospitalization] petId: ${petId}, reason: ${dto.reason}`);
    return this.hospitalizationsService.createHospitalization(petId, dto);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualiza los datos de una hospitalización' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Hospitalización actualizada' })
  @ApiResponse({ status: 404, description: 'La hospitalización no existe' })
  async updateHospitalization(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePetHospitalizationDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[updateHospitalization] petId: ${petId}, id: ${id}`);
    return this.hospitalizationsService.updateHospitalization(petId, id, dto);
  }

  @Put(':id/discharge')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Da de alta la hospitalización' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Alta registrada' })
  @ApiResponse({ status: 409, description: 'Ya fue dada de alta' })
  async discharge(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: DischargePetHospitalizationDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[discharge] petId: ${petId}, id: ${id}`);
    return this.hospitalizationsService.discharge(petId, id, dto);
  }

  @Post(':id/controls')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registra un control de signos vitales' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Control registrado; devuelve la hospitalización actualizada' })
  @ApiResponse({ status: 409, description: 'La hospitalización ya fue dada de alta' })
  async addControl(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateHospitalizationControlDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[addControl] petId: ${petId}, id: ${id}`);
    return this.hospitalizationsService.addControl(petId, id, dto);
  }

  @Delete(':id/controls/:controlId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Elimina un control (solo con la hospitalización en curso)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiParam({ name: 'controlId', type: Number })
  @ApiResponse({ status: 200, description: 'Control eliminado' })
  @ApiResponse({ status: 404, description: 'El control no existe' })
  async deleteControl(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Param('controlId', ParseIntPipe) controlId: number,
  ): Promise<PetResponse> {
    this.logger.log(`[deleteControl] petId: ${petId}, id: ${id}, controlId: ${controlId}`);
    return this.hospitalizationsService.deleteControl(petId, id, controlId);
  }

  @Post(':id/medications')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registra un medicamento administrado' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Medicamento registrado; devuelve la hospitalización actualizada' })
  @ApiResponse({ status: 409, description: 'La hospitalización ya fue dada de alta' })
  async addMedication(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateHospitalizationMedicationDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[addMedication] petId: ${petId}, id: ${id}, drug: ${dto.drug}`);
    return this.hospitalizationsService.addMedication(petId, id, dto);
  }

  @Delete(':id/medications/:medicationId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Elimina un medicamento administrado (solo con la hospitalización en curso)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiParam({ name: 'medicationId', type: Number })
  @ApiResponse({ status: 200, description: 'Medicamento eliminado' })
  @ApiResponse({ status: 404, description: 'El registro no existe' })
  async deleteMedication(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Param('medicationId', ParseIntPipe) medicationId: number,
  ): Promise<PetResponse> {
    this.logger.log(`[deleteMedication] petId: ${petId}, id: ${id}, medicationId: ${medicationId}`);
    return this.hospitalizationsService.deleteMedication(petId, id, medicationId);
  }

  @Post(':id/notes')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registra una nota de evolución (autor = usuario de la sesión)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Nota registrada; devuelve la hospitalización actualizada' })
  @ApiResponse({ status: 409, description: 'La hospitalización ya fue dada de alta' })
  async addNote(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateHospitalizationNoteDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[addNote] petId: ${petId}, id: ${id}`);
    return this.hospitalizationsService.addNote(petId, id, dto);
  }

  @Post(':id/exams')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registra un examen solicitado (opcionalmente con un documento de la mascota)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Examen registrado; devuelve la hospitalización actualizada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o documento de otra mascota' })
  @ApiResponse({ status: 409, description: 'La hospitalización ya fue dada de alta' })
  async addExam(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateHospitalizationExamDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[addExam] petId: ${petId}, id: ${id}, name: ${dto.name}`);
    return this.hospitalizationsService.addExam(petId, id, dto);
  }

  @Put(':id/exams/:examId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualiza un examen (estado, resultado o documento); permitido después del alta' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiParam({ name: 'examId', type: Number })
  @ApiResponse({ status: 200, description: 'Examen actualizado; devuelve la hospitalización actualizada' })
  @ApiResponse({ status: 404, description: 'El examen no existe' })
  async updateExam(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Param('examId', ParseIntPipe) examId: number,
    @Body() dto: UpdateHospitalizationExamDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[updateExam] petId: ${petId}, id: ${id}, examId: ${examId}`);
    return this.hospitalizationsService.updateExam(petId, id, examId, dto);
  }
}
