export {
  createProject,
  deleteProject,
  fetchProject,
  fetchProjects,
  updateProject,
} from './project.repository';
export { INITIAL_MOCK_PROJECTS } from './project.mock';

// Se re-exporta solo el repositorio central para evitar duplicar nombres y mantener
// la separación entre la implementación mock y la API real.
