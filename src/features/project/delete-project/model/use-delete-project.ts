import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteProject, projectKeys } from '@/entities/project';

export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation<void, unknown, string>({
    mutationFn: (projectId) => deleteProject(projectId),
    onSuccess: async (_, projectId) => {
      queryClient.removeQueries({ queryKey: projectKeys.detail(projectId) });
      await queryClient.invalidateQueries({ queryKey: projectKeys.list() });
    },
  });
}
