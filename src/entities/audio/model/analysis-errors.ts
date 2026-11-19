import { normalizeApiError } from '@/shared/api';

/**
 * Mensaje para un fallo al iniciar un análisis. El backend responde 409 cuando
 * ya hay un análisis activo para la misma grabación, así que ese caso merece un
 * texto específico en vez del mensaje genérico de conflicto.
 */
export function getStartAnalysisErrorMessage(error: unknown): string {
  const normalized = normalizeApiError(error);

  if (normalized.status === 409) {
    return 'Ya hay un análisis en curso para esta grabación. Espera a que termine y vuelve a intentarlo.';
  }

  return normalized.message;
}
