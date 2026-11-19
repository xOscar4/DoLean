import { useQuery } from '@tanstack/react-query';

import { fetchProject, fetchProjects } from '../api';
import { projectKeys } from './query-keys';

export function useProjectsQuery() {
  return useQuery({
    queryKey: projectKeys.list(),
    queryFn: ({ signal }) => fetchProjects(signal),
    select: (projects) =>
      [...projects].sort(
        (left, right) =>
          new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
      ),
    staleTime: 30_000,
  });
}

export function useProjectQuery(projectId?: string | null) {
  return useQuery({
    queryKey: projectKeys.detail(projectId ?? 'unknown'),
    queryFn: () => fetchProject(projectId as string),
    enabled: Boolean(projectId),
    staleTime: 30_000,
  });
}
