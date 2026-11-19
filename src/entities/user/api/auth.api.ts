import axios from 'axios';

import { apiClient, type TokenPair } from '@/shared/api';
import { endpoints, env } from '@/shared/config';

import type {
  ForgotPasswordInput,
  LoginInput,
  MessageResponseDto,
  RegisterInput,
  ResetPasswordInput,
  UserSummaryDto,
} from '../model/types';

export async function loginRequest(input: LoginInput): Promise<TokenPair> {
  const { data } = await apiClient.post<TokenPair>(endpoints.auth.login, input);
  return data;
}

export async function registerRequest(input: RegisterInput): Promise<UserSummaryDto> {
  const { data } = await apiClient.post<UserSummaryDto>(endpoints.auth.register, input);
  return data;
}

export async function forgotPasswordRequest(
  input: ForgotPasswordInput,
): Promise<MessageResponseDto> {
  const { data } = await apiClient.post<MessageResponseDto>(
    endpoints.auth.forgotPassword,
    { email: input.email.trim().toLowerCase() },
  );
  return data;
}

export async function resetPasswordRequest(
  input: ResetPasswordInput,
): Promise<MessageResponseDto> {
  const { data } = await apiClient.post<MessageResponseDto>(
    endpoints.auth.resetPassword,
    {
      token: input.token.trim(),
      new_password: input.new_password,
    },
  );
  return data;
}

export async function logoutRequest(refreshToken: string): Promise<void> {
  await axios.post(
    `${env.apiBaseUrl}${endpoints.auth.logout}`,
    { refresh_token: refreshToken },
    {
      timeout: env.apiTimeoutMs,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    },
  );
}
