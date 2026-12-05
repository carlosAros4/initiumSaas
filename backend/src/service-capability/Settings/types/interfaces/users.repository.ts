import { UserWithProfiles, UserSearchResult } from '../dto/users.dto';

export const USERS_REPOSITORY = 'USERS_REPOSITORY';

export interface IUsersRepository {
  getUsersWithProfiles(): Promise<UserWithProfiles[]>;
  searchUsersNotInCompany(query: string): Promise<UserSearchResult[]>;
  addUserToCompany(userId: number): Promise<void>;
  findUserByRut(rut: string, dv: string): Promise<UserSearchResult | null>;
  isUserInCompany(userId: number): Promise<boolean>;
  createUserAndAddToCompany(firstName: string, lastName: string, rut: string, dv: string, email: string, gender: string): Promise<void>;
}
