import { apiClient } from '@/shared/api';
import { endpoints } from '@/shared/config';
import type { ChangePasswordInput, UpdateProfileInput, UserProfileDto } from '../model/types';
export async function fetchCurrentUser(): Promise<UserProfileDto> { const { data } = await apiClient.get<UserProfileDto>(endpoints.users.me); return data; }
export async function updateCurrentUser(input: UpdateProfileInput): Promise<UserProfileDto> { const { data } = await apiClient.patch<UserProfileDto>(endpoints.users.me, input); return data; }
export async function changePassword(input: ChangePasswordInput): Promise<void> { await apiClient.put(endpoints.users.password, input); }
