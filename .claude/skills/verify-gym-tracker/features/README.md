# Mapa de verificación de gym-tracker

Fuente mantenida para probar lo que Esteban ve y usa. Lee este índice antes de conducir la app y usa el archivo de la función como receta.

## Condiciones de partida

- Cada recorrido abre un contexto nuevo de Playwright (iPhone 11, táctil) con IndexedDB vacía, así que nunca comparte datos con otra corrida ni con el teléfono.
- Restaura `data/seed.json` desde la oferta de la primera apertura y acepta las dos ofertas de músculos (`restaurarSeed` en `scripts/_arnes.mjs`).
- Empieza la sesión con **Empezar** → primer día de la lista y abre la primera tarjeta.
- Corre `node scripts/verificar.mjs doctor` primero.

## Funciones con recorrido

| Función | Archivo | Comando |
|---|---|---|
| Registrar un set con "+" | [registrar-set.md](registrar-set.md) | `node scripts/verificar.mjs registrar-set` |
| Quitar un ejercicio de la sesión | [quitar-ejercicio.md](quitar-ejercicio.md) | `node scripts/verificar.mjs quitar-ejercicio` |
| Copiar los sets de la última sesión | [copiar-sets.md](copiar-sets.md) | `node scripts/verificar.mjs copiar-sets` |

## Funciones cubiertas por las capturas

`node scripts/capturas-iphone.mjs` ya recorre y comprueba, en claro y oscuro: movilidad (portada, paso, cronómetro y "continuar"), descanso (+15 y descanso por ejercicio), discos ("Por lado"), agregar ejercicio (la tercera fila del buscador), plantillas (crear, reordenar con el dedo, guardar), progresión y Ajustes (forzar claro u oscuro). Si una de esas cambia, esa es su prueba; si necesita comprobar la base, se le hace recorrido aquí.

## Reglas de prueba

- Captura la acción y el estado resultante, no solo la pantalla final.
- Toda escritura se confirma con una segunda vista: `leerAlmacen(page, '<almacén>')`.
- Un camino que no se pudo recorrer se reporta con el paso intentado y la condición que faltó; no se da por verificado por otro camino.

## Contrato de cada archivo

Título H1 y un párrafo con lo que ve el usuario. Luego, en este orden: `Sub-features`, `How to get to it (user POV)`, `Driving it with verificar.mjs` (empieza con `Preconditions:`) y `Gotchas`.
