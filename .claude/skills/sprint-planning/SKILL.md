---
name: sprint-planning
description: Planifica un sprint o una tarea de DoLean antes de implementar. Revisa requisitos y auditorías, identifica dependencias entre backend, móvil y web, define criterios de aceptación y prioriza. Úsala cuando el usuario pida planificar, priorizar, estimar o decidir "qué sigue".
---

# Planificación de sprint

**Cuándo usarla:** al inicio de un sprint, ante una funcionalidad nueva o cuando haya que decidir prioridades. El resultado es un **plan para aprobar**, no código.

## Procedimiento

1. **Entender el pedido.** Reformula el objetivo en una frase. Si algo es ambiguo y cambia el plan, pregunta. Si no, asume lo razonable y dilo.
2. **Revisar el estado real.**
   - Lee `docs/auditoria-integracion.md` (matriz de endpoints, dependencias y prioridades) y la auditoría del proyecto afectado.
   - Comprueba en el código que el estado documentado sigue vigente. Si cambió, anótalo.
3. **Revisar los requisitos.** Relaciona la tarea con el requisito de tesis correspondiente (documentos `Tesis_*.docx` en `..\` si el usuario los aporta). No inventes requisitos.
4. **Identificar dependencias.**
   - ¿Necesita cambios en el backend (contrato)? Si es así, va primero.
   - ¿Bloquea o depende de otra tarea? Usa el grafo de §6 de la auditoría de integración.
   - ¿Requiere dependencias nuevas, migraciones o servicios (Docker, worker)? Márcalo como "requiere aprobación".
5. **Descomponer** en tareas pequeñas y verificables. Para cada una indica: repositorio, archivos probables, responsable (agente) y estimación relativa (S/M/L).
6. **Criterios de aceptación** comprobables, del tipo "Dado / Cuando / Entonces", incluyendo casos de error (401, 404, 409, 422, `failed`).
7. **Priorizar** por: desbloqueo de otras tareas > valor para la defensa > riesgo técnico > esfuerzo.
8. **Riesgos y supuestos.** Indica qué no se pudo verificar.
9. **Presentar el plan** en una tabla y **esperar aprobación** antes de pasar a `sprint-implementation`.

## Formato de salida

```
Objetivo · Estado actual verificado · Tareas (tabla) · Criterios de aceptación ·
Dependencias · Riesgos · Qué necesito que apruebes
```
