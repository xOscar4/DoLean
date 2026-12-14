export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthUser {
  id?: string;
  email: string;
  role?: string;
  isActive?: boolean;
  createdAt?: string;
}

export interface UserSummaryDto {
  id: string;
  email: string;
  role: string;
  is_active: boolean;
  email_verified?: boolean;
  created_at: string;
}

/** Respuesta de POST /auth/register: indica si hay que verificar el correo antes del login. */
export interface RegisterResponseDto extends UserSummaryDto {
  verification_required: boolean;
  message: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  email: string;
  password: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResendVerificationInput {
  email: string;
}

/** POST /auth/verify-email acepta el código de 6 dígitos (con el correo) o el token del enlace. */
export type VerifyEmailInput = { email: string; code: string } | { token: string };

/** POST /auth/reset-password acepta el correo con el código de 6 dígitos o el token del enlace. */
export type ResetPasswordInput =
  | { email: string; code: string; new_password: string }
  | { token: string; new_password: string };

export interface MessageResponseDto {
  message: string;
}

export interface AuthContextValue {
  status: AuthStatus;
  isAuthenticated: boolean;
  user: AuthUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<RegisterResponseDto>;
  verifyEmail: (input: VerifyEmailInput) => Promise<void>;
  signOut: () => Promise<void>;
  /** Revoca todas las sesiones (todos los dispositivos) y después cierra la local. Lanza si el servidor falla. */
  signOutEverywhere: () => Promise<void>;
}
