import { apiClient } from '@/shared/api';
import { endpoints } from '@/shared/config';

import type {
  CreateProjectInput,
  Project,
  ProjectDto,
  ProjectListEnvelope,
  UpdateProjectInput,
} from '../model/types';

function mapProject(dto: ProjectDto): Project {
  const description = dto.description?.trim();

  return {
    id: dto.id,
    ownerId: dto.owner_id,
    name: dto.name,
    description: description && description.length > 0 ? description : null,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

function unwrapList(data: ProjectDto[] | ProjectListEnvelope): ProjectDto[] {
  if (Array.isArray(data)) {
    return data;
  }

  return Array.isArray(data.items) ? data.items : [];
}

export async function fetchProjects(signal?: AbortSignal): Promise<Project[]> {
  const { data } = await apiClient.get<ProjectDto[] | ProjectListEnvelope>(
    endpoints.projects.list,
    // El backend pagina con limit=20 por defecto; pedimos el máximo permitido (100).
    { params: { limit: 100 }, signal },
  );

  return unwrapList(data).map(mapProject);
}

export async function fetchProject(projectId: string): Promise<Project> {
  const { data } = await apiClient.get<ProjectDto>(endpoints.projects.detail(projectId));
  return mapProject(data);
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const { data } = await apiClient.post<ProjectDto>(endpoints.projects.list, {
    name: input.name.trim(),
    description: input.description?.trim() ?? '',
  });

  return mapProject(data);
}

export async function updateProject(
  projectId: string,
  input: UpdateProjectInput,
): Promise<Project> {
  const { data } = await apiClient.patch<ProjectDto>(endpoints.projects.detail(projectId), {
    name: input.name.trim(),
    description: input.description?.trim() ?? '',
  });

  return mapProject(data);
}

export async function deleteProject(projectId: string): Promise<void> {
  await apiClient.delete(endpoints.projects.detail(projectId));
}
