import { apiClient } from '@/shared/api';
import { endpoints } from '@/shared/config';

import type {
  ChangePasswordInput,
  Profile,
  ProfileDto,
  StorageUsage,
  StorageUsageDto,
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

/** `GET /users/me/storage`: espacio usado por audios originales y versiones frente a la cuota. */
export async function fetchStorageUsage(signal?: AbortSignal): Promise<StorageUsage> {
  const { data } = await apiClient.get<StorageUsageDto>(endpoints.users.storage, { signal });
  return {
    usedBytes: data.used_bytes,
    quotaBytes: data.quota_bytes,
    availableBytes: data.available_bytes,
    percent: data.percent,
    audioFiles: data.audio_files,
    versions: data.versions,
  };
}

/** El backend responde 204 y revoca todos los refresh tokens del usuario. */
export async function changePassword(input: ChangePasswordInput): Promise<void> {
  await apiClient.put(endpoints.users.password, {
    current_password: input.currentPassword,
    new_password: input.newPassword,
  });
}
