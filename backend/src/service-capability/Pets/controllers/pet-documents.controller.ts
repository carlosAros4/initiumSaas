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
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { PetDocumentsService } from '../service/pet-documents.service';
import { CreatePetDocumentDto, PetDocumentItem } from '../types/dto/pet-document.dto';
import { PetResponse } from '../types/dto/Pets.dto';
import { contentDisposition, documentDownloadName } from './download.utils';

@ApiTags('pets')
@Controller({ path: 'pets/:petId/documents' })
export class PetDocumentsController {
  private readonly logger = new Logger(PetDocumentsController.name);

  constructor(private readonly documentsService: PetDocumentsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista los documentos adjuntos de una mascota (sin el contenido)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 200, description: 'Documentos de la mascota' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async getDocuments(@Param('petId', ParseIntPipe) petId: number): Promise<PetDocumentItem[]> {
    this.logger.log(`[getDocuments] petId: ${petId}`);
    return this.documentsService.getDocuments(petId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Sube un documento (base64, máx. 5 MB: PDF, imagen, Word, Excel o texto)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 201, description: 'Documento subido' })
  @ApiResponse({ status: 400, description: 'Archivo inválido o demasiado grande' })
  async createDocument(
    @Param('petId', ParseIntPipe) petId: number,
    @Body() dto: CreatePetDocumentDto,
  ): Promise<PetDocumentItem> {
    this.logger.log(`[createDocument] petId: ${petId}, name: ${dto.name}, type: ${dto.type}`);
    return this.documentsService.createDocument(petId, dto);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Descarga un documento' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Archivo' })
  @ApiResponse({ status: 404, description: 'El documento no existe' })
  async download(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Res() response: Response,
  ): Promise<void> {
    this.logger.log(`[download] petId: ${petId}, id: ${id}`);
    const file = await this.documentsService.getDocumentFile(petId, id);
    response.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': contentDisposition(documentDownloadName(file.name, file.fileName)),
      'Content-Length': file.content.length,
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(file.content);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Elimina un documento' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Documento eliminado' })
  @ApiResponse({ status: 404, description: 'El documento no existe' })
  async deleteDocument(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PetResponse> {
    this.logger.log(`[deleteDocument] petId: ${petId}, id: ${id}`);
    return this.documentsService.deleteDocument(petId, id);
  }
}
