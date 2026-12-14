import { useMutation } from '@tanstack/react-query';

import { normalizeApiError } from '@/shared/api';

import { createCorrection, fetchCorrectionVersions } from '../api';
import {
  removeUnconfirmedCorrection,
  saveCorrectionTracking,
  saveUnconfirmedCorrection,
} from './correction-tracking-store';
import type {
  CorrectionMode,
  CorrectionSettings,
  CorrectionStart,
  CorrectionTracking,
} from './types';

interface CreateCorrectionVariables {
  audioFileId: string;
  analysisId: string;
  mode: CorrectionMode;
  settings: CorrectionSettings;
}

interface CreateCorrectionResult {
  start: CorrectionStart;
  tracking: CorrectionTracking;
}

/**
 * Un error 4xx es un rechazo seguro: el backend valida antes de crear nada.
 * Sin respuesta (red, timeout) o con un 5xx, el servidor pudo haber creado la corrección.
 */
function isRejectedForSure(error: unknown): boolean {
  const status = normalizeApiError(error).status;
  return status !== undefined && status >= 400 && status < 500;
}

/**
 * Solicita la corrección sin poder duplicarla por un fallo de red:
 * 1. Antes del POST guarda un "envío sin confirmar" (cubre también el cierre de la app).
 * 2. Con el 202 lo sustituye por el seguimiento del job.
 * 3. Con un rechazo seguro (4xx) lo borra; en cualquier otro error lo conserva.
 * El backend no ofrece idempotencia ni un listado de correcciones, así que no se reintenta solo.
 */
export function useCreateCorrection() {
  return useMutation({
    mutationFn: async ({
      audioFileId,
      analysisId,
      mode,
      settings,
    }: CreateCorrectionVariables): Promise<CreateCorrectionResult> => {
      const edits = mode.kind === 'manual' ? mode.edits : [];
      const auto = mode.kind === 'auto' ? mode.auto : undefined;

      await saveUnconfirmedCorrection({
        analysisId,
        audioFileId,
        sentAt: new Date().toISOString(),
        edits,
        auto,
      });

      let start: CorrectionStart;
      try {
        start = await createCorrection(audioFileId, { analysisId, mode, settings });
      } catch (error) {
        if (isRejectedForSure(error)) {
          await removeUnconfirmedCorrection(analysisId);
        }
        throw error;
      }

      const tracking: CorrectionTracking = {
        analysisId,
        audioFileId,
        correctionRequestId: start.correctionRequestId,
        jobId: start.jobId,
        createdAt: new Date().toISOString(),
        edits: edits.length > 0 ? edits : undefined,
        auto,
        workerWakeUrl: start.workerWakeUrl ?? undefined,
      };

      await saveCorrectionTracking(tracking);
      await removeUnconfirmedCorrection(analysisId);
      return { start, tracking };
    },
  });
}

/** Margen por posible desfase entre el reloj del teléfono y el del servidor. */
const CLOCK_SKEW_MS = 2 * 60_000;

/**
 * Comprueba si existe una versión creada después de un envío sin confirmar.
 * `true` significa que el servidor sí procesó una corrección; `false` no descarta
 * que la recibiera y siga pendiente o haya fallado (sin su ID no se puede consultar).
 */
export function useCheckUnconfirmedCorrection() {
  return useMutation({
    mutationFn: async ({ audioFileId, sentAt }: { audioFileId: string; sentAt: string }) => {
      const versions = await fetchCorrectionVersions(audioFileId);
      const since = Date.parse(sentAt) - CLOCK_SKEW_MS;
      return versions.some((version) => Date.parse(version.createdAt) >= since);
    },
  });
}
