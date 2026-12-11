import { Body, Controller, Get, HttpCode, HttpStatus, Logger, Put } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { WhatsAppConfigService } from '../service/whatsapp-config.service';
import { UpsertWhatsAppConfigDto, WhatsAppConfigData } from '../types/dto/whatsapp-config.dto';

@ApiTags('settings')
@Controller({ path: 'settings/whatsapp' })
export class WhatsAppConfigController {
  private readonly logger = new Logger(WhatsAppConfigController.name);

  constructor(private readonly service: WhatsAppConfigService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Obtener la configuración de WhatsApp (el token vuelve enmascarado)' })
  @ApiResponse({ status: 200, description: 'Configuración obtenida' })
  async get(): Promise<WhatsAppConfigData> {
    this.logger.log('[get] Obteniendo configuración de WhatsApp');
    return this.service.getConfig();
  }

  @Put()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Guardar la configuración de WhatsApp (token vacío = mantener el actual)' })
  @ApiResponse({ status: 200, description: 'Configuración guardada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  async save(@Body() dto: UpsertWhatsAppConfigDto): Promise<WhatsAppConfigData> {
    this.logger.log(`[save] phoneNumberId: ${dto.phoneNumberId}`);
    return this.service.saveConfig(dto);
  }
}
