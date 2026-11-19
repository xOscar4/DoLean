import { Platform } from 'react-native';

const platformFallback =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:8000/api/v1'
    : 'http://localhost:8000/api/v1';

const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const env = {
  apiBaseUrl: (configuredUrl && configuredUrl.length > 0 ? configuredUrl : platformFallback).replace(/\/+$/, ''),
  apiTimeoutMs: 20_000,
} as const;
