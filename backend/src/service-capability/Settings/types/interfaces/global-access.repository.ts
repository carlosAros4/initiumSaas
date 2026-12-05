import { GlobalPageAccess, GlobalAccessUser } from '../dto/users.dto';

export const GLOBAL_ACCESS_REPOSITORY = 'GLOBAL_ACCESS_REPOSITORY';

export interface IGlobalAccessRepository {
  getGlobalPagesWithRules(): Promise<GlobalPageAccess[]>;
  getGlobalAccessUsers(): Promise<GlobalAccessUser[]>;
  getUserGlobalAccess(userId: number): Promise<string[]>;
  assignGlobalAccessToUser(userId: number, accessKeys: string[]): Promise<void>;
}
