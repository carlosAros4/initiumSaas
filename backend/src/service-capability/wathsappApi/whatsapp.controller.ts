
import {
  Controller,
  Get,
  Post,
  Body,
  Header,
  HttpCode,
  HttpStatus,
  ForbiddenException,
  Query,
  Logger,
} from '@nestjs/common';

@Controller('whatsapp')
export class WhatsappController {
  private readonly logger = new Logger(WhatsappController.name);

  // Verificación del webhook por Meta
  @Get('webhook')
  @Header('Content-Type', 'text/plain')
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ): string {
    const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

    if (mode !== 'subscribe' || token !== verifyToken) {
      throw new ForbiddenException(
        'Token de verificación inválido',
      );
    }

    this.logger.log('Webhook verificado correctamente');

    return challenge;
  }

  // Recepción de eventos de WhatsApp
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  receiveWebhook(@Body() body: any) {
    this.logger.log(
      'Evento recibido desde WhatsApp:',
    );

    this.logger.debug(JSON.stringify(body, null, 2));

    // Aquí recibiremos mensajes y estados:
    // messages
    // statuses

    return { status: 'received' };
  }
}
