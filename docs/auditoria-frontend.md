# Auditoría técnica — frontend web DoLean

- **Fecha:** 2026-11-18
- **Repositorio:** `https://github.com/CarlosSerrano00/DoLean_Frontend.git`, rama `main`, commit `b47475d` ("Tercer commit", 2026-11-16).
- **Copia local:** **no existe ninguna en este equipo**. Se clonó con `--depth 1` en una carpeta temporal, solo para leerlo.
- **Punto de partida:** la auditoría previa `Tesis_DoLean/docs/auditoria-frontend.md`, verificada punto por punto (§3).
- **Pruebas:** `npm test` (`node --test`) **no se pudo ejecutar** porque el permiso fue denegado en esta sesión. Tampoco se ejecutó `vite build`. Todo lo que sigue sale de leer el código.

## 1. Tecnologías (`package.json`)

| Área | Valor |
|---|---|
| Base | React 18.3, React Router DOM 6.28, Vite 6, `@vitejs/plugin-react` |
| Lenguaje | **JavaScript (JSX)**, sin TypeScript |
| UI | CSS propio (`src/shared/styles/*`), `lucide-react` |
| HTTP | `fetch` (`shared/api/httpClient.js`) y `XMLHttpRequest` para subir audio con progreso |
| Pruebas | Runner nativo de Node (`node --test`) |
| Despliegue | `vercel.json` (rewrite SPA) y `public/_redirects` |

## 2. Arquitectura

Usa Feature-Sliced Design en JS:
- `src/app`: `App.jsx`, `AppStateProvider`, `RequireAuth`.
- `pages`: login, register, dashboard, projects, editor, analysis, settings.
- `widgets`: app-shell, piano-roll, note-inspector, transport-bar, waveform-timeline, studio-topbar, tool-rail.
- `features`: authentication, create-project, import-audio, project-actions, record-audio, transport.
- `entities`: note, project, user.
- `shared`.

El estado global se maneja con Context (`AppStateProvider`), sin librería de caché de servidor.

## 3. Verificación de funcionalidades

| Funcionalidad | Estado | Evidencia |
|---|---|---|
| Registro, login, logout | ✅C | `features/authentication/api/authApi.js` |
| Renovación de sesión | 🟡 | Solo con un **temporizador** 60 s antes de `expiresAt` (`AppStateProvider.jsx`). **No hay reintento ante 401**: si la pestaña se suspende y el token expira, las peticiones fallan con el mensaje "correo o contraseña incorrectos" (`errorMessage.js` traduce cualquier 401 así) |
| Sesión | ✅C | Tokens en `sessionStorage` (`entities/user/api/sessionRepository.js`) |
| Recuperar o restablecer contraseña | ❌ | No hay rutas ni clientes |
| Perfil `/users/me` | ❌ | `SettingsPage` es un perfil **local** |
| CRUD de proyectos | ✅C con sesión | `entities/project/api/projectRepository.js` usa `api/v1/projects`. **Sin sesión** usa `seedProjects` en `localStorage` |
| Carga de audio | ✅C | `features/import-audio/api/audioApi.js`: XHR, campo `upload`, sin fijar `Content-Type` (correcto) |
| Listado y descarga del original | ✅C | `listProjectAudio`, `downloadProjectAudio` (con Bearer) |
| Reproducción | ✅C | `features/transport/model/usePlayback.js` (Web Audio) |
| Análisis | ❌ (demo) | `pages/analysis/ui/AnalysisPage.jsx` usa `initialNotes` y `seedProjects`. El propio texto de la página dice "se conectará al backend". No llama a `/analyses` ni a `/jobs` |
| Edición de notas / piano-roll | 🟡 (local) | `EditorPage.jsx` + `entities/note/api/noteRepository.js` → `localStorage` con `initialNotes` |
| Corrección y versiones | ❌ | No hay clientes de `/corrections` ni de `/versions` |
| Exportar WAV | 🟡 | Exporta **el audio original** (`audioBufferToWav`), sin corrección. La UI lo avisa (`EditorPage.jsx:363`) |
| Comparación A/B | 🟡 (visual) | El README dice que solo alterna el estado visual |
| Manejo de errores | ✅C | `getErrorMessage` lee `error.message`, `detail` y `message` |

## 4. Configuración

- `VITE_API_BASE_URL` **sin** `/api/v1`: el cliente añade `api/v1/...` en cada ruta.
- Si está vacía, `request()` lanza un error explícito.
- Vite usa el puerto 5173 por defecto, que está en el CORS por defecto del backend.

## 5. Pruebas existentes

Hay 6 archivos de prueba unitaria:
- `entities/note/model/noteOperations.test.js`
- `entities/project/api/projectMapper.test.js`
- `features/authentication/model/authentication.test.js`
- `features/create-project/model/createLocalProject.test.js`
- `shared/api/errorMessage.test.js`
- `shared/lib/audio/audioFiles.test.js`

Resultado: ❓ no ejecutadas.

**Faltan pruebas** de:
- `httpClient` y de la subida.
- Renovación de sesión.
- Análisis real, corrección y versiones.

## 6. Repositorio

- El repo incluye `Tesis_Frontend_CarlosSerrano1.1.docx` y `hola.mp3` versionados. Son archivos binarios que no son código.
- El último commit se llama "Tercer commit". El clon superficial (`--depth 1`) no permite ver el historial completo.
