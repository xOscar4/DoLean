import { useQuery } from '@tanstack/react-query';

import { fetchProgress } from '../api';
import type { ProgressParams } from './types';

export const progressKeys = {
  all: ['progress'] as const,
  list: (days?: number, projectId?: string) =>
    [...progressKeys.all, days ?? 'all', projectId ?? 'all'] as const,
};

export function useProgressQuery(params: ProgressParams = {}) {
  return useQuery({
    queryKey: progressKeys.list(params.days, params.projectId),
    queryFn: ({ signal }) => fetchProgress(params, signal),
    staleTime: 30_000,
  });
}
