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
  created_at: string;
}
export interface UserProfileDto extends UserSummaryDto { full_name?: string | null; }
export interface UpdateProfileInput { email?: string; full_name?: string; }
export interface ChangePasswordInput { current_password: string; new_password: string; }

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

export interface ResetPasswordInput {
  token: string;
  new_password: string;
}

export interface MessageResponseDto {
  message: string;
}

export interface AuthContextValue {
  status: AuthStatus;
  isAuthenticated: boolean;
  user: AuthUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<UserSummaryDto>;
  signOut: () => Promise<void>;
}
