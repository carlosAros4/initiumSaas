import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { encryptSecret } from '../../../core/utils/secret.utils';
import {
  IWhatsAppConfigRepository,
  WHATSAPP_CONFIG_REPOSITORY,
} from '../types/interfaces/whatsapp-config.repository';
import { UpsertWhatsAppConfigDto, WhatsAppConfigData } from '../types/dto/whatsapp-config.dto';

const DEFAULT_API_VERSION = 'v21.0';

/**
 * Configuración de WhatsApp Business (Meta Cloud API) de la empresa.
 * El token se guarda cifrado y nunca se devuelve ni se registra en logs.
 */
@Injectable()
export class WhatsAppConfigService {
  private readonly logger = new Logger(WhatsAppConfigService.name);

  constructor(
    @Inject(WHATSAPP_CONFIG_REPOSITORY) private readonly repository: IWhatsAppConfigRepository,
  ) {}

  async getConfig(): Promise<WhatsAppConfigData> {
    this.logger.log('[getConfig]');
    const row = await this.repository.getConfig();
    if (!row) {
      return { apiVersion: DEFAULT_API_VERSION, phoneNumberId: '', hasToken: false, tokenHint: null, active: false, updatedAt: null };
    }
    return {
      apiVersion: row.apiVersion,
      phoneNumberId: row.phoneNumberId,
      hasToken: true,
      tokenHint: row.tokenHint,
      active: row.active,
      updatedAt: row.updatedAt,
    };
  }

  async saveConfig(dto: UpsertWhatsAppConfigDto): Promise<WhatsAppConfigData> {
    this.logger.log(`[saveConfig] apiVersion: ${dto.apiVersion}, phoneNumberId: ${dto.phoneNumberId}`);
    const token = (dto.token ?? '').trim();
    const current = await this.repository.getConfig();
    if (!token && !current) throw new BadRequestException('El token de acceso es obligatorio');
    if (token && /\s/.test(token)) throw new BadRequestException('El token de acceso no puede contener espacios');
    if (token && token.length < 20) throw new BadRequestException('El token de acceso no parece válido');

    await this.repository.upsertConfig({
      apiVersion: dto.apiVersion.trim(),
      phoneNumberId: dto.phoneNumberId.trim(),
      tokenEncrypted: token ? encryptSecret(token) : null,
      tokenHint: token ? token.slice(-4) : null,
      active: dto.active ?? true,
    });
    return this.getConfig();
  }
}
