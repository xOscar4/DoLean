import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  createProject,
  projectKeys,
  type Project,
  type ProjectFormValues,
} from '@/entities/project';

export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation<Project, unknown, ProjectFormValues>({
    mutationFn: (values) =>
      createProject({ name: values.name, description: values.description }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: projectKeys.list() });
    },
  });
}
