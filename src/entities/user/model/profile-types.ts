/** Respuesta de `GET /users/me` y `PATCH /users/me` (snake_case del backend). */
export interface ProfileDto {
  id: string;
  user_id: string;
  email: string;
  role: string;
  is_active: boolean;
  display_name: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  userId: string;
  email: string;
  role: string;
  isActive: boolean;
  displayName: string | null;
  bio: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `null` borra el valor en el backend. */
export interface UpdateProfileInput {
  displayName: string | null;
  bio: string | null;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

/** Respuesta de `GET /users/me/storage`. */
export interface StorageUsageDto {
  used_bytes: number;
  quota_bytes: number;
  available_bytes: number;
  /** 0–100. */
  percent: number;
  audio_files: number;
  versions: number;
}

export interface StorageUsage {
  usedBytes: number;
  quotaBytes: number;
  availableBytes: number;
  /** 0–100. */
  percent: number;
  audioFiles: number;
  versions: number;
}
