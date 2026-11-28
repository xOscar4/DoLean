# Auditoría técnica — aplicación móvil DoLean

- **Fecha:** 2026-11-18
- **Repositorio:** carpeta local `C:\Users\Administrator\Documents\tesis\DoLean`.
  - Remote: `https://github.com/xOscar4/DoLean.git`. **Ojo:** no es `arifufinoy/DoLean`, que en GitHub responde "Repository not found".
  - Rama: `main`, commit `af55249` ("sprint3"). Es el único commit del repositorio.
  - Árbol de trabajo limpio al iniciar la auditoría.
- **Punto de partida:** la auditoría previa `auditoria-movil.md`, idéntica a `Tesis_DoLean/docs/auditoria-movil.md`. Cada afirmación se volvió a comprobar en el código (§3).

## 1. Tecnologías verificadas (`package.json`, `app.json`)

| Área | Valor |
|---|---|
| Base | Expo SDK 57 (`expo ~57.0.33`), React Native 0.86.3, React 19.2.3 |
| Lenguaje | TypeScript ~6.0 con `strict: true`. Alias `@/*` apunta a `src/*` |
| Navegación | Expo Router con rutas en **`app/`**: el plugin usa `root: "app"`. `typedRoutes` y `reactCompiler` activos |
| Estado del servidor | TanStack Query v5 |
| HTTP | Axios con interceptores |
| Formularios | React Hook Form + Zod v4 |
| Almacenamiento | `expo-secure-store` (tokens) y AsyncStorage (snapshot del usuario, enlaces audio→análisis) |
| Audio | `expo-audio`, `expo-document-picker`, `expo-file-system`, `expo-sharing` |
| UI | Reanimated 4, Gesture Handler, `react-native-svg`, Lucide |
| Calidad | ESLint 9 (`eslint-config-expo`). **No hay framework de pruebas** |

> `AGENTS.md` dice que las rutas viven en `src/app/`. En este proyecto `src/app/` es la capa *app* de FSD (providers, QueryClient) y las rutas están en `app/`. Hay que respetar la estructura real.

## 2. Arquitectura (Feature-Sliced Design)

`app/` (rutas delgadas) → `src/pages` → `src/widgets` → `src/features` → `src/entities` → `src/shared`.

| Capa | Contenido relevante |
|---|---|
| `shared/api` | `client.ts`: Bearer + reintento único tras un 401. `session-manager.ts`: refresh *single-flight*. `auth-tokens.ts`: tokens en SecureStore (AsyncStorage en web). `errors.ts`: lee `{error:{message}}`, `detail` string o array y `message` |
| `shared/config` | `env.ts`: `EXPO_PUBLIC_API_URL` con fallback por plataforma (incluye `/api/v1`). `endpoints.ts` |
| `entities/user` | `auth.api.ts` (register, login, logout, forgot y reset password), `auth-context.tsx` |
| `entities/project` | `project.api.ts`, `project.repository.ts` (alterna API/mock con `USE_MOCK_PROJECTS = false`), `project.mock.ts` |
| `entities/audio` | `audio.api.ts` (audio, análisis, notas, jobs, descarga), `use-audio.ts` (polling de 2 s), `analysis-insights.ts` (estadísticas y tonalidad estimada en el cliente), `analysis-link-store.ts` (AsyncStorage) |
| `features/audio` | `record-audio` (PCM→WAV en `wav-encoder.ts`), `pick-audio`, `playback`, `add-audio`, `audio-file-card` (compartir) |
| `pages/analysis` | Resultados, `PitchDeviationChart`, `PianoRollChart` (solo lectura), `AnalysisNotesList` |

## 3. Verificación de la auditoría previa

| Afirmación previa | Estado actual | Evidencia |
|---|---|---|
| Registro, login, refresh, logout | ✅C | `entities/user/api/auth.api.ts`, `shared/api/session-manager.ts` |
| Recuperación de contraseña | ✅C, con matiz | `features/auth/forgot-password`, `reset-password`. El token se escribe a mano: no hay deep link `dolean://reset-password` y el correo del backend apunta a una URL web |
| CRUD de proyectos | ✅C | `entities/project/api/project.api.ts` |
| Carga, listado, consulta, descarga y eliminación de audio | 🟡 | Carga, listado, descarga y eliminación existen en `audio.api.ts`. `fetchAudioFile` (consulta individual) está definida pero no se verificó que alguna pantalla la use |
| Inicio de análisis y consulta de resultados | ✅C | `startAudioAnalysis`, `fetchAnalysis` y polling en `useAnalysisQuery` (`use-audio.ts:43`) |
| Consulta de notas detectadas | ✅C | Se usan las `notes` incluidas en `GET /analyses/{id}`. `fetchAnalysisNotes` existe, pero no se encontró en uso en la UI |
| Consulta de trabajos de procesamiento | 🟡 | `useProcessingJobQuery` existe (`use-audio.ts:54`) pero **ninguna pantalla lo usa**. El polling se hace sobre `/analyses/{id}` |
| Renovación automática de tokens | ✅C | Interceptor + *single-flight* + refresh proactivo al restaurar sesión |
| Grabación y multipart | ✅C | Campo `upload`. Ver el riesgo de `Content-Type` en §5 |
| **Pendiente:** correcciones y versiones | ⏳ confirmado | No hay rutas en `endpoints.ts` ni funciones en `audio.api.ts` |
| **Pendiente:** perfil (`/users/me`) | ⏳ confirmado | No hay consumo |
| **Pendiente:** flujo de corrección y A/B | ⏳ confirmado | El README lo asigna al editor web (Sprint 4); el piano-roll móvil es de solo lectura |

## 4. Estado por sprint (según README y código)

| Sprint | Estado |
|---|---|
| SB-000 Base | ✅C |
| SB-001 Autenticación | ✅C. Incluye recuperar y restablecer contraseña, que el README no menciona |
| SB-002 Proyectos | ✅C |
| SB-003 Audio y análisis | ✅C (sin pruebas en dispositivo documentadas) |
| Corrección, versiones y perfil | ⏳ |

Con un solo commit no hay historial que separe los sprints.

## 5. Hallazgos

1. **Listado de proyectos truncado.** `fetchProjects` no envía `limit` (`project.api.ts:34`) y el backend usa 20 por defecto. Con más de 20 proyectos, el listado y las métricas del dashboard quedan incompletos.
2. **`Content-Type: multipart/form-data` fijado a mano** en `uploadAudioFile` (`audio.api.ts`). La auditoría previa recomienda no hacerlo para que se genere el `boundary`. ❓ Podría funcionar en React Native; no se probó en dispositivo.
3. **CORS para Expo Web:** el origen `http://localhost:8081` no está en `CORS_ORIGINS` por defecto del backend. A Android e iOS no les afecta.
4. **Restablecer contraseña:** el enlace del correo apunta a `PASSWORD_RESET_URL` (web). En móvil hay que copiar el token a mano.
5. **Historial de análisis solo local:** el backend no lista análisis por audio, así que la app guarda el enlace audio→análisis en AsyncStorage y se pierde al reinstalar.

## 6. Pruebas y verificaciones

- `npx tsc --noEmit`: ✅V sin errores (ejecutado el 2026-11-18).
- `npx expo lint` y `npx expo-doctor`: ❓ no se ejecutaron en esta auditoría. El README dice que pasan.
- Pruebas automatizadas: ❌ no hay Jest, archivos `*.test.*` ni script `test`.
- Pruebas manuales en Expo Go y contra el backend real: ❓ no documentadas con evidencias.
- **Faltan pruebas** de:
  - Mapeo de DTOs.
  - Refresh concurrente.
  - Validación de audio (tamaño y duración).
  - `wav-encoder`.
  - `analysis-insights`.
  - Errores 401, 404, 409 y 413.

## 7. Actualización 2026-11-19: Sprint 4 (S4.0–S4.5)

> Esta sección se añade sobre la auditoría del 2026-11-18. Las secciones 3 a 6 describen el estado de partida y no se reescriben: donde digan "pendiente" para corrección, versiones o perfil, prevalece esta tabla.

Todo lo siguiente está **implementado en el código y sin commit**. Pasa `npx tsc --noEmit` y `npx expo lint`, pero **no tiene prueba manual** en Expo Go ni en emulador contra el backend real.

| Bloque | Estado | Evidencia |
|---|---|---|
| S4.0–S4.3 (alcance deducido de los cambios sin commit): perfil (`/users/me`), descargar/compartir el audio original y ajustes visuales | 🟡 implementado, sin prueba manual | `entities/user/api/profile.api.ts`, `pages/profile`, `features/audio/audio-file-card` |
| S4.4: solicitud y seguimiento de corrección | 🟡 implementado, sin prueba manual | `entities/correction`, `features/correction`, `pages/correction`. Envío protegido contra duplicados y polling de 2 s del job |
| S4.5: versiones corregidas y comparación A/B | 🟡 implementado, sin prueba manual | `pages/versions` (ruta `app/(app)/versions/[audioFileId].tsx`), `features/audio/ab-compare`, `entities/correction/ui/VersionList.tsx` |

Detalles de S4.5:
- Consume `GET /audio-files/{id}/versions` y `GET /versions/{id}/download` (Bearer y propietario). `storage_key` no se mapea ni se muestra.
- `downloadProtectedFile` pasó a `shared/api/protected-download.ts` para que original y versiones compartan la descarga autenticada a la caché.
- El reproductor genérico (`useProtectedAudioPlayback`) sirve al original y a la versión. La comparación A/B nunca reproduce las dos a la vez, conserva el segundo al cambiar de lado y se pausa al perder el foco o desmontarse.
- Guardar y compartir usan un descriptor genérico. La versión se guarda como `dolean-corregida-YYYYMMDD-HHmm-<8 caracteres del id>.wav`; el sufijo evita colisiones entre versiones del mismo minuto. Las claves de caché y los nombres del audio original no cambian.
- Las versiones se ordenan por `createdAt` descendente en una copia (sin mutar el arreglo de la consulta), con desempate estable por `id` y fechas inválidas al final.
- El reproductor protegido usa `updateInterval: 250` (`useAudioPlayer(null, { updateInterval: 250 })`). La versión instalada de `expo-audio` (~57.0.5) documenta `updateInterval` con 500 ms por defecto, así que la opción es válida.
- Durante la carga de una reproducción pendiente, el mismo botón cancela: `toggle()` y el `togglePlay()` de A/B pausan y descartan la orden en cola. Las etiquetas accesibles pasan a «Cancelar reproducción» / «Cancelar A» / «Cancelar B». En `AnalysisPage` el botón ya no usa `loading` para seguir siendo pulsable durante la carga.
- Los errores de descarga y de compartir recuerdan el archivo que los produjo; al cambiar de archivo dejan de mostrarse. El reintento sigue siendo el mismo botón existente.
- `ErrorState` acepta `retryLabel` opcional (por defecto «Reintentar»). `VersionsPage`, `AnalysisPage` y `ProjectDetailPage` usan «Volver» cuando la acción navega atrás en vez de reintentar.

### 7.1 Hallazgos S4.5 (P4–P14)

| Id | Estado | Detalle |
|---|---|---|
| P4 Reproducción durante carga | ✅ corregido en código | Cancelación de la reproducción en cola al pulsar pausa durante la carga. Se conserva el autoplay intencional de A/B. Sin prueba manual. |
| P5 Precisión del reproductor | ✅ corregido en código | `updateInterval: 250` verificado contra los tipos instalados de `expo-audio`. Solo en el reproductor protegido. |
| P6 Orden de versiones | ✅ corregido en código | `sortVersionsNewestFirst` con copia, orden descendente, desempate por `id` y fechas inválidas al final. |
| P7 Nombres únicos | ✅ corregido en código | Sufijo de 8 caracteres del `id` en el nombre visible de la versión descargada. |
| P8 Nombre al compartir versiones | ⏳ pendiente | No hay versiones generadas por el backend para probar el comportamiento de compartir en Android/iOS. No se implementó. |
| P9 Errores obsoletos | ✅ corregido en código | Descarga y compartir descartan el error al cambiar el archivo. Reintento intacto. |
| P10 Descargas protegidas | ⏳ pendiente (parcial) | No se reescribió la descarga ni cambió su contrato. `File.downloadFileAsync` de `expo-file-system` v57 no expone el estado HTTP, así que no se puede demostrar un arreglo seguro de archivos parciales ni separar 401/403/404/5xx. |
| P11 Etiquetas de error | ✅ corregido en código | `retryLabel` opcional con «Reintentar» por defecto; «Volver» aplicado donde la acción navega atrás. |
| P12 `versionId` | ⏳ documentado | No se eliminó ni amplió. Su utilidad depende de que el backend permita recuperar el ID de la versión en los flujos que hoy no lo devuelven. |
| P13 Imports FSD | ✅ corregido en código | `AudioFileCard.tsx`, `ABComparePlayer.tsx` y `use-ab-playback.ts` importan desde la API pública `features/audio/playback`. No quedan imports a `playback/model/*` ni nuevos ciclos. |
| P14 Tipos, exports y pruebas | ⏳ documentado | No se refactorizaron tipos ni barrels justificados. No se instaló ningún runner de pruebas. |

### 7.2 Verificaciones técnicas (2026-11-19)

- `npx tsc --noEmit`: ✅ exit 0.
- `npx expo lint`: ✅ exit 0.
- `npx eslint <archivos modificados> --max-warnings=0`: ✅ exit 0.
- Imports FSD: ✅ sin imports de `playback/model/*` fuera del barrel; `entities` y `shared` no importan `features`, `pages` ni `widgets`.
- `console.log`, `any` y `as any`: ✅ sin coincidencias en los archivos nuevos o modificados de S4.5.
- No se ejecutaron pruebas automatizadas: el proyecto no tiene Jest, Vitest ni script `test`.

Funciones puras que convendría cubrir cuando exista un runner:
- `sortVersionsNewestFirst` (`entities/correction/model/use-correction-versions.ts`): orden, fechas inválidas y desempate.
- `getVersionFileName` (`entities/correction/model/version-file-name.ts`): fecha válida, fecha inválida y sufijo del ID.
- `clampTime` / `clampToDuration` de los reproductores: valores negativos, `NaN` y duración 0.

### 7.3 Pruebas pendientes

No hay pruebas manuales en Expo Go ni en emulador documentadas con evidencias, ni antes ni después de S4.5. Quedan pendientes, como mínimo:

- Reproducir y pausar el audio original; reinicio al terminar la pista.
- Cancelar una reproducción durante la carga (P4).
- Descargar el audio original y cancelar el selector de carpeta.
- Compartir el audio original.
- Pausa al perder el foco y pausa de A y B al salir de la pantalla.
- Cambio entre A y B conservando la posición.
- Solicitar una corrección y ver el seguimiento del job.
- Orden, nombre con sufijo, descarga y uso compartido de una versión corregida real (P6, P7, P8, P9).
- Errores de descarga protegida (401, 403, 404, 5xx) y archivos parciales (P10).

**Bloqueo conocido:** la corrección y, por tanto, las versiones dependen del backend. Según `auditoria-backend.md` §5.1, el worker de Celery no registra `app.tasks.correction`, así que las correcciones probablemente se quedan en `pending` y no se generan versiones. La pantalla de versiones maneja la lista vacía, pero **la comparación A/B, el orden, el nombre único y el compartir de versiones no se han podido verificar con una versión real**.

**Estado real de S4.5:** implementado en código y verificado de forma estática (TypeScript, lint y revisión de imports). No está validado en ejecución y no debe presentarse como terminado hasta completar las pruebas manuales con backend y versiones reales.
