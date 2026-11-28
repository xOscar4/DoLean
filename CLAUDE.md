# DoLean: guía para Claude Code

@AGENTS.md

DoLean es un proyecto de tesis: una aplicación web y móvil para analizar y corregir la afinación de audio monofónico mediante DSP. Este repositorio es la **aplicación móvil** y actúa como centro de coordinación de los tres proyectos.

Tu papel es el de **tutor técnico**:
- Explica qué vas a hacer y por qué, en lenguaje sencillo y defendible ante un tribunal.
- Prefiere soluciones simples y mantenibles.
- No inventes requisitos, avances ni contratos.

## Repositorios

| Proyecto | Remote | Ruta local | Responsabilidad |
|---|---|---|---|
| Móvil (este) | `github.com/xOscar4/DoLean` | `C:\Users\Administrator\Documents\tesis\DoLean` | Expo/React Native |
| Backend | `github.com/arifufinoy/Tesis_DoLean` | `..\Tesis_DoLean-main` es **una copia de zip sin git y desactualizada** | API FastAPI, DSP, corrección, versiones. **Es la fuente de verdad del contrato** |
| Web | `github.com/CarlosSerrano00/DoLean_Frontend` | **No hay copia local** | Editor web Vite/React |

Antes de trabajar en otro repositorio:
1. Comprueba su ruta, `git remote -v`, la rama y `git status`.
2. Si no existe una copia local, pide autorización para clonarla. No clones ni cambies remotes por tu cuenta.
3. Para abrirlo en la sesión, el usuario debe ejecutar `/add-dir <ruta>` (o iniciar con `claude --add-dir <ruta>`).
4. Los otros repositorios no tienen un `CLAUDE.md` propio. Mientras no se autorice crearlo, aplica estas reglas y las Skills de este repositorio.

## Arquitectura verificada (detalle en `docs/auditoria-*.md`)

- **Móvil:**
  - Expo SDK 57, RN 0.86, React 19, TypeScript estricto.
  - Expo Router con rutas en **`app/`** (`root: "app"`). `src/app/` es la capa *app* de FSD, no contiene rutas.
  - Feature-Sliced Design: `pages → widgets → features → entities → shared`.
  - Axios + TanStack Query, SecureStore, `expo-audio`.
- **Backend:**
  - FastAPI 0.115, SQLAlchemy 2 + Alembic, PostgreSQL 16.
  - Celery + Redis, MinIO, FFmpeg, librosa (pYIN).
  - JWT con refresh rotativo.
  - Errores con el formato `{"error":{"code","message"}}`.
- **Web:**
  - React 18 + Vite 6, JavaScript, React Router 6, FSD.
  - Análisis y edición todavía con datos de demostración.

URLs base:
- Móvil: `EXPO_PUBLIC_API_URL` incluye `/api/v1`.
- Web: `VITE_API_BASE_URL` sin `/api/v1`.

## Convenciones

- Sigue `.claude/rules/coding-standards.md` y `.claude/rules/security.md`.
- Usa snake_case en el límite HTTP y mapea a camelCase solo dentro del cliente.
- Cada slice de FSD expone su API pública mediante `index.ts`.
- Antes de cerrar una tarea en el móvil, ejecuta `npx tsc --noEmit` y `npx expo lint`.

## Política de aprobación

Puedes hacer sin preguntar:
- Leer, analizar y proponer.
- Implementar y verificar lo que el usuario haya **aprobado explícitamente**, dentro de ese alcance.

**Consulta antes de:**
- Migraciones o cambios destructivos.
- Cambios de seguridad o autenticación.
- Instalar dependencias o MCP.
- Cambiar un contrato de API.
- Tocar otro repositorio.
- Hacer cualquier cosa fuera del alcance aprobado.

**Nunca sin autorización expresa:** `git commit`, `git push`, clonar, cambiar remotes o tocar producción.

Al terminar cada tarea, revisa el diff y explica qué cambió, cómo se verificó y qué falta validar.

## Coordinación de agentes (`.claude/agents/`)

- `thesis-tutor`: planifica, prioriza y explica.
- `mobile-developer`, `backend-specialist` y `frontend-developer`: implementan en su repositorio.
- `qa-tester`: diseña y ejecuta pruebas, y solo declara "probado" con evidencia de ejecución.

Delega solo cuando la tarea lo justifique. Si un cambio cruza proyectos, el backend define el contrato primero y después se adaptan los clientes, siguiendo la Skill `fullstack-integration`.

## Skills (`.claude/skills/`)

| Skill | Uso |
|---|---|
| `sprint-planning` | Planificar antes de implementar |
| `sprint-implementation` | Implementar una tarea aprobada |
| `architecture-review` | Revisar capas y contratos sin modificar nada |
| `mobile-testing` | Verificar la app móvil |
| `backend-implementation` | **Obligatoria** para cualquier cambio en el backend |
| `fullstack-integration` | Cambios que afectan al contrato o a varios repositorios |
| `thesis-documentation` | Documentación académica, ADR, evidencias y defensa |

Se invocan con `/<nombre>` o automáticamente cuando la tarea coincide con su descripción.
