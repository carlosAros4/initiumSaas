import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Logger, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SiteDesignService } from '../service/site-design.service';
import { SavedPalette, SavePaletteRequest, SiteDesignData, UpsertSiteDesignRequest } from '../types/dto/site-design.dto';

@ApiTags('settings')
@Controller({ path: 'settings/site-design' })
export class SiteDesignController {
  private readonly logger = new Logger(SiteDesignController.name);

  constructor(private readonly service: SiteDesignService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obtener el diseño del sitio',
    description: 'Colores del sitio de la empresa (aplican a todas las sucursales). Sin configuración devuelve la paleta predeterminada.',
  })
  @ApiResponse({ status: 200, description: 'Diseño obtenido correctamente' })
  async get(): Promise<SiteDesignData> {
    this.logger.log('[get] Obteniendo diseño del sitio');
    return this.service.getSiteDesign();
  }

  @Put()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Guardar el diseño del sitio',
    description: 'Aplica un preset (default | classic) o una paleta personalizada (custom) con colores #RRGGBB.',
  })
  @ApiResponse({ status: 200, description: 'Diseño guardado correctamente' })
  @ApiResponse({ status: 400, description: 'Preset o colores inválidos' })
  async save(@Body() body: UpsertSiteDesignRequest): Promise<{ message: string }> {
    this.logger.log(`[save] preset: ${body?.preset}`);
    return this.service.saveSiteDesign(body);
  }

  @Get('palettes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar las plantillas de colores guardadas por la empresa' })
  async listPalettes(): Promise<SavedPalette[]> {
    this.logger.log('[listPalettes]');
    return this.service.listPalettes();
  }

  @Post('palettes')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Guardar una plantilla de colores con nombre propio' })
  @ApiResponse({ status: 409, description: 'Ya existe una plantilla con ese nombre' })
  async createPalette(@Body() body: SavePaletteRequest): Promise<SavedPalette> {
    this.logger.log(`[createPalette] name: ${body?.name}`);
    return this.service.createPalette(body);
  }

  @Put('palettes/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualizar el nombre y los colores de una plantilla' })
  async updatePalette(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: SavePaletteRequest,
  ): Promise<SavedPalette> {
    this.logger.log(`[updatePalette] id: ${id}`);
    return this.service.updatePalette(id, body);
  }

  @Delete('palettes/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Eliminar una plantilla de colores' })
  async deletePalette(@Param('id', ParseIntPipe) id: number): Promise<{ message: string }> {
    this.logger.log(`[deletePalette] id: ${id}`);
    return this.service.deletePalette(id);
  }
}
