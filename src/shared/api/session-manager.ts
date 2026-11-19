import axios, { isAxiosError } from 'axios';

import { endpoints, env } from '@/shared/config';
import { emitSessionExpired } from '@/shared/lib';

import { buildTokenBundle, clearTokens, getTokens, setTokens, type TokenPair } from './auth-tokens';

let inFlightRefresh: Promise<boolean> | null = null;

async function performRefresh(): Promise<boolean> {
  const current = await getTokens();

  if (!current) {
    emitSessionExpired();
    return false;
  }

  try {
    const { data } = await axios.post<TokenPair>(
      `${env.apiBaseUrl}${endpoints.auth.refresh}`,
      { refresh_token: current.refreshToken },
      {
        timeout: env.apiTimeoutMs,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      },
    );

    if (!data?.access_token || !data?.refresh_token) {
      throw new Error('Unexpected refresh token response');
    }

    await setTokens(buildTokenBundle(data));
    return true;
  } catch (error) {
    if (isAxiosError(error) && !error.response) {
      // A connectivity problem is not proof that the session is invalid.
      return false;
    }

    await clearTokens();
    emitSessionExpired();
    return false;
  }
}

export function refreshSession(): Promise<boolean> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = performRefresh().finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
}
