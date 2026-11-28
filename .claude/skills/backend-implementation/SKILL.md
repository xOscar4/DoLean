---
name: backend-implementation
description: Procedimiento OBLIGATORIO para analizar o desarrollar el backend FastAPI de DoLean (modelos, schemas, servicios, endpoints, auth y permisos, validaciones, Celery/Redis, MinIO, FFmpeg, DSP, corrección de afinación, versionado, pruebas, OpenAPI y Docker). Úsala ante cualquier cambio o revisión del backend Tesis_DoLean.
---

# Implementación backend

**Cuándo usarla:** siempre que se vaya a tocar el backend, aunque el cambio sea de una línea.

## 0. Ubicar el código correcto

- Remote: `https://github.com/arifufinoy/Tesis_DoLean.git`.
- `..\Tesis_DoLean-main` es una copia de zip **sin git y desactualizada**. No la uses como base. Si no hay un clon git, pide autorización para crearlo.
- Ejecuta `git remote -v`, `git status` y `git log -1`. No toques cambios ajenos sin commit.

## 1. Antes de implementar (obligatorio)

1. **Consultar la auditoría:** `docs/auditoria-backend.md` (en el repo móvil) y el `docs/endpoints-backend.md` del backend.
2. **Revisar el código relacionado** en este orden: `models/models.py` → `schemas/*` → `api/v1/endpoints/*` → `services/*`, `dsp/*` → `tasks/*` → `storage/*` → `alembic/versions/*` → `tests/*`.
3. **Comprobar si ya existe:** busca la ruta, el schema o la tarea (`grep -rn "<ruta>" app`). No dupliques endpoints.
4. **Verificar el contrato de API:** método, ruta, campos snake_case, códigos de estado, sobre `{items,total,limit,offset}` en listados y formato de error `{"error":{"code","message"}}`.
5. **Identificar el impacto en los clientes:**
   - Móvil: `src/shared/config/endpoints.ts`, `src/entities/*/api`.
   - Web: `src/**/api/*.js`.
   - Si el cambio rompe algo, aplica la Skill `fullstack-integration`.
6. **Proponer un plan y criterios de aceptación.** Espera aprobación.

## 2. Guía por área

| Área | Reglas |
|---|---|
| Modelos / migraciones | Toda columna o tabla nueva lleva una migración Alembic **nueva** (`0005_...`). Nunca edites migraciones aplicadas. **Requiere aprobación**, y nada de `downgrade` destructivo |
| Schemas | Pydantic v2. `extra="forbid"` en las entradas. Rangos explícitos (`Field(ge=, le=)`) |
| Endpoints | Delgados. Dependencias `get_current_user` y `get_db`. Propiedad verificada con join hasta `Project.owner_id`; si el recurso es ajeno, 404 |
| Servicios / repositorios | Lógica pesada en `services/`. `app/repositories/` está vacío: no lo introduzcas sin aprobación |
| Auth | Access de 15 min. El refresh rota y revoca el anterior. No relajes la validación |
| Celery / Redis | Toda tarea nueva va en `celery_app.include`. Envuelve `.delay()` en `try/except` y devuelve 503 si falla, como en `analyses.py`. Actualiza siempre `ProcessingJob` y el estado del recurso en `failed` |
| MinIO | Usa `put_file`, `download_file`, `stream_file` y `remove_file`. Claves `projects/{project_id}/...`. Al borrar recursos, elimina también sus objetos |
| FFmpeg / FFprobe | Por `services/audio.py`. Los errores de herramienta van a 503; los de validación, a 413/415/422 |
| DSP | `dsp/pitch.py` (pYIN). Parámetros en `config.py` (`dsp_*`). Añade pruebas con señales sintéticas |
| Corrección | `note_id` del mismo análisis, `target_midi` entre 0 y 127, sin superposición, análisis `completed`. Documenta los artefactos; no prometas calidad comparable a Melodyne |
| Versiones | `ProcessedVersion` separado. El original es inmutable. La descarga exige Bearer y propietario |
| OpenAPI / docs | Revisa `/openapi.json`. Actualiza `docs/endpoints-backend.md` (y `docs/openapi.yaml` si se mantiene) |
| Docker | `compose.yaml`: api + worker comparten la imagen. No uses `down -v` |

## 3. Después de implementar

1. Implementa **solo** lo aprobado.
2. Crea o actualiza las pruebas:
   - Unitarias en `tests/unit`.
   - De integración en `tests/integration`, que hoy está vacío.
   - Incluye siempre un caso de otro usuario (404) y un caso de error.
3. Verifica: `pytest`, `ruff check .` y, si hay Docker, `docker compose up -d`, `alembic upgrade head` y una prueba de humo (`scripts/smoke_analysis.py`).
4. Revisa errores y regresiones con `git diff`, y comprueba que el worker registra las tareas (`celery inspect registered`).
5. Actualiza la documentación (`endpoints-backend.md`, README, `docs/auditoria-backend.md`).
6. Informa:
   - Qué se ejecutó y con qué salida.
   - Qué falta validar en ejecución.
   - Qué impacto tiene en móvil y web.

   No hagas commit ni push sin autorización.
