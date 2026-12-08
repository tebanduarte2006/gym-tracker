# Ruta: calidad y revisión (suite de ingeniería)

## Qué es
El conjunto de herramientas y skills que mantienen el código limpio y prueban que un cambio funciona antes de decir "listo". Se instaló el 2026-12-07, a partir de un video sobre skills para limpiar código generado por IA. Esta ruta es la única fuente para los agentes de este repo: no leen el vault de Obsidian de Esteban, así que todo lo que necesitan está aquí.

Las skills viven en `.claude/skills/` y cada una trae arriba un bloque "Adaptación local" con las reglas de este proyecto. Un agente que no sea Claude puede leer el `SKILL.md` como documento.

## Cuándo se usa cada pieza

| Momento | Pieza | Qué hace |
|---|---|---|
| Siempre, en cada commit | `npm run lint` (Oxlint, preset de Cloudflare, `oxlint.config.ts`) | Atrapa con archivo y línea los patrones de código sucio y los errores típicos. Corre también en el CI. |
| Antes de dar algo por terminado | skill `verify-gym-tracker` → `node scripts/verificar.mjs <recorrido>` | Conduce la app como Esteban, con toques en un iPhone 11 simulado, y compara la pantalla y lo guardado en IndexedDB. |
| Cambio de interfaz | `node scripts/capturas-iphone.mjs` | Capturas en claro, oscuro y texto grande, con las reglas de Apple (`docs/diseno-ios.md`). |
| Al terminar una tarea, en otra conversación | skill `deslop` | Quita comentarios inútiles, defensas sin motivo y anidación de más que dejó el agente. |
| Antes del PR, en otra conversación | skill `thermo-nuclear-code-quality-review` | Revisión estricta de estructura: archivos que crecen, condicionales sueltos, lógica en la capa equivocada. Reporta; lo que cambie datos o pantalla no se aplica desde ahí. |
| Cada tanto, o cuando algo cuesta cambiar | skill `improve-codebase-architecture` (con `codebase-design` y `domain-modeling`) | Informe HTML con candidatos a reorganizar y una ronda de preguntas para Esteban antes de tocar nada. |
| Cuando se agrega una regla nueva al lint | skill `migrate-oxlint-config` | Una regla por commit: se arreglan sus hallazgos o se apaga con su razón al lado. |
| Cuando cambia una función que el mapa cubre | skill `maintain-verification-skill` | Mantiene al día `.claude/skills/verify-gym-tracker/features/`. |
| Solo si Esteban pide un rediseño | skills `impeccable`, `better-interface` (y las `better-*`), `interface-review` | Diseño y revisión de interfaz. Mandan `docs/diseno-ios.md` y el tema actual. Los hooks de Impeccable no están instalados a propósito. |

## Archivos

| Dónde | Qué |
|---|---|
| `oxlint.config.ts` | Reglas del lint. Cada regla apagada lleva su razón. |
| `package.json` → `devDependencies` | `oxlint`, `@cloudflare/oxlint-config`, `tsrs`. Excepción a "cero dependencias" autorizada por Esteban el 2026-12-07: solo para el lint, la app publicada no carga nada de npm (`decisiones.md`). |
| `scripts/_arnes.mjs` | Arnés compartido: servir el repo, cargar Playwright, restaurar el seed, arrastrar con el dedo, leer IndexedDB. Es la única forma; no se crea otra. |
| `scripts/verificar.mjs` | Recorridos de funciones con prueba en la base. |
| `scripts/capturas-iphone.mjs` | Capturas y reglas de Apple. |
| `.claude/skills/verify-gym-tracker/` | Cómo verificar y el mapa de funciones cubiertas. |

## Reglas que no se rompen
- Lint, pruebas y sintaxis en verde antes de cada commit: `npm test && npm run check && npm run lint`.
- Una promesa que no se espera a propósito se marca con `void`. Si alimenta la interfaz o escribe en IndexedDB, va dentro de `guard()` (`convenciones.md`).
- Una regla del lint no se apaga para que pase un cambio: se arregla el código o se apaga en `oxlint.config.ts` con su razón, en su propio commit.
- `deslop` y la revisión estricta se corren en una conversación distinta de la que escribió el código.
- Ninguna skill de esta suite cambia el stack congelado (`CLAUDE.md` §6).

## Cómo probar
- `npm run lint` da 0 hallazgos.
- `node scripts/verificar.mjs todos` da `OK` en los cuatro recorridos. En el PC de Esteban: `PW_CHANNEL=chrome` delante y Playwright instalado con `npm i -g playwright`.

## Lecciones que aplican
44 (nada táctil se prueba con el ratón).
