import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { fetchCorrectionVersions } from '../api';
import { versionKeys } from './query-keys';
import type { CorrectionVersion } from './types';

function toTimestamp(value: string): number | null {
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

/**
 * Copia ordenada por fecha de creación descendente, sin mutar el arreglo original.
 * Las fechas inválidas quedan al final y el desempate es estable por id.
 */
export function sortVersionsNewestFirst(versions: CorrectionVersion[]): CorrectionVersion[] {
  return [...versions].sort((left, right) => {
    const leftTime = toTimestamp(left.createdAt);
    const rightTime = toTimestamp(right.createdAt);

    if (leftTime !== null && rightTime !== null && leftTime !== rightTime) {
      return rightTime - leftTime;
    }

    if (leftTime === null && rightTime !== null) {
      return 1;
    }

    if (leftTime !== null && rightTime === null) {
      return -1;
    }

    return left.id.localeCompare(right.id);
  });
}

/**
 * Versiones corregidas de un audio (más reciente primero). No hace polling: una versión
 * solo aparece cuando el trabajo de corrección termina, y en ese momento la pantalla de
 * corrección invalida esta consulta.
 */
export function useCorrectionVersionsQuery(audioFileId?: string | null) {
  return useQuery({
    queryKey: versionKeys.list(audioFileId ?? 'unknown'),
    queryFn: () => fetchCorrectionVersions(audioFileId as string),
    enabled: Boolean(audioFileId),
    staleTime: 15_000,
    select: sortVersionsNewestFirst,
  });
}

/** Marca como desactualizada la lista de versiones de un audio (por ejemplo, al terminar un job). */
export function useInvalidateCorrectionVersions() {
  const queryClient = useQueryClient();

  return useCallback(
    (audioFileId: string) => {
      void queryClient.invalidateQueries({ queryKey: versionKeys.list(audioFileId) });
    },
    [queryClient],
  );
}
