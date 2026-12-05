import { BranchItem, BranchUserItem } from '../dto/users.dto';

export const BRANCHES_REPOSITORY = 'BRANCHES_REPOSITORY';

export interface IBranchesRepository {
  getBranches(): Promise<BranchItem[]>;
  createBranch(name: string, address: string | null, phone: string | null): Promise<number>;
  updateBranch(branchId: number, name: string | null, address: string | null, phone: string | null, active: boolean | null): Promise<void>;
  setMainBranch(branchId: number): Promise<void>;

  getBranchUsers(branchId: number): Promise<BranchUserItem[]>;
  updateBranchUser(branchId: number, userId: number, active: boolean | null, blocked: boolean | null): Promise<void>;
  addUserToBranch(branchId: number, userId: number): Promise<void>;
  removeUserFromBranch(branchId: number, userId: number): Promise<void>;
}
