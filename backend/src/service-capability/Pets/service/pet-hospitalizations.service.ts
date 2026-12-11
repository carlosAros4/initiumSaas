import { BadRequestException, ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { IPetsRepository, PETS_REPOSITORY } from '../types/interfaces/clients.repository';
import {
  IPetHospitalizationsRepository,
  PET_HOSPITALIZATIONS_REPOSITORY,
} from '../types/interfaces/pet-clinical.repository';
import {
  CreateHospitalizationControlDto,
  CreateHospitalizationExamDto,
  CreateHospitalizationMedicationDto,
  CreateHospitalizationNoteDto,
  CreatePetHospitalizationDto,
  DischargePetHospitalizationDto,
  HospitalizationListItem,
  PetHospitalizationItem,
  UpdateHospitalizationExamDto,
  UpdatePetHospitalizationDto,
} from '../types/dto/pet-hospitalization.dto';
import { HospitalizationDetail } from '../types/dto/clinical.dto';
import { PetDetail, PetResponse } from '../types/dto/Pets.dto';
import { cleanText, comparableDateTime, toClinicalPatient, validateClinicalDate } from './pet-health.utils';

/**
 * Hospitalizaciones: ingreso, edición, estado clínico, alta, controles de signos vitales,
 * medicamentos, notas de evolución y exámenes.
 * Solo puede haber una hospitalización en curso por mascota.
 */
@Injectable()
export class PetHospitalizationsService {
  private readonly logger = new Logger(PetHospitalizationsService.name);

  constructor(
    @Inject(PET_HOSPITALIZATIONS_REPOSITORY) private readonly repository: IPetHospitalizationsRepository,
    @Inject(PETS_REPOSITORY) private readonly petsRepository: IPetsRepository,
  ) {}

  async getHospitalizations(petId: number): Promise<PetHospitalizationItem[]> {
    this.logger.log(`[getHospitalizations] petId: ${petId}`);
    await this.ensurePet(petId);
    return this.repository.getHospitalizations(petId);
  }

  async createHospitalization(petId: number, dto: CreatePetHospitalizationDto): Promise<PetHospitalizationItem> {
    this.logger.log(`[createHospitalization] petId: ${petId}`);
    const deceasedAt = await this.ensurePet(petId);
    if (deceasedAt) throw new BadRequestException('No se puede hospitalizar una mascota fallecida');
    if (await this.repository.hasActiveHospitalization(petId)) {
      throw new ConflictException('La mascota ya tiene una hospitalización en curso');
    }

    const reason = (dto.reason ?? '').trim();
    if (!reason) throw new BadRequestException('El motivo de hospitalización es obligatorio');
    validateClinicalDate(dto.admittedAt, 'La fecha de ingreso', deceasedAt);

    let id: number;
    try {
      id = await this.repository.createHospitalization(petId, {
        admittedAt: dto.admittedAt || null,
        reason,
        diagnosis: cleanText(dto.diagnosis),
        plan: cleanText(dto.plan),
        cage: cleanText(dto.cage),
        diet: cleanText(dto.diet),
        clinicalStatus: dto.clinicalStatus ?? null,
      });
    } catch (err) {
      // uq_pet_hosp_active: otro usuario la hospitalizó al mismo tiempo
      if ((err as { code?: string }).code === '23505') {
        throw new ConflictException('La mascota ya tiene una hospitalización en curso');
      }
      throw err;
    }
    return (await this.repository.getHospitalizationById(petId, id)) as PetHospitalizationItem;
  }

  async updateHospitalization(
    petId: number,
    id: number,
    dto: UpdatePetHospitalizationDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[updateHospitalization] petId: ${petId}, id: ${id}`);
    const deceasedAt = await this.ensurePet(petId);
    const current = await this.getOrFail(petId, id);

    const data: UpdatePetHospitalizationDto = {};
    if (dto.admittedAt !== undefined) {
      if (!dto.admittedAt) throw new BadRequestException('La fecha de ingreso es obligatoria');
      validateClinicalDate(dto.admittedAt, 'La fecha de ingreso', deceasedAt);
      if (current.dischargedAt && comparableDateTime(dto.admittedAt) > current.dischargedAt) {
        throw new BadRequestException('La fecha de ingreso no puede ser posterior al alta');
      }
      data.admittedAt = dto.admittedAt;
    }
    if (dto.reason !== undefined) {
      data.reason = (dto.reason ?? '').trim();
      if (!data.reason) throw new BadRequestException('El motivo de hospitalización es obligatorio');
    }
    if (dto.diagnosis !== undefined) data.diagnosis = cleanText(dto.diagnosis);
    if (dto.plan !== undefined) data.plan = cleanText(dto.plan);
    if (dto.cage !== undefined) data.cage = cleanText(dto.cage);
    if (dto.diet !== undefined) data.diet = cleanText(dto.diet);
    if (dto.clinicalStatus !== undefined) {
      if (current.dischargedAt) throw new ConflictException('La hospitalización ya fue dada de alta');
      data.clinicalStatus = dto.clinicalStatus ?? null;
    }

    await this.repository.updateHospitalization(petId, id, data);
    return (await this.repository.getHospitalizationById(petId, id)) as PetHospitalizationItem;
  }

  async discharge(petId: number, id: number, dto: DischargePetHospitalizationDto): Promise<PetHospitalizationItem> {
    this.logger.log(`[discharge] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    const current = await this.getOrFail(petId, id);
    if (current.dischargedAt) throw new ConflictException('La hospitalización ya fue dada de alta');

    if (dto.dischargedAt) {
      validateClinicalDate(dto.dischargedAt, 'La fecha de alta', null);
      if (comparableDateTime(dto.dischargedAt) < current.admittedAt) {
        throw new BadRequestException('La fecha de alta no puede ser anterior al ingreso');
      }
    }
    await this.repository.discharge(petId, id, {
      dischargedAt: dto.dischargedAt || null,
      dischargeNotes: cleanText(dto.dischargeNotes),
    });
    return (await this.repository.getHospitalizationById(petId, id)) as PetHospitalizationItem;
  }

  async addControl(petId: number, id: number, dto: CreateHospitalizationControlDto): Promise<PetHospitalizationItem> {
    this.logger.log(`[addControl] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    const current = await this.getActiveOrFail(petId, id);
    this.validateEventTime(dto.recordedAt, current.admittedAt, 'La hora del control');

    const notes = cleanText(dto.notes);
    const bloodPressure = cleanText(dto.bloodPressure);
    const vitals = [dto.temperatureC, dto.heartRate, dto.respRate, dto.spo2, dto.glucoseMgDl, bloodPressure];
    if (vitals.every((v) => v == null) && !notes) {
      throw new BadRequestException('Registra al menos un signo vital u observación');
    }
    if (bloodPressure && !/^\d{2,3}\s*\/\s*\d{2,3}$/.test(bloodPressure)) {
      throw new BadRequestException('La presión arterial debe tener el formato sistólica/diastólica (ej. 120/80)');
    }
    await this.repository.addControl(id, {
      recordedAt: dto.recordedAt || null,
      temperatureC: dto.temperatureC ?? null,
      heartRate: dto.heartRate ?? null,
      respRate: dto.respRate ?? null,
      spo2: dto.spo2 ?? null,
      bloodPressure: bloodPressure?.replace(/\s/g, '') ?? null,
      glucoseMgDl: dto.glucoseMgDl ?? null,
      notes,
    });
    return (await this.repository.getHospitalizationById(petId, id)) as PetHospitalizationItem;
  }

  async deleteControl(petId: number, id: number, controlId: number): Promise<PetResponse> {
    this.logger.log(`[deleteControl] petId: ${petId}, id: ${id}, controlId: ${controlId}`);
    await this.ensurePet(petId);
    await this.getActiveOrFail(petId, id);
    if (!(await this.repository.deleteControl(id, controlId))) throw new NotFoundException('El control no existe');
    return { message: 'Control eliminado exitosamente' };
  }

  async addMedication(
    petId: number,
    id: number,
    dto: CreateHospitalizationMedicationDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[addMedication] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    const current = await this.getActiveOrFail(petId, id);
    this.validateEventTime(dto.administeredAt, current.admittedAt, 'La hora de administración');

    const drug = (dto.drug ?? '').trim();
    if (!drug) throw new BadRequestException('El fármaco es obligatorio');
    await this.repository.addMedication(id, {
      drug,
      dose: cleanText(dto.dose),
      route: cleanText(dto.route),
      administeredAt: dto.administeredAt || null,
      status: dto.status ?? 'ADMINISTERED',
      notes: cleanText(dto.notes),
    });
    return (await this.repository.getHospitalizationById(petId, id)) as PetHospitalizationItem;
  }

  async deleteMedication(petId: number, id: number, medicationId: number): Promise<PetResponse> {
    this.logger.log(`[deleteMedication] petId: ${petId}, id: ${id}, medicationId: ${medicationId}`);
    await this.ensurePet(petId);
    await this.getActiveOrFail(petId, id);
    if (!(await this.repository.deleteMedication(id, medicationId))) {
      throw new NotFoundException('El registro de medicamento no existe');
    }
    return { message: 'Medicamento eliminado exitosamente' };
  }

  async addNote(petId: number, id: number, dto: CreateHospitalizationNoteDto): Promise<PetHospitalizationItem> {
    this.logger.log(`[addNote] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    const current = await this.getActiveOrFail(petId, id);
    this.validateEventTime(dto.recordedAt, current.admittedAt, 'La hora de la nota');

    const note = (dto.note ?? '').trim();
    if (!note) throw new BadRequestException('La nota de evolución es obligatoria');
    await this.repository.addNote(id, { note, recordedAt: dto.recordedAt || null });
    return (await this.repository.getHospitalizationById(petId, id)) as PetHospitalizationItem;
  }

  async addExam(petId: number, id: number, dto: CreateHospitalizationExamDto): Promise<PetHospitalizationItem> {
    this.logger.log(`[addExam] petId: ${petId}, id: ${id}`);
    await this.ensurePet(petId);
    await this.getActiveOrFail(petId, id);

    const name = (dto.name ?? '').trim();
    if (!name) throw new BadRequestException('El nombre del examen es obligatorio');
    await this.ensureDocument(petId, dto.documentId);
    await this.repository.addExam(id, {
      name,
      type: dto.type,
      status: dto.status,
      result: cleanText(dto.result),
      documentId: dto.documentId ?? null,
    });
    return (await this.repository.getHospitalizationById(petId, id)) as PetHospitalizationItem;
  }

  /** Los resultados suelen llegar después del alta: se pueden actualizar aunque ya no esté en curso */
  async updateExam(
    petId: number,
    id: number,
    examId: number,
    dto: UpdateHospitalizationExamDto,
  ): Promise<PetHospitalizationItem> {
    this.logger.log(`[updateExam] petId: ${petId}, id: ${id}, examId: ${examId}`);
    await this.ensurePet(petId);
    await this.getOrFail(petId, id);

    const data: UpdateHospitalizationExamDto = {};
    if (dto.name !== undefined) {
      data.name = (dto.name ?? '').trim();
      if (!data.name) throw new BadRequestException('El nombre del examen es obligatorio');
    }
    if (dto.type !== undefined) data.type = dto.type;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.result !== undefined) data.result = cleanText(dto.result);
    if (dto.documentId !== undefined) {
      await this.ensureDocument(petId, dto.documentId);
      data.documentId = dto.documentId ?? null;
    }
    if (!(await this.repository.updateExam(id, examId, data))) throw new NotFoundException('El examen no existe');
    return (await this.repository.getHospitalizationById(petId, id)) as PetHospitalizationItem;
  }

  // ─── Vista global ("Hospitalización" y panel del inicio) ───

  async listHospitalizations(): Promise<HospitalizationListItem[]> {
    this.logger.log('[listHospitalizations]');
    return this.repository.listHospitalizations();
  }

  async getHospitalizationDetail(id: number): Promise<HospitalizationDetail> {
    this.logger.log(`[getHospitalizationDetail] id: ${id}`);
    const petId = await this.repository.getHospitalizationPetId(id);
    if (petId === null) throw new NotFoundException('La hospitalización no existe');
    const pet = await this.getPetOrFail(petId);
    const item = await this.getOrFail(petId, id);
    return { ...item, patient: toClinicalPatient(pet) };
  }

  // ─── Comunes ───

  /** El documento adjunto debe ser de la misma mascota */
  private async ensureDocument(petId: number, documentId: number | null | undefined): Promise<void> {
    if (documentId == null) return;
    if (!(await this.repository.documentBelongsToPet(petId, documentId))) {
      throw new BadRequestException('El documento no pertenece a la mascota');
    }
  }

  private validateEventTime(value: string | null | undefined, admittedAt: string, label: string): void {
    if (!value) return;
    validateClinicalDate(value, label, null);
    if (comparableDateTime(value) < admittedAt) {
      throw new BadRequestException(`${label} no puede ser anterior al ingreso`);
    }
  }

  private async getOrFail(petId: number, id: number): Promise<PetHospitalizationItem> {
    const item = await this.repository.getHospitalizationById(petId, id);
    if (!item) throw new NotFoundException('La hospitalización no existe');
    return item;
  }

  /** Controles y medicamentos solo se registran mientras la hospitalización está en curso */
  private async getActiveOrFail(petId: number, id: number): Promise<PetHospitalizationItem> {
    const item = await this.getOrFail(petId, id);
    if (item.dischargedAt) throw new ConflictException('La hospitalización ya fue dada de alta');
    return item;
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
