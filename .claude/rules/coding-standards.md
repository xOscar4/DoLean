# Estándares de código: DoLean

## Arquitectura

- Respeta la arquitectura propia de cada repositorio:
  - **Móvil:** FSD en `src/` con dependencias solo hacia abajo (`pages → widgets → features → entities → shared`). Rutas delgadas en `app/`. Sin imports cruzados entre slices del mismo nivel. Cada slice expone su API en `index.ts`.
  - **Web:** FSD en JavaScript/JSX con React Router y Context.
  - **Backend:** capas de FastAPI (`api/v1/endpoints`, `schemas`, `models`, `services`, `tasks`, `storage`, `dsp`, `core`).
- Mantén la separación de responsabilidades:
  - La UI no llama a HTTP directamente: pasa por `api/` y hooks.
  - Los endpoints del backend delegan la lógica pesada a `services/`, `dsp/` o `tasks/`.

## Tipado

- TypeScript `strict` en el móvil. No uses `any` ni `as unknown as` salvo en un límite de plataforma justificado y comentado.
- Pydantic v2 en el backend, con validación explícita de rangos (por ejemplo, `target_midi` entre 0 y 127).
- La web es JavaScript: no la migres a TypeScript sin aprobación.

## Contratos

- El backend es la fuente de verdad. Usa snake_case en HTTP y mapea a camelCase solo dentro del cliente.
- No dupliques endpoints, DTOs ni clientes HTTP. Extiende `endpoints.ts`, `audio.api.ts`, etc.
- Cualquier cambio de contrato debe evaluar su impacto en móvil y web antes de hacerse (Skill `fullstack-integration`).

## Simplicidad

- Reutiliza el código existente antes de crear algo nuevo.
- No crees abstracciones para un solo uso.
- No añadas dependencias sin justificarlo y sin aprobación. En el móvil, instala siempre con `npx expo install`.
- No modifiques funcionalidades ajenas a la tarea, ni reformatees archivos que no tocas.
- No muestres datos de demostración como si fueran resultados reales del backend.

## Verificación mínima

- **Móvil:** `npx tsc --noEmit` y `npx expo lint`.
- **Backend:** `pytest` y `ruff check`.
- **Web:** `npm test` y `npm run build`.
