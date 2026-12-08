---
name: deslop
description: Remove AI-generated code slop and clean up code style
---

## Adaptación local (gym-tracker)

- El diff se mide contra `main` (`git diff main...HEAD`), o se limita a los archivos que el usuario nombre.
- El proyecto es JavaScript vanilla sin tipos, así que el punto de los `any` no aplica. Sus equivalentes aquí: JSDoc que solo repite el nombre de la función, `?.` y `?? ''` puestos por miedo sobre datos que ya validaron `guard()` o el esquema, y `try/catch` que se traga un error sin mostrarlo.
- No es basura y no se quita: `guard()` alrededor de las promesas de IndexedDB, los comentarios que citan una lección (`lecciones.md`) o una regla de Apple, y los textos en español de la interfaz. Son patrón del proyecto (`docs/convenciones.md`).
- Córrela en una conversación distinta de la que escribió el código, al terminar la tarea y antes del PR.
- Al final: `npm test`, `npm run check` y `npm run lint` en verde.

# Remove AI code slop

Check the diff against main and remove AI-generated slop introduced in the branch.

## Focus Areas

- Extra comments that are unnecessary or inconsistent with local style
- Defensive checks or try/catch blocks that are abnormal for trusted code paths
- Casts to `any` used only to bypass type issues
- Deeply nested code that should be simplified with early returns
- Other patterns inconsistent with the file and surrounding codebase

## Guardrails

- Keep behavior unchanged unless fixing a clear bug.
- Prefer minimal, focused edits over broad rewrites.
- Keep the final summary concise (1-3 sentences).
