import { PageAccessRow, AccessActionRow, ProfileWithAccess, UserProfileInfo } from '../dto/users.dto';

export const PROFILES_REPOSITORY = 'PROFILES_REPOSITORY';

export interface IProfilesRepository {
  getPageAccessRows(): Promise<PageAccessRow[]>;
  getAccessActions(): Promise<AccessActionRow[]>;
  getProfilesWithAccess(): Promise<ProfileWithAccess[]>;
  createProfile(name: string, description: string, accessKeys: string[], dtoBranchId: number | null | undefined): Promise<void>;
  updateProfile(profileId: number, name: string, description: string, accessKeys: string[]): Promise<void>;
  deleteProfile(profileId: number): Promise<void>;
  getUserProfiles(userId: number): Promise<UserProfileInfo[]>;
  assignProfilesToUser(userId: number, profileIds: number[]): Promise<void>;
}
