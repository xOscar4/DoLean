---
name: fullstack-integration
description: Implementa y audita el contrato del backend DoLean en los clientes móvil (Expo) y web (Vite), coordinando cambios en los tres repositorios. Cubre auth y refresh, proyectos, audio multipart, análisis DSP, polling de jobs, corrección con note_id/target_midi, versiones, descargas protegidas y A/B. Úsala cuando una tarea toque la API o más de un repositorio. Basada en dolean-fullstack-integration.
---

# Integración full-stack DoLean

Adaptada de `dolean-fullstack-integration` (`Tesis_DoLean/.codex/skills/dolean-fullstack-integration/SKILL.md`).

## Fuentes de verdad (en este orden)

1. El código del backend (`app/api/v1/endpoints`, `app/schemas`).
2. El `/openapi.json` vivo (si el backend está levantado).
3. El `docs/endpoints-backend.md` del backend. **No uses `docs/openapi.yaml`, que está desactualizado.**
4. Las auditorías de este repositorio: `docs/auditoria-integracion.md`, `auditoria-movil.md` y `auditoria-frontend.md`.
5. El código de cada cliente.

No inventes endpoints ni contratos. Si falta algo en el backend, se propone allí primero (Skill `backend-implementation`).

## Flujo de trabajo

1. **Verifica los repositorios implicados:** ruta, remote, rama y `git status`. El backend y la web pueden no tener un clon local: pide autorización.
2. **Inspecciona** el config/API del cliente, el gestor de sesión, los DTOs, los repositorios, los hooks y las pantallas antes de editar.
3. **Haz coincidir** cada petición con el backend: ruta, método, autenticación, campos JSON, sobre de respuesta y códigos de error.
4. **Usa snake_case** en el límite HTTP y mapea a la nomenclatura del cliente solo dentro de su capa api.
5. Usa `Authorization: Bearer <access_token>` en todas las rutas protegidas.
6. **Refresh coordinado:** ante un 401 protegido, un único refresh (*single-flight*), que persiste ambos tokens (el backend **rota** el refresh), reintenta una vez y, si falla, limpia la sesión.
   - Móvil: ya implementado en `src/shared/api/session-manager.ts`.
   - Web: solo tiene un temporizador; falta el reintento tras 401.
7. **Subidas:** `multipart/form-data` con el campo `upload`. En React Native y en el navegador, deja que la librería genere el boundary.
8. **Procesos asíncronos:** guarda los IDs (`analysis_id`, `job_id`, `correction_request_id`, `version_id`) en el estado de la pantalla. Haz polling cada 2 s de `/jobs/{job_id}` (o de `/analyses/{id}`) mientras el estado sea `pending` o `processing`, y detente en `completed` o `failed`.
9. **Nunca muestres notas de demostración** como si vinieran del backend. Si hay fixtures, márcalos y sustitúyelos por `analysis.notes` antes de habilitar la edición real.
10. **Corrección:** `POST /audio-files/{audio_file_id}/corrections`, enviando solo `note_id` reales del análisis indicado y un `target_midi` validado entre 0 y 127, sin segmentos superpuestos, y con un análisis `completed`.
11. **Tras la corrección:** `GET /audio-files/{id}/versions` (devuelve una **lista simple**, sin sobre) → `GET /versions/{id}` → descarga protegida `GET /versions/{id}/download` con Bearer → reproducción A/B original/corregido.
12. El audio original es inmutable; las versiones son recursos separados.
13. **Pruebas:** éxito, refresh, propiedad ajena (404), job `failed`, notas vacías, errores de subida (413/415/422), validación de la corrección (422/409) y descarga de versiones.

## Configuración por cliente

| Cliente | Variable | Valor |
|---|---|---|
| Web | `VITE_API_BASE_URL` | `http://localhost:8000` (el cliente añade `api/v1`) |
| Móvil | `EXPO_PUBLIC_API_URL` | `http://localhost:8000/api/v1`. En Android Emulator: `http://10.0.2.2:8000/api/v1`. En dispositivo físico: la IP LAN del equipo |

CORS del backend: por defecto `http://localhost:3000,http://localhost:5173`. Expo Web (8081) necesitaría añadirse, lo que requiere aprobación.

## Contrato de corrección

```json
POST /api/v1/audio-files/{audio_file_id}/corrections
{
  "analysis_id": "analysis-uuid",
  "edits": [{ "note_id": "note-uuid", "target_midi": 67 }],
  "output_format": "wav"
}
→ 202 { "correction_request_id": "...", "job_id": "...", "status": "pending", "status_url": "/api/v1/jobs/{job_id}" }
```

Errores posibles:
- 404: audio o análisis ajeno o inexistente.
- 409: análisis no completado.
- 422: nota ajena, sin tono o con segmentos superpuestos.

## Advertencias conocidas (ver `docs/auditoria-integracion.md`)

- **Backend:** `celery_app.include` no contiene `app.tasks.correction`. Hasta corregirlo, es probable que las correcciones se queden en `pending`. Verifícalo antes de depurar el cliente.
- `ProcessedVersionResponse` expone `storage_key`. No lo muestres en la UI.

## Coordinación de cambios entre repositorios

1. Backend: implementar y probar el contrato con `backend-implementation`.
2. Documentar el contrato en `endpoints-backend.md`.
3. Móvil: aplicar con `mobile-developer`.
4. Web: aplicar con `frontend-developer`.
5. QA de punta a punta con `qa-tester`.

Cada paso, en su propio repositorio y con su propia aprobación.

## Criterios de calidad antes de declarar la integración completa

- Rutas verificadas en el `/openapi.json` vivo.
- Pruebas del backend y builds o pruebas de los clientes ejecutadas.
- Carga de un WAV real, no un fixture.
- La pantalla de análisis muestra `note_id` reales del servidor.
- La corrección crea una versión nueva y el original sigue descargable.
- La expiración del token se refresca sin refresh concurrentes duplicados.
- Las pruebas de propiedad con un segundo usuario fallan como se espera.
- Los artefactos DSP están documentados. No se afirma calidad comparable a Melodyne: la corrección actual es un prototipo (`pitch_shift` por segmento, sin crossfade).
