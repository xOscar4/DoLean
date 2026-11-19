import { USE_MOCK_PROJECTS } from '../config/project-source.config';
import type { CreateProjectInput, Project, UpdateProjectInput } from '../model/types';
import {
  createProject as createProjectApi,
  deleteProject as deleteProjectApi,
  fetchProject as fetchProjectApi,
  fetchProjects as fetchProjectsApi,
  updateProject as updateProjectApi,
} from './project.api';
import {
  mockCreateProject,
  mockDeleteProject,
  mockFetchProject,
  mockFetchProjects,
  mockUpdateProject,
} from './project.mock';

/**
 * REPOSITORIO CENTRAL DE PROYECTOS
 *
 * Desacopla la UI y los hooks de React Query de la fuente de datos subyacente.
 * Cuando USE_MOCK_PROJECTS sea false, todas las operaciones se enviarán a los
 * endpoints HTTP reales en FastAPI sin necesidad de alterar componentes visuales.
 */

export async function fetchProjects(signal?: AbortSignal): Promise<Project[]> {
  if (USE_MOCK_PROJECTS) {
    return mockFetchProjects();
  }
  return fetchProjectsApi(signal);
}

export async function fetchProject(projectId: string): Promise<Project> {
  if (USE_MOCK_PROJECTS) {
    return mockFetchProject(projectId);
  }
  return fetchProjectApi(projectId);
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  if (USE_MOCK_PROJECTS) {
    return mockCreateProject(input);
  }
  return createProjectApi(input);
}

export async function updateProject(
  projectId: string,
  input: UpdateProjectInput,
): Promise<Project> {
  if (USE_MOCK_PROJECTS) {
    return mockUpdateProject(projectId, input);
  }
  return updateProjectApi(projectId, input);
}

export async function deleteProject(projectId: string): Promise<void> {
  if (USE_MOCK_PROJECTS) {
    return mockDeleteProject(projectId);
  }
  return deleteProjectApi(projectId);
}
