import { Directory, File, Paths } from 'expo-file-system';

import { env } from '@/shared/config';

import { getAccessToken, getTokens } from './auth-tokens';
import { AppError } from './errors';
import { refreshSession } from './session-manager';

const DEFAULT_DOWNLOAD_ERROR =
  'No pudimos descargar la grabación. Revisa tu conexión e inténtalo de nuevo.';

async function getDownloadHeaders(): Promise<Record<string, string>> {
  const tokens = await getTokens();

  if (!tokens) {
    return {};
  }

  if (tokens.expiresAt <= Date.now() + 30_000) {
    await refreshSession();
  }

  const accessToken = await getAccessToken();
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
}

/**
 * Descarga un archivo protegido por JWT a la caché local y devuelve su URI.
 * `path` es relativo a la URL base de la API (por ejemplo, `endpoints.audioFiles.download(id)`)
 * y `fileName` debe venir ya saneado y ser único. Si el archivo ya está en caché, se reutiliza.
 * `errorMessage` permite adaptar el texto del error al recurso descargado.
 */
export async function downloadProtectedFile(
  path: string,
  fileName: string,
  errorMessage: string = DEFAULT_DOWNLOAD_ERROR,
): Promise<string> {
  const directory = new Directory(Paths.cache, 'dolean-audio');

  try {
    directory.create({ idempotent: true, intermediates: true });
  } catch {
    // Si ya existe, create con idempotent no debería fallar; continuamos igualmente.
  }

  const destination = new File(directory, fileName);

  if (destination.exists) {
    return destination.uri;
  }

  try {
    const headers = await getDownloadHeaders();
    const file = await File.downloadFileAsync(`${env.apiBaseUrl}${path}`, destination, {
      headers,
      idempotent: true,
    });

    return file.uri;
  } catch {
    throw new AppError(errorMessage, { code: 'audio_download_failed' });
  }
}
