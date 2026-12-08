---
name: verify-gym-tracker
description: Use when a gym-tracker change must be proven in the real app before saying it is done - registering sets, removing an exercise, copying last session's sets, any IndexedDB write, or when an agent is about to claim "listo" without driving the PWA like Esteban does on his iPhone.
---

# Verificar gym-tracker

Prueba una función como la usa Esteban: abre la PWA en un iPhone 11 simulado (táctil), hace la acción con toques y comprueba dos cosas, lo que se ve en pantalla y lo que quedó guardado en IndexedDB. Un "ya quedó" sin esta evidencia no vale (`CLAUDE.md` §4.4).

El arnés es uno solo: `scripts/_arnes.mjs` (servidor, Playwright, seed, dedo). Lo usan `scripts/verificar.mjs` (recorridos de funciones) y `scripts/capturas-iphone.mjs` (capturas y reglas de Apple). No se crea un tercer servidor ni otro arnés.

## Arrancar

No hay servidor que dejar corriendo: cada comando sirve el repo en un puerto libre de `127.0.0.1` y lo cierra al terminar.

- Requisito: Playwright. En la nube viene global. En local: `npm i -g playwright` una vez, y anteponer `PW_CHANNEL=chrome` para usar el Chrome instalado (así no se baja el Chromium de Playwright).
- Listo significa que `doctor` sale con `OK`.

## Doctor

```bash
node scripts/verificar.mjs doctor
```

Comprueba que `CACHE` de `sw.js` y `APP_VERSION` de `js/swupdate.js` coinciden, que la app carga sin errores de consola y que IndexedDB abre. Córrelo primero y cada vez que algo se vea raro.

## Conducir

```bash
node scripts/verificar.mjs <recorrido> [carpeta de evidencia]
node scripts/verificar.mjs todos
```

Cada recorrido abre un contexto nuevo del navegador con la base vacía, restaura `data/seed.json`, empieza la sesión repitiendo el primer día y abre la primera tarjeta. Los recorridos están en `features/`. Los selectores son clases estables de la app (`.g-ex-card`, `.g-confirm-set`, `[aria-label="Quitar ejercicio"]`) y el id del ejercicio sale de `data-drag-id`.

Para una función que todavía no tiene recorrido: agrégalo a `scripts/verificar.mjs` (mismo molde: acción con `page.tap`, foto antes y después, comprobación en la base con `leerAlmacen`) y su archivo en `features/`. Los gestos se prueban con `arrastrarConDedo`, nunca con el ratón (`docs/rutas/gestos-y-reordenar.md`).

## Evidencia

- Va a la carpeta temporal del sistema: `<temp>/verificar-gym-tracker/<fecha>/`, con una captura por paso y `evidencia.json` (lo que había en la base antes y después). El comando imprime la ruta exacta.
- Una prueba válida recorre el camino del usuario (toques en la pantalla), no llama funciones internas, y compara el estado guardado, no solo la pantalla final.
- Lo que solo confirma el iPhone real (Wake Lock, sonido con la pantalla bloqueada, instalación, actualización del service worker en el teléfono) no se da por verificado aquí: va como pendiente en `docs/esteban/pruebas-iphone.md`.
- Cambios de interfaz: además, `node scripts/capturas-iphone.mjs` (claro, oscuro y texto grande; revisa áreas de 44 y tamaño de letra).

## Limpiar

El script cierra su navegador y su servidor aunque un recorrido falle. No mata procesos por nombre. La evidencia no se borra: queda en la carpeta impresa.

## Mapa de funciones

`features/README.md` lista lo cubierto. Si un recorrido falla porque al seed le falta algo, el fallo se reporta y la razón va a los `Gotchas` de esa función: nunca se debilita el recorrido para que pase. Para mantener el mapa al día: skill `maintain-verification-skill`.
