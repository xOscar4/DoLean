---
name: thesis-documentation
description: Documentación académica de la tesis DoLean. Documenta funcionalidades, relaciona requisitos con su implementación, prepara evidencias, redacta ADR y explicaciones técnicas y prepara reuniones y la defensa, diferenciando resultados verificados de pendientes. Úsala cuando el usuario pida documentar, justificar decisiones o preparar una presentación o defensa.
---

# Documentación de tesis

**Cuándo usarla:** para redactar capítulos o anexos técnicos, ADR, actas o guiones de reunión, matrices de trazabilidad y preparación de la defensa.

## Procedimiento

1. **Delimitar el entregable:** tipo (ADR, trazabilidad, evidencia, guion de defensa, sección de capítulo), público y extensión.
2. **Reunir hechos verificables:**
   - El código (con `archivo:línea`), `docs/auditoria-*.md` y los README.
   - Los resultados de pruebas **ejecutadas** (comando, fecha y commit).
   - Los requisitos, si el usuario aporta los documentos de tesis (`..\Tesis_*.docx`). No los inventes.
3. **Clasificar cada afirmación:**

   | Etiqueta | Significado |
   |---|---|
   | Verificado | Ejecutado, con evidencia adjunta |
   | Implementado, no probado | Existe en el código, sin ejecución documentada |
   | Parcial | Falta una parte identificada |
   | Pendiente | No implementado |
   | No verificable | Falta el entorno o el acceso; indica qué falta |

4. **Redactar según el tipo de entregable:**
   - **Trazabilidad:**

     | Requisito | Proyecto(s) | Implementación (`archivo`) | Prueba / evidencia | Estado |
     |---|---|---|---|---|

   - **ADR** (`docs/adr/NNNN-titulo.md`): Contexto · Decisión · Alternativas consideradas · Consecuencias · Estado. Por ejemplo: FSD en móvil y web, refresh rotativo con *single-flight*, pYIN para la detección de pitch, Celery para el DSP asíncrono, versiones separadas del original.
   - **Explicación técnica:** primero la idea en una frase sencilla, luego el cómo y después el porqué frente a alternativas.
   - **Defensa o reunión:** objetivo, demo paso a paso con datos preparados, resultados, limitaciones honestas y preguntas probables del tribunal con su respuesta.
5. **Ser honesto con las limitaciones:**
   - La corrección es un prototipo (`pitch_shift` por segmento, sin crossfade). **No** afirmes calidad comparable a Melodyne.
   - La tonalidad del móvil es una estimación en el cliente.
   - La web todavía muestra un análisis de demostración.
6. **Revisar:** cada cifra o afirmación tiene una fuente, el lenguaje es claro y no hay secretos ni tokens en capturas o logs.
7. **Ubicación:** propón la ruta (`docs/...`) y pide aprobación antes de crear o sobrescribir documentos existentes.
