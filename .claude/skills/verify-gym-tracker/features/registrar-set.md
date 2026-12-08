# Registrar un set con "+"

En una tarjeta abierta, el botón naranja "+" registra el set con el peso y las repeticiones de la fila (o los del set fantasma de la última vez). El set aparece hecho en la tarjeta y arranca la barra de descanso.

## Sub-features

- `set.done`: el set queda guardado con `status: 'Done'`.
- `set.descanso`: aparece la barra de descanso.

## How to get to it (user POV)

- **Entrenar** → **Empezar** → elegir día → tocar el nombre del ejercicio → "+".

## Driving it with verificar.mjs

Preconditions: condiciones de partida del índice.

- Acción: `page.tap('.g-ex-card.open .g-confirm-set')`.
- En pantalla: `.g-rest-bar:not(.hidden)` visible.
- En la base: los sets `Done` de esa sesión y ese ejercicio suben exactamente en 1 (`evidencia.json` → `sets_done`).

## Gotchas

- El peso se guarda en kg aunque la fila muestre lbs: `peso` de la base no es el número de la pantalla (`CLAUDE.md` §6).
- La primera tarjeta del seed trae un set ancla oculto (`Pending`, peso 0): por eso se cuentan solo los `Done`.
