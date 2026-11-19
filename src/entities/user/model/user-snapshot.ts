import { storageKeys } from '@/shared/config';
import { getJson, removeStoredValue, setJson } from '@/shared/lib';

import type { AuthUser, UserSummaryDto } from './types';

export async function getStoredUser(): Promise<AuthUser | null> {
  return getJson<AuthUser>(storageKeys.userSnapshot);
}

export async function saveStoredUser(user: AuthUser): Promise<void> {
  await setJson(storageKeys.userSnapshot, user);
}

export async function removeStoredUser(): Promise<void> {
  await removeStoredValue(storageKeys.userSnapshot);
}

export function mapUserSummary(dto: UserSummaryDto): AuthUser {
  return {
    id: dto.id,
    email: dto.email,
    role: dto.role,
    isActive: dto.is_active,
    createdAt: dto.created_at,
  };
}
