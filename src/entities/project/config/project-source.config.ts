/**
 * CONFIGURACIÓN DE LA FUENTE DE DATOS DE PROYECTOS
 *
 * Explicación académica para defensa:
 * A partir del Sprint 3 el backend ya expone la gestión de proyectos y los
 * archivos de audio. La aplicación usa los endpoints reales para que las
 * grabaciones y los análisis compartan los mismos identificadores de proyecto.
 *
 * - USE_MOCK_PROJECTS = false (valor actual): proyectos reales vía API.
 *
 * - USE_MOCK_PROJECTS = true: repositorio local con AsyncStorage. Se conserva
 *   como respaldo para demostraciones sin backend o para pruebas sin red.
 *   En ese modo las grabaciones no pueden subirse porque requieren un
 *   proyecto real en el servidor.
 */
export const USE_MOCK_PROJECTS = false;
