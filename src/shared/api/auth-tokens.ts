import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { storageKeys } from '@/shared/config';

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  expires_in: number;
}

export interface AuthTokenBundle {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

let memoryTokens: AuthTokenBundle | null | undefined;

function isTokenBundle(value: unknown): value is AuthTokenBundle {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<AuthTokenBundle>;
  return (
    typeof candidate.accessToken === 'string' &&
    candidate.accessToken.length > 0 &&
    typeof candidate.refreshToken === 'string' &&
    candidate.refreshToken.length > 0 &&
    typeof candidate.expiresAt === 'number'
  );
}

async function readRaw(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(storageKeys.authTokens);
  }

  return SecureStore.getItemAsync(storageKeys.authTokens);
}

async function writeRaw(value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(storageKeys.authTokens, value);
    return;
  }

  await SecureStore.setItemAsync(storageKeys.authTokens, value);
}

async function deleteRaw(): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(storageKeys.authTokens);
    return;
  }

  await SecureStore.deleteItemAsync(storageKeys.authTokens);
}

export function buildTokenBundle(pair: TokenPair): AuthTokenBundle {
  return {
    accessToken: pair.access_token,
    refreshToken: pair.refresh_token,
    expiresAt: Date.now() + pair.expires_in * 1_000,
  };
}

export async function getTokens(): Promise<AuthTokenBundle | null> {
  if (memoryTokens !== undefined) {
    return memoryTokens;
  }

  try {
    const raw = await readRaw();
    if (!raw) {
      memoryTokens = null;
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isTokenBundle(parsed)) {
      await deleteRaw();
      memoryTokens = null;
      return null;
    }

    memoryTokens = parsed;
    return parsed;
  } catch {
    memoryTokens = null;
    return null;
  }
}

export async function setTokens(tokens: AuthTokenBundle): Promise<void> {
  memoryTokens = tokens;

  try {
    await writeRaw(JSON.stringify(tokens));
  } catch {
    // The in-memory copy keeps the current session usable.
  }
}

export async function clearTokens(): Promise<void> {
  memoryTokens = null;

  try {
    await deleteRaw();
  } catch {
    // Best-effort cleanup.
  }
}

export async function getAccessToken(): Promise<string | null> {
  const tokens = await getTokens();
  return tokens?.accessToken ?? null;
}
