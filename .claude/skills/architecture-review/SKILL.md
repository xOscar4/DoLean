---
name: architecture-review
description: Revisión de arquitectura de DoLean (móvil FSD, web FSD, backend por capas) y de los contratos entre proyectos. Analiza capas, duplicación, dependencias y responsabilidades, y propone mejoras sin implementarlas. Úsala cuando el usuario pida revisar la arquitectura, preparar un ADR o evaluar un diseño.
---

# Revisión de arquitectura

**Cuándo usarla:** antes de un cambio estructural, al preparar un ADR o la defensa, o cuando se sospeche deuda técnica. **Esta Skill no modifica archivos.**

## Procedimiento

1. **Delimitar** qué se revisa: un repositorio, una slice, un flujo o un contrato.
2. **Mapear las capas reales:**
   - Móvil: `app/` (rutas) → `src/pages → widgets → features → entities → shared`.
   - Web: `src/app, pages, widgets, features, entities, shared`.
   - Backend: `api/v1/endpoints → schemas / services / dsp / tasks / storage → models / db`.
3. **Revisar las dependencias:**
   - Busca imports que suban de capa o crucen slices del mismo nivel (por ejemplo, `grep -rn "@/features" src/entities`).
   - Verifica que cada slice exponga su API por `index.ts`.
4. **Detectar duplicación:** clientes HTTP, DTOs, validaciones repetidas o lógica de consulta repetida (por ejemplo, `owned_audio` duplicado entre `analyses.py` y `corrections.py`).
5. **Evaluar responsabilidades:**
   - ¿La UI hace HTTP directamente?
   - ¿Los endpoints contienen lógica de negocio pesada?
   - ¿Las tareas Celery están registradas en el worker?
6. **Revisar los contratos entre proyectos** con la matriz de `docs/auditoria-integracion.md`: rutas, métodos, campos, sobres, errores y URL base.
7. **Clasificar los hallazgos:**

   | Severidad | Hallazgo | Evidencia (`archivo:línea`) | Impacto | Propuesta | Esfuerzo |
   |---|---|---|---|---|---|

8. **Proponer, no aplicar.** Cada mejora queda pendiente de aprobación. Si una decisión merece registrarse, redacta el borrador del ADR con la Skill `thesis-documentation`.
