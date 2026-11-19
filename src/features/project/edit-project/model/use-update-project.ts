import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  projectKeys,
  updateProject,
  type Project,
  type ProjectFormValues,
} from '@/entities/project';

interface UpdateProjectVariables {
  projectId: string;
  values: ProjectFormValues;
}

export function useUpdateProject() {
  const queryClient = useQueryClient();

  return useMutation<Project, unknown, UpdateProjectVariables>({
    mutationFn: ({ projectId, values }) =>
      updateProject(projectId, { name: values.name, description: values.description }),
    onSuccess: async (project) => {
      queryClient.setQueryData(projectKeys.detail(project.id), project);
      await queryClient.invalidateQueries({ queryKey: projectKeys.list() });
    },
  });
}
