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
import { PetsService } from '../service/Pets.service';
import { CreatePetDto, PetDetail, PetItem, PetResponse, PetSearchItem, PetSearchQuery, UpdatePetDto } from '../types/dto/Pets.dto';

@ApiTags('pets')
@Controller({ path: 'pets' })
export class PetsController {
  private readonly logger = new Logger(PetsController.name);

  constructor(private readonly petsService: PetsService) {}

  @Get('client')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista mascotas, opcionalmente filtradas por cliente' })
  @ApiQuery({ name: 'clientId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Lista de mascotas' })
  async getPets(
    @Query('clientId') clientId: string
  ): Promise<PetItem[]> {
    const id = clientId ? parseInt(clientId, 10) : undefined;
    this.logger.log(`[getPets] clientId: ${id}`);
    return this.petsService.getPets(id);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ficha completa de una mascota (incluye datos del tutor)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Ficha de la mascota' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async getPetById(@Param('id', ParseIntPipe) id: number): Promise<PetDetail> {
    this.logger.log(`[getPetById] id: ${id}`);
    return this.petsService.getPetById(id);
  }

  @Post('search')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Busca mascotas por nombre de mascota, nombre de cliente o RUT' })
  @ApiResponse({ status: 200, description: 'Lista de mascotas encontradas' })
  async getPetsSearch(@Body() query: PetSearchQuery): Promise<PetSearchItem[]> {
    this.logger.log(`[getPetsSearch] search: ${query.search}`);
    return this.petsService.getPetsSearch(query);
  }
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crea una nueva mascota' })
  @ApiResponse({ status: 201, description: 'Mascota creada' })
  async createPet(@Body() dto: CreatePetDto): Promise<PetResponse> {
    return this.petsService.createPet(dto);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualiza una mascota existente' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Mascota actualizada' })
  async updatePet(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePetDto,
  ): Promise<PetResponse> {
    return this.petsService.updatePet(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Elimina una mascota' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Mascota eliminada' })
  async deletePet(@Param('id', ParseIntPipe) id: number): Promise<PetResponse> {
    return this.petsService.deletePet(id);
  }
}
