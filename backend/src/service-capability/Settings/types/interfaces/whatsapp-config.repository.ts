export const WHATSAPP_CONFIG_REPOSITORY = 'WHATSAPP_CONFIG_REPOSITORY';

export interface WhatsAppConfigRow {
  apiVersion: string;
  phoneNumberId: string;
  tokenHint: string;
  active: boolean;
  updatedAt: string;
}

export interface UpsertWhatsAppConfigData {
  apiVersion: string;
  phoneNumberId: string;
  /** null = mantener el token guardado */
  tokenEncrypted: string | null;
  tokenHint: string | null;
  active: boolean;
}

export interface IWhatsAppConfigRepository {
  /** Configuración de la empresa de la sesión, o null si nunca se configuró */
  getConfig(): Promise<WhatsAppConfigRow | null>;
  upsertConfig(data: UpsertWhatsAppConfigData): Promise<void>;
}
