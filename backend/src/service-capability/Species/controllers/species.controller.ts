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
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SpeciesService } from '../service/species.service';
import {
  BreedItem,
  CatalogSpecies,
  CreateBreedDto,
  CreateSpeciesDto,
  SpeciesItem,
  UpdateBreedDto,
  UpdateSpeciesDto,
} from '../types/dto/species.dto';

@ApiTags('species')
@Controller({ path: 'species' })
export class SpeciesController {
  private readonly logger = new Logger(SpeciesController.name);

  constructor(private readonly speciesService: SpeciesService) {}

  @Get('catalog')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Especies activas con sus razas activas (selector del formulario de mascota)' })
  @ApiResponse({ status: 200, description: 'Catálogo de especies y razas' })
  async getCatalog(): Promise<CatalogSpecies[]> {
    this.logger.log('[getCatalog]');
    return this.speciesService.getCatalog();
  }

  // ─── Razas (declaradas antes de ":id" para que "breeds" no se tome como id) ───

  @Put('breeds/:breedId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renombra (actualiza las mascotas que la usan) o activa/desactiva una raza' })
  @ApiParam({ name: 'breedId', type: Number })
  @ApiResponse({ status: 200, description: 'Raza actualizada' })
  @ApiResponse({ status: 409, description: 'Ya existe una raza con ese nombre' })
  async updateBreed(
    @Param('breedId', ParseIntPipe) breedId: number,
    @Body() dto: UpdateBreedDto,
  ): Promise<BreedItem> {
    this.logger.log(`[updateBreed] breedId: ${breedId}`);
    return this.speciesService.updateBreed(breedId, dto);
  }

  @Delete('breeds/:breedId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Elimina una raza (solo si ninguna mascota la usa)' })
  @ApiParam({ name: 'breedId', type: Number })
  @ApiResponse({ status: 204, description: 'Raza eliminada' })
  @ApiResponse({ status: 409, description: 'La raza está en uso' })
  async deleteBreed(@Param('breedId', ParseIntPipe) breedId: number): Promise<void> {
    this.logger.log(`[deleteBreed] breedId: ${breedId}`);
    await this.speciesService.deleteBreed(breedId);
  }

  // ─── Especies ───

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista de especies con contadores (mantenedor)' })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'Lista de especies' })
  async getSpecies(@Query('includeInactive') includeInactive?: string): Promise<SpeciesItem[]> {
    this.logger.log(`[getSpecies] includeInactive: ${includeInactive}`);
    return this.speciesService.getSpecies(includeInactive === 'true');
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crea una especie' })
  @ApiResponse({ status: 201, description: 'Especie creada' })
  @ApiResponse({ status: 409, description: 'Ya existe una especie con ese nombre' })
  async createSpecies(@Body() dto: CreateSpeciesDto): Promise<SpeciesItem> {
    this.logger.log(`[createSpecies] name: ${dto.name}`);
    return this.speciesService.createSpecies(dto);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renombra (actualiza las mascotas que la usan) o activa/desactiva una especie' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Especie actualizada' })
  @ApiResponse({ status: 409, description: 'Ya existe una especie con ese nombre' })
  async updateSpecies(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSpeciesDto,
  ): Promise<SpeciesItem> {
    this.logger.log(`[updateSpecies] id: ${id}`);
    return this.speciesService.updateSpecies(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Elimina una especie y sus razas (solo si ninguna mascota la usa)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Especie eliminada' })
  @ApiResponse({ status: 409, description: 'La especie está en uso' })
  async deleteSpecies(@Param('id', ParseIntPipe) id: number): Promise<void> {
    this.logger.log(`[deleteSpecies] id: ${id}`);
    await this.speciesService.deleteSpecies(id);
  }

  @Get(':id/breeds')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Razas de una especie con contadores (mantenedor)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'Lista de razas' })
  async getBreeds(
    @Param('id', ParseIntPipe) id: number,
    @Query('includeInactive') includeInactive?: string,
  ): Promise<BreedItem[]> {
    this.logger.log(`[getBreeds] speciesId: ${id}`);
    return this.speciesService.getBreeds(id, includeInactive === 'true');
  }

  @Post(':id/breeds')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crea una raza para la especie' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Raza creada' })
  @ApiResponse({ status: 409, description: 'Ya existe una raza con ese nombre' })
  async createBreed(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateBreedDto,
  ): Promise<BreedItem> {
    this.logger.log(`[createBreed] speciesId: ${id} name: ${dto.name}`);
    return this.speciesService.createBreed(id, dto);
  }
}
