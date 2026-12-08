# Copiar los sets de la última sesión

Dentro de una tarjeta abierta, la subtarjeta "Última sesión" muestra los sets de la vez anterior de ese ejercicio y el botón **⧉ Copiar estos sets**, que los agrega a la sesión como propuestos.

## Sub-features

- `copiar.aviso`: sale el aviso "N sets propuestos".
- `copiar.base`: se guardan N sets nuevos con `status: 'Pending'`.

## How to get to it (user POV)

- Sesión activa → tocar el nombre del ejercicio → **Última sesión** → **⧉ Copiar estos sets**.

## Driving it with verificar.mjs

Preconditions: condiciones de partida del índice. El primer ejercicio del seed tiene sesión previa.

- Acción: `page.tap('.g-ex-card.open .g-last-toggle')`, luego `page.tap('.g-ex-card.open .g-copy-last')`.
- En pantalla: `.toast` con "sets propuestos"; el número se lee del aviso.
- En la base: los sets de ese ejercicio en la sesión suben exactamente en N (`evidencia.json` → `copiados`).

## Gotchas

- Si el ejercicio no tiene sesión previa, la subtarjeta dice "N/A — sin registros previos" y no hay botón: el recorrido falla con un timeout. Es falta del seed, no de la app.
