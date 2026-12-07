# Quitar un ejercicio de la sesión

El botón de la caneca en la tarjeta abierta pide confirmación y quita el ejercicio de la sesión con todos sus sets. Los ejercicios del directorio no se tocan.

## Sub-features

- `quitar.confirmacion`: aparece la hoja "Quitar ejercicio" con el botón rojo **Quitar**.
- `quitar.base`: se borran los sets del ejercicio en esa sesión y el id sale de `ej_orden`.
- `quitar.pantalla`: la tarjeta desaparece.
- `quitar.error`: si una escritura falla, sale el aviso "Error: quitando ejercicio" (cadena entera dentro de `guard()` desde el 2026-12-07).

## How to get to it (user POV)

- Sesión activa → tocar el nombre del ejercicio → caneca → **Quitar**.

## Driving it with verificar.mjs

Preconditions: condiciones de partida del índice.

- Acción: `page.tap('.g-ex-card.open [aria-label="Quitar ejercicio"]')`, luego `page.tap('.g-modal .g-danger')`.
- En pantalla: `.g-ex-card[data-drag-id="<id>"]` se desprende del DOM.
- En la base: 0 sets de ese ejercicio en la sesión y `ej_orden` sin el id (`evidencia.json` → `antes` y `despues`).

## Gotchas

- `quitar.error` no tiene recorrido: provocar un fallo de IndexedDB desde la página no es fiable. Se comprobó una vez rompiendo el borrado a mano (el recorrido falló, como debía).
- La tarjeta no desaparece si el borrado falla, porque se vuelve a pintar desde la base: un `detached` que no llega es la señal.
