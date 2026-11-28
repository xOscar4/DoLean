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
} from '@/shared/api';
import { beginSession, endSession, onSessionExpired } from '@/shared/lib';

import { fetchCurrentUser, loginRequest, logoutRequest, registerRequest } from '../api';
import { getStoredUser, removeStoredUser, saveStoredUser } from './user-snapshot';
import type { AuthContextValue, AuthStatus, AuthUser } from './types';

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

      let storedUser = await getStoredUser();
      try {
        const remoteUser = await fetchCurrentUser();
        storedUser = { id: remoteUser.id, email: remoteUser.email, role: remoteUser.role, isActive: remoteUser.is_active, createdAt: remoteUser.created_at };
        await saveStoredUser(storedUser);
      } catch { /* Cached identity is acceptable during transient outages. */ }
      if (!active) {
        return;
      }

      beginSession();
      setUser(storedUser ?? { email: '' });
      setStatus('authenticated');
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

  const signIn = useCallback(async (email: string, password: string) => {
    const tokens = await loginRequest({ email, password });
    beginSession();
    await setTokens(buildTokenBundle(tokens));

    const nextUser: AuthUser = { email: email.trim().toLowerCase() };
    await saveStoredUser(nextUser);

    if (mounted.current) {
      setUser(nextUser);
      setStatus('authenticated');
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    // SB-001: El registro solo crea la cuenta en el backend.
    // No se inicia sesión automáticamente ni se guardan tokens.
    // El usuario debe iniciar sesión manualmente con sus credenciales.
    const summary = await registerRequest({ email, password });
    return summary;
  }, []);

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

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      isAuthenticated: status === 'authenticated',
      user,
      signIn,
      signUp,
      signOut,
    }),
    [signIn, signOut, signUp, status, user],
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
