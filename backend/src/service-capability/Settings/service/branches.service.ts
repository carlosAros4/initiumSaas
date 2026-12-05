import { Inject, Injectable, Logger, BadRequestException } from '@nestjs/common';
import { IBranchesRepository, BRANCHES_REPOSITORY } from '../types/interfaces/branches.repository';
import { BranchItem, CreateBranchDto, UpdateBranchDto, BranchUserItem, UpdateBranchUserDto, BranchResponse } from '../types/dto/users.dto';

@Injectable()
export class BranchesService {
  private readonly logger = new Logger(BranchesService.name);

  constructor(
    @Inject(BRANCHES_REPOSITORY) private readonly repository: IBranchesRepository,
  ) {}

  async getBranches(): Promise<BranchItem[]> {
    this.logger.log('[getBranches] Obteniendo sucursales');
    return this.repository.getBranches();
  }

  async createBranch(dto: CreateBranchDto): Promise<BranchResponse> {
    this.logger.log(`[createBranch] Creando sucursal: ${dto.name}`);

    if (!dto.name || dto.name.trim().length < 2) {
      throw new BadRequestException('El nombre de la sucursal debe tener al menos 2 caracteres');
    }

    await this.repository.createBranch(dto.name.trim(), dto.address?.trim() || null, dto.phone?.trim() || null);
    return { message: 'Sucursal creada exitosamente' };
  }

  async updateBranch(branchId: number, dto: UpdateBranchDto): Promise<BranchResponse> {
    this.logger.log(`[updateBranch] Editando sucursal ${branchId}`);

    if (dto.name !== undefined && dto.name.trim().length < 2) {
      throw new BadRequestException('El nombre de la sucursal debe tener al menos 2 caracteres');
    }

    await this.repository.updateBranch(
      branchId,
      dto.name?.trim() || null,
      dto.address !== undefined ? (dto.address?.trim() || null) : null,
      dto.phone !== undefined ? (dto.phone?.trim() || null) : null,
      dto.active !== undefined ? dto.active : null,
    );
    return { message: 'Sucursal actualizada exitosamente' };
  }

  async getBranchUsers(branchId: number): Promise<BranchUserItem[]> {
    this.logger.log(`[getBranchUsers] Obteniendo usuarios de sucursal ${branchId}`);
    return this.repository.getBranchUsers(branchId);
  }

  async updateBranchUser(branchId: number, userId: number, dto: UpdateBranchUserDto): Promise<BranchResponse> {
    this.logger.log(`[updateBranchUser] Actualizando usuario ${userId} en sucursal ${branchId}`);

    await this.repository.updateBranchUser(
      branchId,
      userId,
      dto.active !== undefined ? dto.active : null,
      dto.blocked !== undefined ? dto.blocked : null,
    );
    return { message: 'Usuario actualizado en la sucursal' };
  }

  async addUserToBranch(branchId: number, userId: number): Promise<BranchResponse> {
    this.logger.log(`[addUserToBranch] Agregando usuario ${userId} a sucursal ${branchId}`);
    await this.repository.addUserToBranch(branchId, userId);
    return { message: 'Usuario agregado a la sucursal' };
  }

  async setMainBranch(branchId: number): Promise<BranchResponse> {
    this.logger.log(`[setMainBranch] Cambiando sede principal a ${branchId}`);
    await this.repository.setMainBranch(branchId);
    return { message: 'Sede principal actualizada' };
  }

  async removeUserFromBranch(branchId: number, userId: number): Promise<BranchResponse> {
    this.logger.log(`[removeUserFromBranch] Eliminando usuario ${userId} de sucursal ${branchId}`);
    await this.repository.removeUserFromBranch(branchId, userId);
    return { message: 'Usuario eliminado de la sucursal' };
  }
}
