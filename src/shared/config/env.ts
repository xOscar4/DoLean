import { Platform } from 'react-native';

const API_PREFIX = '/api/v1';

const platformFallback =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:8000/api/v1'
    : 'http://localhost:8000/api/v1';

const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

/**
 * Devuelve la URL base con exactamente un sufijo /api/v1 y sin barra final.
 * Acepta tanto "https://dominio" como "https://dominio/api/v1" (o con /api/v1 repetido).
 */
export function normalizeApiBaseUrl(url: string): string {
  let base = url.trim().replace(/\/+$/, '');
  while (base.toLowerCase().endsWith(API_PREFIX)) {
    base = base.slice(0, -API_PREFIX.length).replace(/\/+$/, '');
  }
  return `${base}${API_PREFIX}`;
}

if (!configuredUrl && !__DEV__) {
  console.warn('EXPO_PUBLIC_API_URL no está definido: la app usará una URL local.');
}

export const env = {
  apiBaseUrl: normalizeApiBaseUrl(configuredUrl && configuredUrl.length > 0 ? configuredUrl : platformFallback),
  apiTimeoutMs: 20_000,
} as const;
