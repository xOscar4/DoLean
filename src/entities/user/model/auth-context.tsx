import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  buildTokenBundle,
  clearTokens,
  getTokens,
  refreshSession,
  setTokens,
  type TokenPair,
} from '@/shared/api';
import {
  beginSession,
  endSession,
  getSessionEpoch,
  isSessionActive,
  onSessionExpired,
} from '@/shared/lib';

import {
  fetchProfile,
  loginRequest,
  logoutAllRequest,
  logoutRequest,
  registerRequest,
  verifyEmailRequest,
} from '../api';
import { getStoredUser, removeStoredUser, saveStoredUser } from './user-snapshot';
import type { AuthContextValue, AuthStatus, AuthUser, VerifyEmailInput } from './types';

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const tokens = await getTokens();

      if (!tokens) {
        await Promise.allSettled([removeStoredUser(), endSession()]);
        if (active) {
          setUser(null);
          setStatus('unauthenticated');
        }
        return;
      }

      const needsRefresh = tokens.expiresAt <= Date.now() + 30_000;
      let sessionUsable = true;

      if (needsRefresh) {
        const refreshed = await refreshSession();
        if (!refreshed) {
          const remaining = await getTokens();
          sessionUsable = Boolean(remaining);
        }
      }

      if (!active) {
        return;
      }

      if (!sessionUsable) {
        await Promise.allSettled([removeStoredUser(), endSession()]);
        setUser(null);
        setStatus('unauthenticated');
        return;
      }

      const storedUser = await getStoredUser();
      if (!active) {
        return;
      }

      beginSession();
      setUser(storedUser ?? { email: '' });
      setStatus('authenticated');

      // Actualiza la identidad desde GET /users/me sin bloquear el arranque: si el
      // backend tarda (por ejemplo, un servidor que despierta) se usa la copia local.
      const epoch = getSessionEpoch();
      try {
        const profile = await fetchProfile();
        if (!active || !isSessionActive() || epoch !== getSessionEpoch()) {
          return;
        }
        const refreshedUser: AuthUser = {
          id: profile.userId,
          email: profile.email,
          role: profile.role,
          isActive: profile.isActive,
          createdAt: storedUser?.createdAt,
        };
        setUser(refreshedUser);
        await saveStoredUser(refreshedUser);
        // Si la sesión terminó mientras se guardaba, no debe quedar el resumen en disco.
        if (epoch !== getSessionEpoch()) {
          await removeStoredUser();
        }
      } catch {
        // Sin conexión: se conserva el resumen guardado del usuario.
      }
    };

    restoreSession().catch(async () => {
      await Promise.allSettled([removeStoredUser(), endSession()]);
      if (active) {
        setUser(null);
        setStatus('unauthenticated');
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return onSessionExpired(() => {
      queryClient.clear();
      setUser(null);
      setStatus('unauthenticated');
      void Promise.allSettled([endSession(), clearTokens(), removeStoredUser()]);
    });
  }, [queryClient]);

  /**
   * Abre la sesión con un par de tokens recién emitido (login o verificación del correo):
   * guarda los tokens en SecureStore y el resumen del usuario, y marca la sesión como activa.
   */
  const startSession = useCallback(async (tokens: TokenPair, email: string) => {
    beginSession();
    await setTokens(buildTokenBundle(tokens));

    let nextUser: AuthUser = { email: email.trim().toLowerCase() };
    if (!nextUser.email) {
      // La verificación por enlace no incluye el correo: se obtiene del perfil.
      try {
        const profile = await fetchProfile();
        nextUser = {
          id: profile.userId,
          email: profile.email,
          role: profile.role,
          isActive: profile.isActive,
        };
      } catch {
        // Sin perfil se continúa: la restauración de la sesión lo actualizará más tarde.
      }
    }
    await saveStoredUser(nextUser);

    if (mounted.current) {
      setUser(nextUser);
      setStatus('authenticated');
    }
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const tokens = await loginRequest({ email, password });
      await startSession(tokens, email);
    },
    [startSession],
  );

  const signUp = useCallback(async (email: string, password: string) => {
    // El registro solo crea la cuenta y no guarda tokens. Si el backend exige verificar el
    // correo (verification_required), la sesión se abre después, al verificar el código.
    const summary = await registerRequest({ email, password });
    return summary;
  }, []);

  const verifyEmail = useCallback(
    async (input: VerifyEmailInput) => {
      // El backend devuelve una sesión al verificar el correo, igual que el login.
      const tokens = await verifyEmailRequest(input);
      await startSession(tokens, 'email' in input ? input.email : '');
    },
    [startSession],
  );

  const signOut = useCallback(async () => {
    const tokens = await getTokens();

    queryClient.clear();
    setUser(null);
    setStatus('unauthenticated');

    await Promise.allSettled([endSession(), clearTokens(), removeStoredUser()]);

    if (tokens?.refreshToken) {
      try {
        await logoutRequest(tokens.refreshToken);
      } catch {
        // Local cleanup already completed; a failed logout must not block the user.
      }
    }
  }, [queryClient]);

  const signOutEverywhere = useCallback(async () => {
    // Primero el servidor (necesita el access token vigente). Si falla, se lanza el error y la
    // sesión local sigue abierta: así el usuario sabe que las otras sesiones no se cerraron.
    await logoutAllRequest();
    await signOut();
  }, [signOut]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      isAuthenticated: status === 'authenticated',
      user,
      signIn,
      signUp,
      verifyEmail,
      signOut,
      signOutEverywhere,
    }),
    [signIn, signOut, signOutEverywhere, signUp, status, user, verifyEmail],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }

  return context;
}
