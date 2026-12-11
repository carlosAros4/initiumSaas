import { BadRequestException, ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { IPetsRepository, PETS_REPOSITORY } from '../types/interfaces/clients.repository';
import {
  IPetConsultationsRepository,
  PET_CONSULTATIONS_REPOSITORY,
} from '../types/interfaces/pet-clinical.repository';
import {
  ConsultationExamDto,
  CreatePetConsultationDto,
  PetConsultationItem,
  StartConsultationDto,
  UpdatePetConsultationDto,
} from '../types/dto/pet-consultation.dto';
import { ConsultationDetail, ConsultationListItem } from '../types/dto/clinical.dto';
import { PetDetail } from '../types/dto/Pets.dto';
import { cleanText, toClinicalPatient, validateClinicalDate } from './pet-health.utils';

/**
 * Consultas médicas. No se eliminan (son parte de la historia clínica); solo se editan.
 * Desde la ficha se registran ya finalizadas; desde la página "Consultas médicas" se abren
 * EN CURSO (solo con el paciente), se completan y se finalizan.
 */
@Injectable()
export class PetConsultationsService {
  private readonly logger = new Logger(PetConsultationsService.name);

  constructor(
    @Inject(PET_CONSULTATIONS_REPOSITORY) private readonly repository: IPetConsultationsRepository,
    @Inject(PETS_REPOSITORY) private readonly petsRepository: IPetsRepository,
  ) {}

  async getConsultations(petId: number): Promise<PetConsultationItem[]> {
    this.logger.log(`[getConsultations] petId: ${petId}`);
    await this.ensurePet(petId);
    return this.repository.getConsultations(petId);
  }

  async getConsultation(petId: number, id: number): Promise<PetConsultationItem> {
    this.logger.log(`[getConsultation] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    const item = await this.repository.getConsultationById(petId, id);
    if (!item) throw new NotFoundException('La consulta no existe');
    return item;
  }

  async createConsultation(petId: number, dto: CreatePetConsultationDto): Promise<PetConsultationItem> {
    this.logger.log(`[createConsultation] petId: ${petId}`);
    const deceasedAt = await this.ensurePet(petId);

    const reason = (dto.reason ?? '').trim();
    if (!reason) throw new BadRequestException('El motivo de consulta es obligatorio');
    validateClinicalDate(dto.consultedAt, 'La fecha de la consulta', deceasedAt);

    const data: CreatePetConsultationDto = {
      consultedAt: dto.consultedAt || null,
      reason,
      anamnesis: cleanText(dto.anamnesis),
      temperatureC: dto.temperatureC ?? null,
      heartRate: dto.heartRate ?? null,
      respRate: dto.respRate ?? null,
      weightKg: dto.weightKg ?? null,
      physicalExam: cleanText(dto.physicalExam),
      diagnosis: cleanText(dto.diagnosis),
      treatment: cleanText(dto.treatment),
      prognosis: cleanText(dto.prognosis),
      type: dto.type ?? 'GENERAL',
      bodyCondition: cleanText(dto.bodyCondition),
      differentials: cleanText(dto.differentials),
      nextControlAt: dto.nextControlAt || null,
      exams: this.cleanExams(dto.exams),
    };
    this.validateNextControl(data.nextControlAt, data.consultedAt);
    const id = await this.repository.createConsultation(petId, data);
    return (await this.repository.getConsultationById(petId, id)) as PetConsultationItem;
  }

  async updateConsultation(petId: number, id: number, dto: UpdatePetConsultationDto): Promise<PetConsultationItem> {
    this.logger.log(`[updateConsultation] petId: ${petId}, id: ${id}`);
    const deceasedAt = await this.ensurePet(petId);
    const current = await this.repository.getConsultationById(petId, id);
    if (!current) throw new NotFoundException('La consulta no existe');

    const data: UpdatePetConsultationDto = {};
    if (dto.consultedAt !== undefined) {
      if (!dto.consultedAt) throw new BadRequestException('La fecha de la consulta es obligatoria');
      validateClinicalDate(dto.consultedAt, 'La fecha de la consulta', deceasedAt);
      data.consultedAt = dto.consultedAt;
    }
    if (dto.reason !== undefined) {
      data.reason = (dto.reason ?? '').trim();
      // Una consulta en curso puede guardarse sin motivo; se exige al finalizarla
      if (!data.reason && current.status === 'FINISHED') {
        throw new BadRequestException('El motivo de consulta es obligatorio');
      }
    }
    if (dto.type !== undefined) data.type = dto.type;
    if (dto.nextControlAt !== undefined) {
      data.nextControlAt = dto.nextControlAt || null;
      this.validateNextControl(data.nextControlAt, data.consultedAt ?? current.consultedAt);
    }
    for (const key of [
      'anamnesis', 'physicalExam', 'diagnosis', 'treatment', 'prognosis', 'bodyCondition', 'differentials',
    ] as const) {
      if (dto[key] !== undefined) data[key] = cleanText(dto[key]);
    }
    for (const key of ['temperatureC', 'heartRate', 'respRate', 'weightKg'] as const) {
      if (dto[key] !== undefined) data[key] = dto[key] ?? null;
    }
    if (dto.exams !== undefined) data.exams = this.cleanExams(dto.exams);

    if (!(await this.repository.updateConsultation(petId, id, data))) {
      throw new NotFoundException('La consulta no existe');
    }
    return (await this.repository.getConsultationById(petId, id)) as PetConsultationItem;
  }

  // ─── Vista global ("Consultas médicas") ───

  async listConsultations(): Promise<ConsultationListItem[]> {
    this.logger.log('[listConsultations]');
    return this.repository.listConsultations();
  }

  async getConsultationDetail(id: number): Promise<ConsultationDetail> {
    this.logger.log(`[getConsultationDetail] id: ${id}`);
    const petId = await this.repository.getConsultationPetId(id);
    if (petId === null) throw new NotFoundException('La consulta no existe');
    const pet = await this.getPetOrFail(petId);
    const item = await this.repository.getConsultationById(petId, id);
    if (!item) throw new NotFoundException('La consulta no existe');
    return { ...item, patient: toClinicalPatient(pet) };
  }

  async startConsultation(dto: StartConsultationDto): Promise<ConsultationDetail> {
    this.logger.log(`[startConsultation] petId: ${dto.petId}`);
    const pet = await this.getPetOrFail(dto.petId);
    if (pet.deceasedAt) throw new BadRequestException('No se puede abrir una consulta para una mascota fallecida');
    const id = await this.repository.startConsultation(dto.petId, dto.type ?? 'GENERAL');
    return this.getConsultationDetail(id);
  }

  async finishConsultation(petId: number, id: number): Promise<PetConsultationItem> {
    this.logger.log(`[finishConsultation] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    const current = await this.repository.getConsultationById(petId, id);
    if (!current) throw new NotFoundException('La consulta no existe');
    if (current.status === 'FINISHED') throw new ConflictException('La consulta ya fue finalizada');
    if (!current.reason.trim()) {
      throw new BadRequestException('Registra el motivo de consulta antes de finalizarla');
    }
    if (!(await this.repository.finishConsultation(petId, id))) {
      throw new ConflictException('La consulta ya fue finalizada');
    }
    return (await this.repository.getConsultationById(petId, id)) as PetConsultationItem;
  }

  /** El próximo control no puede ser anterior a la fecha de la consulta */
  private validateNextControl(nextControlAt: string | null | undefined, consultedAt: string | null | undefined): void {
    if (!nextControlAt) return;
    const base = (consultedAt || new Date().toISOString()).slice(0, 10);
    if (nextControlAt.slice(0, 10) < base) {
      throw new BadRequestException('El próximo control no puede ser anterior a la consulta');
    }
  }

  /** Quita filas sin nombre y normaliza textos */
  private cleanExams(exams: ConsultationExamDto[] | undefined): ConsultationExamDto[] {
    return (exams ?? [])
      .map((e) => ({ name: (e.name ?? '').trim(), result: cleanText(e.result), status: e.status }))
      .filter((e) => e.name !== '');
  }

  private async ensurePet(petId: number): Promise<string | null> {
    return (await this.getPetOrFail(petId)).deceasedAt;
  }

  private async getPetOrFail(petId: number): Promise<PetDetail> {
    const pet = await this.petsRepository.getPetById(petId);
    if (!pet) throw new NotFoundException('La mascota no existe');
    return pet;
  }
}
