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
import { PetVaccinesService } from '../service/pet-vaccines.service';
import { CreatePetVaccineDto, PetVaccineItem, UpdatePetVaccineDto } from '../types/dto/pet-vaccine.dto';
import { PetResponse } from '../types/dto/Pets.dto';

@ApiTags('pets')
@Controller({ path: 'pets/:petId/vaccines' })
export class PetVaccinesController {
  private readonly logger = new Logger(PetVaccinesController.name);

  constructor(private readonly vaccinesService: PetVaccinesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista las vacunas aplicadas a una mascota' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 200, description: 'Vacunas de la mascota' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async getVaccines(@Param('petId', ParseIntPipe) petId: number): Promise<PetVaccineItem[]> {
    this.logger.log(`[getVaccines] petId: ${petId}`);
    return this.vaccinesService.getVaccines(petId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registra una vacuna (sucursal y veterinario salen de la sesión)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 201, description: 'Vacuna registrada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  async createVaccine(
    @Param('petId', ParseIntPipe) petId: number,
    @Body() dto: CreatePetVaccineDto,
  ): Promise<PetVaccineItem> {
    this.logger.log(`[createVaccine] petId: ${petId}, name: ${dto.name}`);
    return this.vaccinesService.createVaccine(petId, dto);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualiza una vacuna' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Vacuna actualizada' })
  @ApiResponse({ status: 404, description: 'La vacuna no existe' })
  async updateVaccine(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePetVaccineDto,
  ): Promise<PetVaccineItem> {
    this.logger.log(`[updateVaccine] petId: ${petId}, id: ${id}`);
    return this.vaccinesService.updateVaccine(petId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Elimina una vacuna' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Vacuna eliminada' })
  @ApiResponse({ status: 404, description: 'La vacuna no existe' })
  async deleteVaccine(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PetResponse> {
    this.logger.log(`[deleteVaccine] petId: ${petId}, id: ${id}`);
    return this.vaccinesService.deleteVaccine(petId, id);
  }
}
