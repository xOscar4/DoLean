import { AppError } from '@/shared/api';
import { storageKeys } from '@/shared/config';
import { getJson, setJson } from '@/shared/lib';

import type { CreateProjectInput, Project, UpdateProjectInput } from '../model/types';

/**
 * Datos de ejemplo iniciales (SB-002)
 * Se inicializan en AsyncStorage únicamente cuando el usuario no tiene datos guardados.
 */
export const INITIAL_MOCK_PROJECTS: Project[] = [
  {
    id: 'mock-proj-1',
    ownerId: 'mock-user-1',
    name: 'Mi primera canción',
    description: 'Proyecto para organizar mi primera grabación musical.',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'mock-proj-2',
    ownerId: 'mock-user-1',
    name: 'Práctica vocal',
    description: 'Ejercicios y grabaciones para mejorar la afinación.',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'mock-proj-3',
    ownerId: 'mock-user-1',
    name: 'Producción musical',
    description: 'Organización de ideas para una nueva producción.',
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

/**
 * Obtiene los proyectos almacenados en AsyncStorage.
 * Si es la primera vez que se ejecuta la aplicación (datos vacíos),
 * guarda e inicializa los proyectos semilla de ejemplo.
 */
async function loadStoredProjects(): Promise<Project[]> {
  try {
    const stored = await getJson<Project[]>(storageKeys.projects);

    if (Array.isArray(stored)) {
      return stored;
    }

    // Inicialización por primera vez
    await setJson(storageKeys.projects, INITIAL_MOCK_PROJECTS);
    return INITIAL_MOCK_PROJECTS;
  } catch {
    return INITIAL_MOCK_PROJECTS;
  }
}

/**
 * Guarda la colección completa de proyectos en AsyncStorage.
 */
async function persistProjects(projects: Project[]): Promise<void> {
  await setJson(storageKeys.projects, projects);
}

/**
 * Listar todos los proyectos desde la persistencia local.
 */
export async function mockFetchProjects(): Promise<Project[]> {
  const projects = await loadStoredProjects();
  return [...projects].sort(
    (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
  );
}

/**
 * Consultar el detalle de un proyecto por su ID.
 */
export async function mockFetchProject(projectId: string): Promise<Project> {
  const projects = await loadStoredProjects();
  const found = projects.find((p) => p.id === projectId);

  if (!found) {
    throw new AppError('No encontramos el recurso solicitado.', {
      code: 'http_404',
      status: 404,
    });
  }

  return found;
}

/**
 * Crear un nuevo proyecto y persistirlo en AsyncStorage.
 */
export async function mockCreateProject(input: CreateProjectInput): Promise<Project> {
  const trimmedName = input.name.trim();

  if (!trimmedName) {
    throw new AppError('El nombre del proyecto es obligatorio', {
      code: 'validation_error',
      status: 422,
    });
  }

  const now = new Date().toISOString();
  const trimmedDesc = input.description?.trim();

  const newProject: Project = {
    id: `proj-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    ownerId: 'mock-user-1',
    name: trimmedName,
    description: trimmedDesc && trimmedDesc.length > 0 ? trimmedDesc : null,
    createdAt: now,
    updatedAt: now,
  };

  const projects = await loadStoredProjects();
  const nextProjects = [newProject, ...projects];
  await persistProjects(nextProjects);

  return newProject;
}

/**
 * Editar un proyecto existente y actualizar su fecha de modificación.
 */
export async function mockUpdateProject(
  projectId: string,
  input: UpdateProjectInput,
): Promise<Project> {
  const trimmedName = input.name.trim();

  if (!trimmedName) {
    throw new AppError('El nombre del proyecto es obligatorio', {
      code: 'validation_error',
      status: 422,
    });
  }

  const projects = await loadStoredProjects();
  const index = projects.findIndex((p) => p.id === projectId);

  if (index === -1) {
    throw new AppError('No encontramos el recurso solicitado.', {
      code: 'http_404',
      status: 404,
    });
  }

  const now = new Date().toISOString();
  const trimmedDesc = input.description?.trim();

  const updated: Project = {
    ...projects[index],
    name: trimmedName,
    description: trimmedDesc && trimmedDesc.length > 0 ? trimmedDesc : null,
    updatedAt: now,
  };

  const nextProjects = [...projects];
  nextProjects[index] = updated;
  await persistProjects(nextProjects);

  return updated;
}

/**
 * Eliminar un proyecto existente de AsyncStorage.
 */
export async function mockDeleteProject(projectId: string): Promise<void> {
  const projects = await loadStoredProjects();
  const nextProjects = projects.filter((p) => p.id !== projectId);
  await persistProjects(nextProjects);
}
