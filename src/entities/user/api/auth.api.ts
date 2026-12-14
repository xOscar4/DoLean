import axios from 'axios';

import { apiClient, type TokenPair } from '@/shared/api';
import { endpoints, env } from '@/shared/config';

import type {
  ForgotPasswordInput,
  LoginInput,
  MessageResponseDto,
  RegisterInput,
  RegisterResponseDto,
  ResendVerificationInput,
  ResetPasswordInput,
  VerifyEmailInput,
} from '../model/types';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function loginRequest(input: LoginInput): Promise<TokenPair> {
  const { data } = await apiClient.post<TokenPair>(endpoints.auth.login, input);
  return data;
}

export async function registerRequest(input: RegisterInput): Promise<RegisterResponseDto> {
  const { data } = await apiClient.post<RegisterResponseDto>(endpoints.auth.register, input);
  return data;
}

/** Verifica el correo con el código o con el token del enlace. Devuelve una sesión, igual que el login. */
export async function verifyEmailRequest(input: VerifyEmailInput): Promise<TokenPair> {
  const body =
    'token' in input
      ? { token: input.token.trim() }
      : { email: normalizeEmail(input.email), code: input.code.trim() };
  const { data } = await apiClient.post<TokenPair>(endpoints.auth.verifyEmail, body);
  return data;
}

/** La respuesta es siempre la misma (no revela si la cuenta existe); el backend limita a un envío por minuto. */
export async function resendVerificationRequest(
  input: ResendVerificationInput,
): Promise<MessageResponseDto> {
  const { data } = await apiClient.post<MessageResponseDto>(endpoints.auth.resendVerification, {
    email: normalizeEmail(input.email),
  });
  return data;
}

export async function forgotPasswordRequest(
  input: ForgotPasswordInput,
): Promise<MessageResponseDto> {
  const { data } = await apiClient.post<MessageResponseDto>(
    endpoints.auth.forgotPassword,
    { email: normalizeEmail(input.email) },
  );
  return data;
}

/**
 * `POST /auth/verify-reset-code`: comprueba un código de recuperación **sin consumirlo**.
 * 200 `{valid: true}` si es correcto; 400 `invalid_code` si es incorrecto o venció.
 */
export async function verifyResetCodeRequest(input: {
  email: string;
  code: string;
}): Promise<{ valid: boolean; message: string }> {
  const { data } = await apiClient.post<{ valid: boolean; message: string }>(
    endpoints.auth.verifyResetCode,
    { email: normalizeEmail(input.email), code: input.code.trim() },
  );
  return data;
}

/** `POST /auth/logout-all` (Bearer): revoca todas las sesiones del usuario, en cualquier dispositivo. */
export async function logoutAllRequest(): Promise<void> {
  await apiClient.post(endpoints.auth.logoutAll);
}

export async function resetPasswordRequest(
  input: ResetPasswordInput,
): Promise<MessageResponseDto> {
  const body =
    'token' in input
      ? { token: input.token.trim(), new_password: input.new_password }
      : {
          email: normalizeEmail(input.email),
          code: input.code.trim(),
          new_password: input.new_password,
        };
  const { data } = await apiClient.post<MessageResponseDto>(endpoints.auth.resetPassword, body);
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
