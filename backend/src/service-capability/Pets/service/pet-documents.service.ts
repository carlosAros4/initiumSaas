import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { IPetsRepository, PETS_REPOSITORY } from '../types/interfaces/clients.repository';
import {
  IPetDocumentsRepository,
  IPetPrescriptionsRepository,
  PET_DOCUMENTS_REPOSITORY,
  PET_PRESCRIPTIONS_REPOSITORY,
} from '../types/interfaces/pet-clinical.repository';
import {
  CreatePetDocumentDto,
  MAX_DOCUMENT_BYTES,
  PetDocumentFile,
  PetDocumentItem,
} from '../types/dto/pet-document.dto';
import { PetResponse } from '../types/dto/Pets.dto';

/** Firmas binarias mínimas para no confiar solo en el MIME que declara el navegador */
const MAGIC: Record<string, (b: Buffer) => boolean> = {
  'application/pdf': (b) => b.subarray(0, 5).toString('latin1') === '%PDF-',
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/gif': (b) => b.subarray(0, 4).toString('latin1') === 'GIF8',
  'image/webp': (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
};

@Injectable()
export class PetDocumentsService {
  private readonly logger = new Logger(PetDocumentsService.name);

  constructor(
    @Inject(PET_DOCUMENTS_REPOSITORY) private readonly repository: IPetDocumentsRepository,
    @Inject(PET_PRESCRIPTIONS_REPOSITORY) private readonly prescriptionsRepository: IPetPrescriptionsRepository,
    @Inject(PETS_REPOSITORY) private readonly petsRepository: IPetsRepository,
  ) {}

  async getDocuments(petId: number): Promise<PetDocumentItem[]> {
    this.logger.log(`[getDocuments] petId: ${petId}`);
    await this.ensurePet(petId);
    return this.repository.getDocuments(petId);
  }

  async createDocument(petId: number, dto: CreatePetDocumentDto): Promise<PetDocumentItem> {
    this.logger.log(`[createDocument] petId: ${petId}, type: ${dto.type}, mime: ${dto.mimeType}`);
    await this.ensurePet(petId);

    const name = (dto.name ?? '').trim();
    if (!name) throw new BadRequestException('El nombre del documento es obligatorio');
    if (dto.consultationId && dto.hospitalizationId) {
      throw new BadRequestException('El documento se asocia a una consulta o a una hospitalización, no a ambas');
    }
    if (dto.consultationId && !(await this.prescriptionsRepository.consultationBelongsToPet(petId, dto.consultationId))) {
      throw new NotFoundException('La consulta no existe');
    }
    if (
      dto.hospitalizationId &&
      !(await this.prescriptionsRepository.hospitalizationBelongsToPet(petId, dto.hospitalizationId))
    ) {
      throw new NotFoundException('La hospitalización no existe');
    }

    const content = Buffer.from(dto.contentBase64, 'base64');
    if (content.length === 0) throw new BadRequestException('El archivo está vacío');
    if (content.length > MAX_DOCUMENT_BYTES) {
      throw new BadRequestException('El archivo supera el máximo de 5 MB');
    }
    const check = MAGIC[dto.mimeType];
    if (check && !check(content)) {
      throw new BadRequestException('El contenido del archivo no coincide con su formato');
    }

    // Solo el nombre base, sin rutas ni caracteres de control
    const fileName = dto.fileName.split(/[\\/]/).pop()!.replace(/[\u0000-\u001f"]/g, '').trim() || 'archivo';

    const id = await this.repository.createDocument(
      petId,
      {
        name,
        type: dto.type,
        fileName,
        mimeType: dto.mimeType,
        consultationId: dto.consultationId ?? null,
        hospitalizationId: dto.hospitalizationId ?? null,
      },
      content,
    );
    return (await this.repository.getDocumentById(petId, id)) as PetDocumentItem;
  }

  async getDocumentFile(petId: number, id: number): Promise<PetDocumentFile> {
    this.logger.log(`[getDocumentFile] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    const file = await this.repository.getDocumentFile(petId, id);
    if (!file) throw new NotFoundException('El documento no existe');
    return file;
  }

  async deleteDocument(petId: number, id: number): Promise<PetResponse> {
    this.logger.log(`[deleteDocument] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    if (!(await this.repository.deleteDocument(petId, id))) throw new NotFoundException('El documento no existe');
    return { message: 'Documento eliminado exitosamente' };
  }

  private async ensurePet(petId: number): Promise<void> {
    const pet = await this.petsRepository.getPetById(petId);
    if (!pet) throw new NotFoundException('La mascota no existe');
  }
}
