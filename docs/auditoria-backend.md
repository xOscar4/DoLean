# Auditoría técnica — backend DoLean

- **Fecha:** 2026-11-18
- **Repositorio auditado:** `https://github.com/arifufinoy/Tesis_DoLean.git`, rama `main`, commit `a3d8ded` (2026-11-18). Se clonó con `--depth 1` en una carpeta temporal, solo para leerlo.
- **Copia local:** `C:\Users\Administrator\Documents\tesis\Tesis_DoLean-main`. No es un repositorio git (viene de un zip) y está **desactualizada**: le falta todo lo de corrección y versiones (ver §12).
- **Método:** lectura del código. **No se ejecutó** el backend ni `pytest`: el equipo tiene Python 3.14 sin dependencias y el proyecto exige Python `>=3.11,<3.13`.

Leyenda de estado:
- ✅V: implementado y verificado.
- ✅C: implementado en código, sin probar.
- 🟡: parcial.
- ⏳: pendiente.
- ❌: no encontrado.
- ❓: no se pudo verificar.

## 1. Arquitectura y tecnologías

| Elemento | Valor (fuente) |
|---|---|
| Framework | FastAPI 0.115.6, Uvicorn 0.34 (`pyproject.toml`) |
| ORM / BD | SQLAlchemy 2.0.36 + psycopg 3, PostgreSQL 16.6 (`compose.yaml`) |
| Migraciones | Alembic 1.14.1: `alembic/versions/0001`–`0004` |
| Tareas asíncronas | Celery 5.4 + Redis 7.4 (`app/tasks/celery_app.py`) |
| Almacenamiento | MinIO (cliente 7.2.12), bucket `audio-files` (`app/storage/minio_storage.py`) |
| Audio | FFmpeg/FFprobe instalados en el `Dockerfile`; librosa 0.10.2, soundfile, numpy, scipy |
| Seguridad | Argon2 (`argon2-cffi`), JWT HS256 (`PyJWT`) (`app/core/security.py`) |
| Correo | SMTP hacia Mailpit (`app/services/email.py`) |
| Calidad | pytest 8.3, ruff 0.9 (extra `dev`) |

Estructura por capas:
- `app/api/v1/endpoints/*`: routers.
- `app/schemas/*`: Pydantic.
- `app/models/models.py`: SQLAlchemy.
- `app/services/*`: audio, corrección y correo.
- `app/dsp/pitch.py`: análisis.
- `app/tasks/*`: Celery.
- `app/storage/*`: MinIO.
- `app/core/*`: configuración, seguridad, errores y logging.

`app/repositories/` existe pero está **vacío**: las consultas se hacen directamente en los endpoints.

## 2. Modelo de datos (`app/models/models.py`)

Relaciones:
- `User` 1–1 `Profile`.
- `User` 1–N `Project`, `RecoveryToken` y `RefreshSession`.
- `Project` 1–N `AudioFile`.
- `AudioFile` 1–N `Analysis` y `ProcessedVersion`.
- `Analysis` 1–N `NoteSegment`, `CorrectionRequest` y `ProcessingJob`.
- `CorrectionRequest` 1–1 `ProcessedVersion`.

Detalles:
- Todos los IDs son UUID.
- El estado común es `ProcessingStatus`: `pending | processing | completed | failed`.
- Roles: `user | admin`.
- Las tablas de corrección y versiones ya existen desde la migración `0001`.
- `ProcessingJob.analysis_id` es opcional. El trabajo de corrección también se asocia al análisis (no a la corrección), con `job_type="pitch_correction"`.

## 3. Endpoints (código real, prefijo `/api/v1`)

| Método | Ruta | Auth | Respuesta | Fuente |
|---|---|---|---|---|
| GET | `/health`, `/ready` (también sin prefijo) | No | 200 / 503 | `endpoints/health.py`, `main.py` |
| POST | `/auth/register` | No | 201 `UserSummary`; 409 si el correo existe | `endpoints/auth.py:49` |
| POST | `/auth/login` | No | 200 `TokenResponse`; 401; 403 si está inactivo | `auth.py:66` |
| POST | `/auth/refresh` | No | 200 `TokenResponse` (rota el refresh y revoca el anterior); 401 | `auth.py:79` |
| POST | `/auth/logout` | No | 204; 401 si el token es inválido o ya fue revocado | `auth.py:107` |
| POST | `/auth/forgot-password` | No | 202 con mensaje genérico | `auth.py:121` |
| POST | `/auth/reset-password` | No | 200; 400 si el token es inválido. Revoca todas las sesiones | `auth.py:136` |
| GET / PATCH | `/users/me` | Sí | `ProfileResponse` (`display_name`, `bio`) | `endpoints/users.py:36,41` |
| PUT | `/users/me/password` | Sí | 204; 400 si la contraseña actual es incorrecta. Revoca sesiones | `users.py:60` |
| POST / GET | `/projects` | Sí | 201 / `{items,total,limit,offset}` (`limit` por defecto 20, máximo 100) | `endpoints/projects.py:22,35` |
| GET / PATCH / DELETE | `/projects/{id}` | Sí | 200 / 200 / 204; 404 si no es del usuario | `projects.py:48,57,76` |
| POST | `/projects/{id}/audio-files` | Sí | 201 `AudioFileResponse`; 413/415/422/503 | `endpoints/audio_files.py:51` |
| GET | `/projects/{id}/audio-files` | Sí | `{items,total,limit,offset}` (máximo 100) | `audio_files.py:123` |
| GET / DELETE | `/audio-files/{id}` | Sí | 200 / 204 | `audio_files.py:144,153` |
| GET | `/audio-files/{id}/download` | Sí | Stream del original | `audio_files.py:171` |
| POST | `/audio-files/{id}/analyses` | Sí | 202 `{analysis_id, job_id, status, analysis_url, status_url}`; 409 si ya hay uno activo; 503 si no se pudo encolar | `endpoints/analyses.py:41` |
| GET | `/analyses/{id}` | Sí | `AnalysisResponse` con `notes[]` | `analyses.py:98` |
| GET | `/analyses/{id}/notes` | Sí | `{analysis_id, items, total, limit, offset}` (máximo 500) | `analyses.py:107` |
| GET | `/jobs/{id}` | Sí | `ProcessingJobResponse` | `analyses.py:129` |
| POST | `/audio-files/{id}/corrections` | Sí | 202 `{correction_request_id, job_id, status, status_url}`; 404/409/422 | `endpoints/corrections.py:27` |
| GET | `/audio-files/{id}/versions` | Sí | **Lista simple** `ProcessedVersionResponse[]`, sin sobre de paginación | `corrections.py:59` |
| GET | `/versions/{id}` | Sí | `ProcessedVersionResponse` | `corrections.py:65` |
| GET | `/versions/{id}/download` | Sí | Stream WAV `corrected-{id}.wav` | `corrections.py:73` |

**Formato de errores** (`app/core/exceptions.py`): `{"error": {"code": "http_<status>" | "validation_error" | ..., "message": "...", "details"?: [...]}}`. Los errores de BD devuelven 503 y los no controlados 500.

## 4. Estado por área

| Área | Estado | Evidencia / comentario |
|---|---|---|
| Registro, login, refresh con rotación y logout | ✅C | `auth.py`. Access token de **15 min** y refresh de 30 días (`core/config.py`). El refresh se guarda como hash SHA-256 en `refresh_sessions` |
| Recuperación de contraseña | ✅C | Token opaco con hash y expiración de 30 min. El enlace del correo apunta a `PASSWORD_RESET_URL` (por defecto `http://localhost:3000/reset-password`) |
| Perfil y cambio de contraseña | ✅C | `users.py` |
| Autorización por propietario | ✅C | Cada consulta hace join hasta `Project.owner_id`. Si el recurso es de otro usuario responde 404 (no 403). El rol `admin` no se usa en ningún endpoint (solo existe `scripts/create_admin.py`) |
| CRUD de proyectos | ✅C | `projects.py` |
| Carga de audio | ✅C | Campo multipart `upload`. Solo `.wav`/`.mp3`, ≤50 MB, ≤180 s. FFprobe inspecciona y FFmpeg normaliza a WAV mono de 44.1 kHz. Original y normalizado se guardan en MinIO (`services/audio.py`) |
| Descarga protegida del original | ✅C | Bearer obligatorio, `StreamingResponse` |
| Eliminación de audio | 🟡 | Borra el original y el normalizado de MinIO, pero **no los objetos de las versiones corregidas**, que quedan huérfanos (`audio_files.py:153`) |
| Eliminación de proyecto | 🟡 | Cascada en la BD, pero **no borra ningún objeto de MinIO** (`projects.py:76`) |
| Análisis DSP | ✅C | `dsp/pitch.py`: `librosa.pyin` + máscara de actividad + segmentación en notas. Parámetros en `config.py` (`dsp_*`) |
| Corrección de afinación | 🟡 | Endpoint, schema, servicio y tarea existen. **Defecto bloqueante:** ver §5.1. Algoritmo: `librosa.effects.pitch_shift` por segmento, sin crossfade (`services/correction.py`) |
| Versionado de audio | 🟡 | `ProcessedVersion` separado del original (el original no se modifica). Depende de que la corrección funcione |
| Trabajos y polling | ✅C | `/jobs/{id}` con control de propietario |
| Celery y Redis | 🟡 | Ver §5.1 |
| MinIO | ✅C | El bucket se crea si no existe (`ensure_bucket`) |
| Validaciones | ✅C | Pydantic con `extra="forbid"` en proyectos y perfil. `target_midi` entre 0 y 127; `edits` de 1 a 64 sin superponerse; `output_format` solo `wav` |
| Docker | ✅C | `compose.yaml`: db, redis, minio, mailpit, api y worker. Las migraciones se ejecutan a mano con `docker compose run --rm api alembic upgrade head` (README) |
| OpenAPI estático | 🟡 | `docs/openapi.yaml` está **desactualizado**: no incluye análisis, jobs, correcciones ni versiones. El `/openapi.json` vivo sí debería incluirlos (❓, no ejecutado) |
| Documentación | 🟡 | `docs/endpoints-backend.md` está al día. El README no describe el flujo de corrección. Hay demos de los sprints 0 a 2.2 en `docs/demos/` y ninguna del sprint de corrección |
| Postman | ✅C | `postman/collections/Tesis/*`: auth, perfil y crear proyecto |

## 5. Defectos e incompatibilidades detectados

### 5.1 (Crítico) El worker de Celery no registra la tarea de corrección

- `app/tasks/celery_app.py` declara `include=["app.tasks.analysis"]` y omite `app.tasks.correction`.
- El worker se inicia con `celery -A app.tasks.celery_app.celery_app worker` (`compose.yaml`). En ese proceso **nada importa `app.tasks.correction`**: solo lo importa el endpoint, que corre en el proceso de la API.
- **Consecuencia probable:** la API encola `dolean.correction.pitch`, el worker la rechaza como *unregistered task* y el trabajo y la corrección quedan en `pending` para siempre.
- **Estado:** deducido de la lectura del código, ❓ no reproducido en ejecución. La corrección probable es de una línea (añadir el módulo a `include`), pero **no se aplicó**.

### 5.2 La corrección no maneja el fallo al encolar

`create_correction` llama a `.delay()` sin `try/except` (`corrections.py:52`). El análisis sí lo hace y devuelve 503. Si Redis no está disponible, la corrección queda `pending` y el cliente recibe un 500.

### 5.3 Otros puntos menores

- **Versiones:**
  - `ProcessedVersionResponse` expone `storage_key`, es decir, la ruta interna de MinIO. Es una fuga menor de detalles internos.
  - `/audio-files/{id}/versions` devuelve una lista simple, a diferencia del resto de listados, que usan el sobre `{items,total,limit,offset}`.
- **Corrección:**
  - `target_midi` es `float`, así que acepta microtonos.
  - `n_steps = target_midi - detected_midi` usa el MIDI detectado (decimal). Por tanto corrige también la desviación en cents, lo cual es razonable.
  - El cambio de tono por segmento sin crossfade puede producir clics en los bordes. Es un prototipo y **no puede afirmarse una calidad comparable a Melodyne**.
- **Configuración:**
  - `PASSWORD_RESET_URL` apunta por defecto al puerto 3000. La web corre en 5173 y no tiene ruta `/reset-password`.
  - CORS por defecto: `http://localhost:3000,http://localhost:5173`. Expo Web (puerto 8081) quedaría bloqueado. A las apps nativas no les afecta.

## 6. Pruebas

| Tipo | Archivos | Cobertura |
|---|---|---|
| Unitarias | `tests/unit/test_security.py`, `test_health.py`, `test_phase1_contracts.py`, `test_audio_validation.py`, `test_dsp_pitch.py` | Hash Argon2, JWT, health/OpenAPI, rutas protegidas (401), `extra="forbid"`, validación de nombre y extensión, conversión Hz→MIDI/cents, detección de un A4 sintético |
| Integración | `tests/integration/` | **Vacío** (solo `__init__.py`) |
| Scripts de humo y demo | `scripts/smoke_dsp.py`, `smoke_analysis.py`, `demo_sprint_1.py`, `demo_sprint_2.py` | Pruebas manuales contra Docker |

**Faltan:**
- Pruebas de corrección y versiones, que hoy tienen cero cobertura.
- Pruebas de propiedad con un segundo usuario.
- Pruebas de rotación y reutilización del refresh token.
- Pruebas de carga real con FFmpeg.
- Pruebas de las tareas Celery.
- Pruebas de las descargas.

**Resultado de las pruebas:** ❓ no ejecutadas en esta auditoría.

## 7. Configuración (sin secretos)

- **Variables en `.env.example`:**
  - Aplicación: `APP_*`, `LOG_LEVEL`.
  - Base de datos: `POSTGRES_*`, `DATABASE_URL`.
  - Servicios: `REDIS_URL`, `MINIO_*`, `CORS_ORIGINS`.
  - Seguridad: `JWT_*`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`, `PASSWORD_RESET_*`.
  - Correo: `SMTP_*`.
  - Audio y DSP: `AUDIO_*`, `DSP_*`.
- Los valores por defecto de `config.py` son marcadores `change-me-*`.
- La copia local tiene un archivo `.env`. No se leyó su contenido.

## 8. Diferencias entre la copia local y el remoto

Ignorando los finales de línea CRLF/LF, el remoto **añade** estos archivos:
- `app/api/v1/endpoints/corrections.py`, `app/schemas/corrections.py`, `app/services/correction.py`, `app/tasks/correction.py`.
- `docs/endpoints-backend.md`, `docs/auditoria-movil.md`, `docs/auditoria-frontend.md`.
- `.codex/skills/dolean-fullstack-integration/SKILL.md`.
- La colección Postman.

Y **modifica**:
- `router.py`: registra las correcciones.
- `services/audio.py`: normaliza las rutas de Windows en `safe_filename`.
- `Dockerfile` y `.dockerignore`: incluyen `tests` y el extra `dev`.

**Recomendación:** trabajar sobre un clon git del remoto, no sobre la copia del zip.
