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
import { PetDewormingsService } from '../service/pet-dewormings.service';
import {
  CreatePetDewormingDto,
  PetDewormingItem,
  UpdatePetDewormingDto,
} from '../types/dto/pet-deworming.dto';
import { PetResponse } from '../types/dto/Pets.dto';

@ApiTags('pets')
@Controller({ path: 'pets/:petId/dewormings' })
export class PetDewormingsController {
  private readonly logger = new Logger(PetDewormingsController.name);

  constructor(private readonly dewormingsService: PetDewormingsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista las desparasitaciones de una mascota' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 200, description: 'Desparasitaciones de la mascota' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async getDewormings(@Param('petId', ParseIntPipe) petId: number): Promise<PetDewormingItem[]> {
    this.logger.log(`[getDewormings] petId: ${petId}`);
    return this.dewormingsService.getDewormings(petId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registra una desparasitación (sucursal y veterinario salen de la sesión)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 201, description: 'Desparasitación registrada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  async createDeworming(
    @Param('petId', ParseIntPipe) petId: number,
    @Body() dto: CreatePetDewormingDto,
  ): Promise<PetDewormingItem> {
    this.logger.log(`[createDeworming] petId: ${petId}, product: ${dto.product}`);
    return this.dewormingsService.createDeworming(petId, dto);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualiza una desparasitación' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Desparasitación actualizada' })
  @ApiResponse({ status: 404, description: 'La desparasitación no existe' })
  async updateDeworming(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePetDewormingDto,
  ): Promise<PetDewormingItem> {
    this.logger.log(`[updateDeworming] petId: ${petId}, id: ${id}`);
    return this.dewormingsService.updateDeworming(petId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Elimina una desparasitación' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Desparasitación eliminada' })
  @ApiResponse({ status: 404, description: 'La desparasitación no existe' })
  async deleteDeworming(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PetResponse> {
    this.logger.log(`[deleteDeworming] petId: ${petId}, id: ${id}`);
    return this.dewormingsService.deleteDeworming(petId, id);
  }
}
