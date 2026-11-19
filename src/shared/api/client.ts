import { create, type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { endpoints, env } from '@/shared/config';

import { getAccessToken } from './auth-tokens';
import { normalizeApiError } from './errors';
import { refreshSession } from './session-manager';

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const authPaths = Object.values(endpoints.auth);

function isAuthRequest(url?: string): boolean {
  if (!url) {
    return false;
  }

  return authPaths.some((path) => url.includes(path));
}

export const apiClient = create({
  baseURL: env.apiBaseUrl,
  timeout: env.apiTimeoutMs,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();

  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry && !isAuthRequest(original.url)) {
      original._retry = true;

      const refreshed = await refreshSession();
      const token = await getAccessToken();

      if (refreshed && token) {
        original.headers.set('Authorization', `Bearer ${token}`);
        return apiClient(original);
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);
