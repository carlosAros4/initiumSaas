import { Body, Controller, Get, HttpCode, HttpStatus, Logger, Param, ParseIntPipe, Post, Res } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { PetPrescriptionsService } from '../service/pet-prescriptions.service';
import { CreatePetPrescriptionDto, PetPrescriptionItem } from '../types/dto/pet-prescription.dto';
import { contentDisposition } from './download.utils';

@ApiTags('pets')
@Controller({ path: 'pets/:petId/prescriptions' })
export class PetPrescriptionsController {
  private readonly logger = new Logger(PetPrescriptionsController.name);

  constructor(private readonly prescriptionsService: PetPrescriptionsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lista las recetas emitidas a una mascota' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 200, description: 'Recetas de la mascota' })
  @ApiResponse({ status: 404, description: 'La mascota no existe' })
  async getPrescriptions(@Param('petId', ParseIntPipe) petId: number): Promise<PetPrescriptionItem[]> {
    this.logger.log(`[getPrescriptions] petId: ${petId}`);
    return this.prescriptionsService.getPrescriptions(petId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Emite una receta (general, de una consulta o de una hospitalización)' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiResponse({ status: 201, description: 'Receta emitida' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  async createPrescription(
    @Param('petId', ParseIntPipe) petId: number,
    @Body() dto: CreatePetPrescriptionDto,
  ): Promise<PetPrescriptionItem> {
    this.logger.log(`[createPrescription] petId: ${petId}, items: ${dto.items?.length ?? 0}`);
    return this.prescriptionsService.createPrescription(petId, dto);
  }

  @Get(':id/pdf')
  @ApiOperation({ summary: 'Descarga el PDF de una receta emitida' })
  @ApiParam({ name: 'petId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'PDF de la receta' })
  @ApiResponse({ status: 404, description: 'La receta no existe' })
  async downloadPdf(
    @Param('petId', ParseIntPipe) petId: number,
    @Param('id', ParseIntPipe) id: number,
    @Res() response: Response,
  ): Promise<void> {
    this.logger.log(`[downloadPdf] petId: ${petId}, id: ${id}`);
    const { pdf, fileName } = await this.prescriptionsService.getPrescriptionPdf(petId, id);
    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': contentDisposition(fileName),
      'Content-Length': pdf.length,
    });
    response.end(pdf);
  }
}
