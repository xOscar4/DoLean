import { Platform } from 'react-native';

import { apiClient, downloadProtectedFile } from '@/shared/api';
import { endpoints } from '@/shared/config';

import type {
  CorrectionStart,
  CorrectionStartDto,
  CorrectionVersion,
  CorrectionVersionDto,
  CreateCorrectionInput,
  CreateCorrectionRequestDto,
} from '../model/types';
import { parseWorkerWakeUrl } from '../model/worker-wake-url';

function toRequestDto(input: CreateCorrectionInput): CreateCorrectionRequestDto {
  const { mode, settings } = input;
  const common = {
    analysis_id: input.analysisId,
    strength: settings.strength,
    transition_ms: settings.transitionMs,
    retune_speed_ms: settings.retuneSpeedMs,
    humanize: settings.humanize,
    output_format: 'wav' as const,
  };

  if (mode.kind === 'auto') {
    return {
      ...common,
      auto: {
        scale: mode.auto.scale,
        ...(mode.auto.scale === 'custom' ? { tonic: mode.auto.tonic, mode: mode.auto.mode } : {}),
        min_shift_cents: mode.auto.minShiftCents,
      },
    };
  }

  return {
    ...common,
    edits: mode.edits.map((edit) => ({
      note_id: edit.noteId,
      target_midi: edit.targetMidi,
    })),
  };
}

function mapCorrectionStart(dto: CorrectionStartDto): CorrectionStart {
  return {
    correctionRequestId: dto.correction_request_id,
    jobId: dto.job_id,
    status: dto.status,
    statusUrl: dto.status_url,
    workerWakeUrl: parseWorkerWakeUrl(dto.worker_wake_url),
  };
}

function mapVersion(dto: CorrectionVersionDto): CorrectionVersion {
  return {
    id: dto.id,
    sourceAudioFileId: dto.source_audio_file_id,
    correctionRequestId: dto.correction_request_id,
    contentType: dto.content_type,
    sizeBytes: dto.size_bytes,
    createdAt: dto.created_at,
  };
}

/** `POST /audio-files/{id}/corrections` → 202 con el job que se debe seguir. */
export async function createCorrection(
  audioFileId: string,
  input: CreateCorrectionInput,
): Promise<CorrectionStart> {
  const { data } = await apiClient.post<CorrectionStartDto>(
    endpoints.corrections.create(audioFileId),
    toRequestDto(input),
  );

  return mapCorrectionStart(data);
}

/**
 * GET a `worker_wake_url`. En el plan gratuito de Render el worker de correcciones se
 * suspende y solo despierta con tráfico HTTP externo, por eso el backend pide al cliente
 * consultarla mientras el trabajo esté pendiente. Se usa `fetch` y no `apiClient` para no
 * enviar el token de acceso a otro servidor. Mientras el servicio arranca, Render puede
 * responder 502/503: el resultado solo informa si ya contestó.
 */
export async function wakeWorker(url: string, signal?: AbortSignal): Promise<boolean> {
  const response = await fetch(url, {
    method: 'GET',
    signal,
    // En la web, el worker no envía cabeceras CORS: basta con que la petición llegue.
    ...(Platform.OS === 'web' ? { mode: 'no-cors' as const } : {}),
  });
  return response.ok || response.type === 'opaque';
}

/** `GET /audio-files/{id}/versions`: única huella consultable de una corrección procesada. */
export async function fetchCorrectionVersions(audioFileId: string): Promise<CorrectionVersion[]> {
  const { data } = await apiClient.get<CorrectionVersionDto[]>(
    endpoints.corrections.versions(audioFileId),
    { params: { limit: 100 } },
  );

  return Array.isArray(data) ? data.map(mapVersion) : [];
}

/**
 * Descarga la versión corregida (WAV) a la caché local. El endpoint exige Bearer y
 * propietario, igual que el original; el nombre en caché es único por versión.
 */
export async function downloadVersionFile(version: CorrectionVersion): Promise<string> {
  return downloadProtectedFile(
    endpoints.versions.download(version.id),
    `version-${version.id}.wav`,
    'No pudimos descargar la versión corregida. Revisa tu conexión e inténtalo de nuevo.',
  );
}
