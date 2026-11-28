import { apiClient } from '@/shared/api';
import { endpoints } from '@/shared/config';
<<<<<<< HEAD
import type { ChangePasswordInput, UpdateProfileInput, UserProfileDto } from '../model/types';
export async function fetchCurrentUser(): Promise<UserProfileDto> { const { data } = await apiClient.get<UserProfileDto>(endpoints.users.me); return data; }
export async function updateCurrentUser(input: UpdateProfileInput): Promise<UserProfileDto> { const { data } = await apiClient.patch<UserProfileDto>(endpoints.users.me, input); return data; }
export async function changePassword(input: ChangePasswordInput): Promise<void> { await apiClient.put(endpoints.users.password, input); }
=======

import type {
  ChangePasswordInput,
  Profile,
  ProfileDto,
  UpdateProfileInput,
} from '../model/profile-types';

function mapProfile(dto: ProfileDto): Profile {
  return {
    id: dto.id,
    userId: dto.user_id,
    email: dto.email,
    role: dto.role,
    isActive: dto.is_active,
    displayName: dto.display_name,
    bio: dto.bio,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export async function fetchProfile(signal?: AbortSignal): Promise<Profile> {
  const { data } = await apiClient.get<ProfileDto>(endpoints.users.me, { signal });
  return mapProfile(data);
}

export async function updateProfile(input: UpdateProfileInput): Promise<Profile> {
  const { data } = await apiClient.patch<ProfileDto>(endpoints.users.me, {
    display_name: input.displayName,
    bio: input.bio,
  });

  return mapProfile(data);
}

/** El backend responde 204 y revoca todos los refresh tokens del usuario. */
export async function changePassword(input: ChangePasswordInput): Promise<void> {
  await apiClient.put(endpoints.users.password, {
    current_password: input.currentPassword,
    new_password: input.newPassword,
  });
}
>>>>>>> dd79f23cf7be83344473c9880e3cf5ea0c932fa1
