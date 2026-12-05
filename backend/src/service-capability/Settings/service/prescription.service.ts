import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreatePrescriptionDto, UploadPrescriptionTemplateDto } from '../types/dto/prescription.dto';
import { DocumentGenerator, TypeDocument } from '../../../core/utils/document/DocumentGenerator';
import {
  IPrescriptionRepository,
  PRESCRIPTION_REPOSITORY,
  PrescriptionInitRow,
  PrescriptionTemplateRow,
} from '../types/interfaces/prescription.repository';
import { RedisService } from 'src/core/redis';
import { DataCliente } from 'src/service-capability/PostLogin/types/dto/data-cliente';
import { DOCTORSIGNATURE_REPOSITORY, IDoctorSignatureRepository } from '../types/interfaces/doctorSignature.repository';

export const PRESCRIPTION_TEMPLATE_CODE = 'receta-digital';

@Injectable()
export class PrescriptionService {
  private readonly logger = new Logger(PrescriptionService.name);

  constructor(
    private readonly documentGenerator: DocumentGenerator,
    @Inject(PRESCRIPTION_REPOSITORY) private readonly repository: IPrescriptionRepository,
    @Inject(DOCTORSIGNATURE_REPOSITORY) private readonly repoSignature: IDoctorSignatureRepository,
    private readonly redis: RedisService,
  ) { }

  async createPrescription(dto: CreatePrescriptionDto, preview?: boolean): Promise<Buffer> {

    //obtenemos los datos basicos del cliente 
    const user = await this.redis.get<DataCliente>('data_cliente');
    //obtener firma y especialidad
    const signature = await this.repoSignature.getDoctorSignature();

    this.logger.log('[createPrescription] Generando PDF de receta');





    //prueba de envio de mensaje de watshap
    const WHATSAPP_API_VERSION = 'v25.0'
    const WHATSAPP_PHONE_NUMBER_ID = '1337975599409676'
    const WHATSAPP_ACCESS_TOKEN = 'EAAg7vZCA94AQBS4xHZAWGcCeDv1RPIx4d4UoZCtdXecEkoasjiq3TxW8iFJE2gT6FLtTb4yBeSvEwINyjwkXt17ZBjtZAVf1HphvljY924Q8Ks1XgpMQHRBMflbMei3rtZC8AsVlTO9bA5JiVhteetkPRYTvNClcMfQcYw2v89U3QPjED4IGd3jasyOJqkNs6UTAZDZD'
    //1411669165356672
    // const url = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${WHATSAPP_PHONE_NUMBER_ID}/messages`;
    // const headers = {
    //   "Authorization": `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
    //   "Content-Type": "application/json",
    // };
    // // const body = {
    // //   messaging_product: "whatsapp",
    // //   to: "56962705056",
    // //   type: "text",
    // //   text: {
    // //     body: "Hola",
    // //   },
    // // };
    // const body = {
    //   messaging_product: "whatsapp",
    //   to: "56962705056",
    //   type: "template",
    //   template: {
    //     name: "aqweqw",
    //     language: { code: "es_chl" },
    //     components: [
    //       {
    //         type: "body",
    //         parameters: [
    //           {
    //             type: "text",
    //             text: "pruebas"
    //           }
    //         ]
    //       }
    //     ]
    //   }
    // };

    // const response = await fetch(url, {
    //   method: "POST",
    //   headers,
    //   body: JSON.stringify(body),
    // });
    // const data = await response.json();
    // console.log(response);


    const url = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${WHATSAPP_PHONE_NUMBER_ID}/messages`;
     const headers = {
       "Authorization": `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
       "Content-Type": "application/json",
     };
   const body = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: '56951232711',
        type: 'template',
        template: {
          name: 'cobremos_recordatorio_pago_',
          language: {
            code: 'es_CL',
          },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: 'Carlos Aros Soto' },
                { type: 'text', text: 'Initium SpA' },
                { type: 'text', text: 'Pago Dominio cobremos.net' },
                { type: 'text', text: '06-07-2026' },
                { type: 'text', text: '13.090' },
              ],
            },
            {
              type: 'button',
              sub_type: 'url',
              index: '0',
              parameters: [
                {
                  type: 'text',
                  text: '236da4a27fab794c45522598a915f2b2623635fc8378568e5d4cb1b30c98f0b6',
                },
              ],
            },
          ],
        },
      };
     const response = await fetch(url, {
       method: "POST",
       headers,
       body: JSON.stringify(body),
     });
     const data = await response.json();
     console.log(response);



















 
    const document = await this.documentGenerator.createDocument({
      type: 'PDF',
      code: PRESCRIPTION_TEMPLATE_CODE,
      data: dto.buildDataPrescription(user, signature),

    }, preview);

    // try {
    //   // Paso 1 — subir el PDF a los servidores de Meta
    //   const formData = new FormData();
    //   formData.append('messaging_product', 'whatsapp');
    //   formData.append('type', 'application/pdf');
    //   formData.append(
    //     'file',
    //     new Blob([document.buffer.slice(document.byteOffset, document.byteOffset + document.byteLength) as ArrayBuffer], { type: 'application/pdf' }),
    //     'receta.pdf',
    //   );

    //   const uploadRes = await fetch(
    //     `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${WHATSAPP_PHONE_NUMBER_ID}/media`,
    //     {
    //       method: 'POST',
    //       headers: { Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}` },
    //       body: formData,
    //     },
    //   );
    //   const uploadData = await uploadRes.json() as { id?: string; error?: unknown };

    //   if (!uploadRes.ok || !uploadData.id) {
    //     this.logger.error('[createPrescription] Error al subir media a WhatsApp', uploadData);
    //     return document;
    //   }

    //   this.logger.log(`[createPrescription] Media subido — id: ${uploadData.id}`);

    //   // Paso 2 — enviar el documento usando el media_id obtenido
    //   const msgRes = await fetch(
    //     `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
    //     {
    //       method: 'POST',
    //       headers: {
    //         Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
    //         'Content-Type': 'application/json',
    //       },
    //       body: JSON.stringify(
    //         {
    //           messaging_product: "whatsapp",
    //           to: "56962705056",
    //           type: "template",
    //           template: {
    //             name: "saas_gestion_empresa_veterinaria",
    //             language: { code: "en" },
    //             components: [
    //                {
    //                 type: "header",
    //                 parameters: [
    //                   {
    //                     type: "document",
    //                     document: {
    //                       id: uploadData.id,
    //                       filename: "receta_electronica.pdf"
    //                     }
    //                   }
    //                 ]
    //               },
    //               {
    //                 type: "body",
    //                 parameters: [
    //                   {
    //                     type: "text",
    //                     text: "guillermo"
    //                   },
    //                   {
    //                     type: "text",
    //                     text: "qwleqwe qwedssew"
    //                   }
    //                 ]
    //               }
    //             ]
    //           }
    //         }),
    //     },
    //   );
    //   const msgData = await msgRes.json();
    //   this.logger.log(`[createPrescription] Mensaje enviado — ${JSON.stringify(msgData)}`);
    // } catch (err) {
    //   this.logger.error('[createPrescription] Error enviando receta por WhatsApp', err);
    // }
    return document;
  }

  async downloadTemplate(): Promise<PrescriptionTemplateRow> {
    this.logger.log('[getTemplate] Obteniendo plantilla de receta');
    const template = await this.repository.downloadTemplate(PRESCRIPTION_TEMPLATE_CODE);
    if (!template) {
      throw new NotFoundException('No existe una plantilla de receta configurada');
    }
    return template;
  }

  /** Devuelve el formato de papel de la plantilla (para inicializar el editor). */
  async getInit(): Promise<PrescriptionInitRow> {
    this.logger.log('[getInit] Obteniendo paperformat de la plantilla de receta');
    const init = await this.repository.getInit(PRESCRIPTION_TEMPLATE_CODE);
    if (!init) {
      throw new NotFoundException('No existe una plantilla de receta configurada');
    }
    return init;
  }

  /**
   * Sube/actualiza la plantilla de receta. Permite subir una plantilla nueva (`content`),
   * cambiar solo el formato de papel (`paperformat`), o ambos.
   */
  async uploadTemplate(dto: UploadPrescriptionTemplateDto): Promise<{ message: string }> {
    this.logger.log('[uploadTemplate] Actualizando plantilla de receta');

    if (dto.content === undefined && dto.paperformat === undefined) {
      throw new BadRequestException('Debes enviar al menos content o paperformat');
    }

    const updated = await this.repository.uploadTemplate(
      PRESCRIPTION_TEMPLATE_CODE,
      dto.content,
      dto.paperformat,
    );
    if (!updated) {
      throw new NotFoundException('No existe una plantilla de receta configurada');
    }
    return { message: 'Plantilla de receta actualizada correctamente' };
  }

  /** Resetea la plantilla de receta restaurando el contenido/paperformat por defecto. */
  async resetTemplate(): Promise<{ message: string }> {
    this.logger.log('[resetTemplate] Reseteando plantilla de receta a la versión por defecto');
    const updated = await this.repository.resetTemplate(PRESCRIPTION_TEMPLATE_CODE);
    if (!updated) {
      throw new NotFoundException('No existe una plantilla de receta configurada');
    }
    return {
      message: 'Plantilla de receta restaurada a la versión por defecto',
    };
  }
}

/** Reexport para uso en el controller. */
export type { TypeDocument };
