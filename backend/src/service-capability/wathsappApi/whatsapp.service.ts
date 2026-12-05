import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);

  verifyWebhook(mode: string, token: string, challenge: string) {
    const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

    if (
      mode === 'subscribe' &&
      token === verifyToken &&
      challenge
    ) {
      return challenge;
    }

    return null;
  }

  processWebhook(payload: any) {
    this.logger.log('Evento recibido desde WhatsApp');

    for (const entry of payload?.entry ?? []) {
      for (const change of entry?.changes ?? []) {
        this.logger.log(`Evento: ${change.field}`);

        if (change.field === 'messages') {
          const value = change.value;

          if (value?.messages) {
            this.logger.log(
              `Mensajes recibidos: ${value.messages.length}`,
            );
          }

          if (value?.statuses) {
            this.logger.log(
              `Actualizaciones de estado: ${value.statuses.length}`,
            );
          }
        }
      }
    }
  }
}