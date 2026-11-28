# Auditoría de integración full-stack — DoLean

- **Fecha:** 2026-11-18
- **Fuentes de verdad:**
  - Código del backend `Tesis_DoLean@a3d8ded`.
  - `docs/endpoints-backend.md` del backend.
  - Código del móvil `DoLean@af55249` y del frontend `DoLean_Frontend@b47475d`.
- **`/openapi.json` vivo:** ❓ no se consultó porque el backend no se ejecutó.

Detalle de cada proyecto: [auditoria-backend.md](auditoria-backend.md), [auditoria-movil.md](auditoria-movil.md), [auditoria-frontend.md](auditoria-frontend.md).

## 1. Matriz de endpoints y consumidores

Leyenda: ✔ consumido · — no consumido · (d) definido pero no usado en la UI.

| Endpoint backend | Móvil | Web |
|---|---|---|
| POST `/auth/register`, `/login`, `/refresh`, `/logout` | ✔ | ✔ |
| POST `/auth/forgot-password`, `/reset-password` | ✔ | — |
| GET/PATCH `/users/me`, PUT `/users/me/password` | — | — |
| POST/GET `/projects`, GET/PATCH/DELETE `/projects/{id}` | ✔ (GET sin `limit`) | ✔ (`limit=100`) |
| POST/GET `/projects/{id}/audio-files` | ✔ | ✔ |
| GET `/audio-files/{id}` | (d) | — |
| DELETE `/audio-files/{id}` | ✔ | — |
| GET `/audio-files/{id}/download` | ✔ | ✔ |
| POST `/audio-files/{id}/analyses` | ✔ | — |
| GET `/analyses/{id}` | ✔ (polling 2 s) | — (usa `initialNotes`) |
| GET `/analyses/{id}/notes` | (d) | — |
| GET `/jobs/{id}` | (d) | — |
| POST `/audio-files/{id}/corrections` | — | — |
| GET `/audio-files/{id}/versions`, `/versions/{id}`, `/versions/{id}/download` | — | — |
| GET `/health`, `/ready` | — | — |

No se encontraron rutas usadas por los clientes que no existan en el backend.

## 2. Comprobaciones de contrato

| Aspecto | Resultado |
|---|---|
| Métodos y rutas | ✔ Coinciden en todo lo consumido |
| Nombres de campos | ✔ Ambos clientes usan snake_case en el límite HTTP. El móvil mapea a camelCase en `audio.api.ts` y `project.api.ts` |
| Sobres de listado | ✔ `{items,total,limit,offset}`. El móvil también tolera un arreglo. ⚠ `/versions` devuelve una lista simple; los clientes futuros deben tenerlo en cuenta |
| Formato de error | ✔ Ambos leen `error.message`. ⚠ La web convierte cualquier 401 en "correo o contraseña incorrectos" |
| URL base | ✔ Móvil: `EXPO_PUBLIC_API_URL` incluye `/api/v1`. Web: `VITE_API_BASE_URL` sin `/api/v1`. No hay duplicación |
| Autenticación | ✔ Bearer en las rutas protegidas. Expiración de 15 min; ambos clientes usan `expires_in` |
| Refresh sin duplicados | ✔ Móvil: *single-flight* (`session-manager.ts`). ⚠ Web: no hay reintento tras 401; solo un temporizador. El backend **rota** el refresh, así que dos refresh concurrentes con el mismo token harían fallar al segundo con 401 |
| Multipart | ✔ Campo `upload` en ambos. ⚠ El móvil fija `Content-Type` a mano (❓ sin probar en dispositivo) |
| Procesamiento asíncrono | ✔ Móvil (vía `/analyses/{id}`). ✘ Web |
| Conservación de IDs | ✔ Móvil guarda `analysisId` por audio (AsyncStorage). ✘ `note_id`, `job_id` de corrección y `version_id` aún no se usan |
| Descargas protegidas | ✔ Ambos envían Bearer. El backend verifica el propietario |
| CORS | ⚠ El default `3000,5173` cubre la web, pero no Expo Web (`8081`) |

## 3. Funcionalidades por estado

| Funcionalidad | Backend | Móvil | Web |
|---|---|---|---|
| Autenticación básica | ✅C | ✅C | ✅C |
| Recuperar contraseña | ✅C | ✅C (token manual) | ❌ |
| Perfil | ✅C | ⏳ | ❌ (local) |
| Proyectos | ✅C | ✅C | ✅C |
| Carga y descarga de audio | ✅C | ✅C | ✅C |
| Análisis DSP | ✅C | ✅C | ❌ (demo) |
| Corrección | 🟡 (worker no registra la tarea) | ⏳ | ❌ |
| Versiones / descarga corregida | 🟡 | ⏳ | ❌ |
| A/B real | — | ⏳ | 🟡 (visual) |
| Exportar WAV corregido | 🟡 (descarga de versión) | ⏳ | 🟡 (solo original) |

## 4. Incompatibilidades y errores priorizados

| # | Severidad | Hallazgo | Ubicación |
|---|---|---|---|
| 1 | Crítica | Celery no incluye `app.tasks.correction`: probablemente las correcciones nunca se procesan | `backend/app/tasks/celery_app.py` |
| 2 | Alta | La web muestra un análisis de demostración como si fuera real | `frontend/src/pages/analysis/ui/AnalysisPage.jsx` |
| 3 | Alta | Ningún cliente consume corrección ni versiones | — |
| 4 | Media | La corrección no captura el fallo de `.delay()` (500 en lugar de 503) | `backend/.../corrections.py:52` |
| 5 | Media | La web no reintenta tras 401 y muestra un mensaje engañoso | `frontend/src/app/providers/AppStateProvider.jsx`, `shared/api/errorMessage.js` |
| 6 | Media | Borrar un audio o un proyecto deja objetos huérfanos en MinIO | `backend/.../audio_files.py:153`, `projects.py:76` |
| 7 | Baja | El móvil lista solo 20 proyectos (no envía `limit`) | `DoLean/src/entities/project/api/project.api.ts:34` |
| 8 | Baja | `docs/openapi.yaml` está desactualizado | `backend/docs/openapi.yaml` |
| 9 | Baja | `PASSWORD_RESET_URL` apunta al puerto 3000 y no existe ninguna ruta de destino | `backend/app/core/config.py` |
| 10 | Baja | `ProcessedVersionResponse` expone `storage_key` | `backend/app/schemas/corrections.py` |

## 5. Pruebas existentes y faltantes

| Proyecto | Existentes | Ejecutadas en esta auditoría |
|---|---|---|
| Backend | 5 archivos unitarios; integración vacía | ❓ No (falta un entorno Python 3.11/3.12) |
| Móvil | Ninguna automatizada | ✅V `tsc --noEmit` |
| Web | 6 archivos `node --test` | ❓ No (permiso denegado) |

Pruebas de integración que faltan, por orden de valor:
1. Flujo completo: carga → análisis → corrección → versión → descarga.
2. Acceso de un segundo usuario a recursos ajenos (404).
3. Refresh concurrente.
4. Job con estado `failed`.
5. Análisis sin notas.
6. Validación de `target_midi` y de segmentos superpuestos.

## 6. Dependencias entre tareas

```text
[B1] Registrar la tarea de corrección en Celery + try/except en .delay ─┐
[B2] Pruebas backend de corrección/versiones ───────────────────────────┤
                                                                        ├─► [M1] Cliente móvil de correcciones y versiones
[W1] Web: análisis real (analysis_id + polling) ─► [W2] note_id reales ─┴─► [W3] Web: corrección + versiones + A/B
[M0] Móvil: limit en /projects (independiente)
[M2] Perfil /users/me (independiente, móvil y web)
```

## 7. Riesgos técnicos

- La calidad de la corrección (`pitch_shift` por segmento, sin crossfade) puede producir artefactos. Hay que documentarlo; no se puede comparar con Melodyne.
- No hay entorno backend reproducible en este equipo: la copia local está desactualizada y falta Python compatible o el Docker no está verificado.
- La copia local del backend no está bajo git, así que es fácil trabajar sobre código viejo.
- Faltan pruebas automatizadas en el móvil, lo que aumenta el riesgo de regresiones.
- El móvil depende de que el worker y FFmpeg estén activos; si no, el análisis se queda en `pending`.

## 8. Prioridades recomendadas

1. Preparar el entorno: clon git del backend, `docker compose up`, `alembic upgrade head`, `pytest` y consultar `/openapi.json`.
2. **B1 + B2:** arreglar el registro de la tarea de corrección y añadir sus pruebas (requiere aprobación; es el repositorio del compañero del backend).
3. **M1:** corrección y versiones en móvil, mínimo viable: seleccionar una nota real, elegir `target_midi`, hacer polling del job, listar versiones, descargar y reproducir A/B.
4. **M0:** `limit` en proyectos. **M2:** perfil.
5. **W1 a W3:** frontend web, coordinado con su responsable.
6. Configurar Jest y pruebas mínimas en el móvil (requiere aprobar la nueva dependencia).
