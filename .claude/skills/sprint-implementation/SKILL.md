---
name: sprint-implementation
description: Implementación controlada de una tarea de DoLean ya aprobada. Revisa el alcance, identifica archivos, explica la solución, implementa solo lo aprobado, ejecuta verificaciones, revisa el diff y documenta resultados. Úsala cuando el usuario apruebe un plan o pida implementar algo concreto.
---

# Implementación de sprint

**Cuándo usarla:** con una tarea **aprobada** y un alcance claro. Si no hay aprobación, vuelve a `sprint-planning`. Si la tarea es del backend, combina esta Skill con `backend-implementation`. Si cruza proyectos, con `fullstack-integration`.

## Procedimiento

1. **Confirmar el alcance.** Enumera lo aprobado y lo que queda **fuera**.
2. **Verificar el repositorio.** Comprueba la ruta, `git status` y la rama. Si hay cambios del usuario sin commit, no los toques ni los descartes.
3. **Leer antes de escribir.** Abre los archivos afectados y sus vecinos (api, model, ui, `index.ts`, tests). Busca código reutilizable.
4. **Explicar la solución** en 3 a 6 frases sencillas: qué archivos cambian, por qué y qué alternativa se descartó.
5. **Implementar** en pasos pequeños, respetando `.claude/rules/coding-standards.md`. Sin dependencias, migraciones ni cambios de contrato no aprobados.
6. **Verificar:**
   - Móvil: `npx tsc --noEmit` y `npx expo lint`.
   - Backend: `pytest` y `ruff check`.
   - Web: `npm test` y `npm run build`.
   - Si algo falla, corrígelo si está dentro del alcance; si no, repórtalo.
7. **Revisar el diff** (`git diff`): nada fuera del alcance, sin secretos, sin código muerto, sin `console.log` de depuración.
8. **Documentar el resultado:**
   - Archivos modificados y propósito de cada uno.
   - Comandos ejecutados y su salida real.
   - Qué falta probar manualmente (Expo Go, backend vivo, navegador).
   - Si cambió el estado de una funcionalidad, propone actualizar `docs/auditoria-*.md`.
9. **No hacer commit ni push** salvo autorización expresa. Si se autoriza, el mensaje debe ser descriptivo.
