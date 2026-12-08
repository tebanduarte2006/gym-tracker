# Graph Report - gym-tracker  (2026-12-07)

## Corpus Check
- 67 files · ~118,852 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .css 1)

## Summary
- 639 nodes · 2008 edges · 34 communities (29 shown, 5 thin omitted)
- Extraction: 86% EXTRACTED · 14% INFERRED · 0% AMBIGUOUS · INFERRED: 283 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b962e625`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Archivos y funciones
- importer.js
- progresion.js
- audio.js
- Reglas obligatorias
- enableDragOrder
- Registro de decisiones
- _arnes.mjs
- 00-INDICE.md
- manifest.json
- gym-tracker: reglas para agentes
- Guía de vibe coding para gym-tracker
- Pruebas en el iPhone
- movilidad.js
- package.json
- Progreso
- el
- Ruta: datos, IndexedDB y respaldos
- Índice: por dónde empezar según la tarea
- boot
- Ruta: movilidad (rutina guiada con animaciones)
- Ruta: progresión, estadísticas y cálculos
- Ruta: publicar y verificar
- README.md
- rea
- theme.js
- sw.js
- Investigación 2026-11: apps de gimnasio y widgets en iOS
- Movilidad: fuentes, evidencia y cómo mejorar la rutina
- Ruta: calidad y revisión (suite de ingeniería)
- Ruta: interfaz y diseño
- ref_node_url
- entrenar.js
- Convenciones: una sola forma de hacer cada cosa

## God Nodes (most connected - your core abstractions)
1. `el()` - 82 edges
2. `guard()` - 54 edges
3. `clear()` - 38 edges
4. `toast()` - 38 edges
5. `dbGetAll()` - 35 edges
6. `Registro de decisiones` - 32 edges
7. `buildExerciseCard()` - 30 edges
8. `sheet()` - 30 edges
9. `Archivos y funciones` - 30 edges
10. `normalizeKey()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `Reglas` --references--> `beep()`  [INFERRED]
  docs/rutas/movilidad.md → js/audio.js
- `D8. "Deshacer" no se va con un reloj` --references--> `toast()`  [INFERRED]
  docs/diseno-ios.md → js/dom.js
- `Reglas que no se rompen` --references--> `guard()`  [INFERRED]
  docs/rutas/calidad-y-revision.md → js/dom.js
- `D6. Reducir movimiento` --references--> `sinMovimiento()`  [INFERRED]
  docs/diseno-ios.md → js/dom.js
- `2026-11-16 · Plantillas fijas por rutina (reemplaza en parte la de 2026-08-12)` --references--> `normalizeKey()`  [INFERRED]
  docs/proyecto/decisiones.md → js/format.js

## Import Cycles
- None detected.

## Communities (34 total, 5 thin omitted)

### Community 0 - "Archivos y funciones"
Cohesion: 0.10
Nodes (44): Archivos y funciones, Cómo probar, Directorio por grupo muscular (2026-11-16), graphify, Lecciones que aplican, Plantillas (2026-11-16), Qué es, Revisión de noviembre de 2026 (+36 more)

### Community 1 - "importer.js"
Cohesion: 0.18
Nodes (11): ALARM_PATTERN_SEC, KG_PER_LB, buildExport(), EXPORT_VERSION, normalizeBackup(), parseMuscles(), PREFS_IMPORTABLES, toKg() (+3 more)

### Community 2 - "progresion.js"
Cohesion: 0.11
Nodes (52): 2026-10-04 · El autollenado propone ejercicios, no sets, Historial de cambios, Algoritmos de progresión publicados, Cómo funcionan las apps de gimnasio, Qué evitar (quejas de usuarios), Cómo probar, Archivos y funciones, Gráfica del ejercicio (2026-11-12) (+44 more)

### Community 3 - "audio.js"
Cohesion: 0.13
Nodes (35): Alarma de descanso (reescrita el 2026-09-13), Archivos y funciones, Barra de descanso, reloj de la tarjeta y pantalla bloqueada (2026-11-12), Cómo probar, graphify, Lecciones que aplican, Qué es, Reglas de producto (+27 more)

### Community 4 - "Reglas obligatorias"
Cohesion: 0.10
Nodes (20): Cómo traducir la HIG a una app web, D10. No confirmar lo que se puede deshacer, D11. El color nunca es la única señal, D12. Cada control propio tiene estado presionado y nombre para VoiceOver, D13. Márgenes seguros y barra de estado visible, D14. Textos: sentence case en español, verbos en los botones y errores que dicen cómo arreglar, D1. Área táctil de 44×44, o 28×28 si es una excepción anotada, D2. El texto sigue el tamaño elegido en el iPhone (Dynamic Type) (+12 more)

### Community 5 - "enableDragOrder"
Cohesion: 0.12
Nodes (23): Archivos y funciones, Cómo probar, Gestos táctiles en iOS (leer antes de tocar cualquier gesto), graphify, Lecciones que aplican, Qué es, Reordenar arrastrando (`js/ui/dragorder.js`), Ruta: reordenar arrastrando y gestos táctiles en iOS (+15 more)

### Community 6 - "Registro de decisiones"
Cohesion: 0.06
Nodes (31): 2026-07-28 · Descanso: 90 s por defecto, configurable por ejercicio o por sesión, 2026-07-28 · Nace gym-tracker, separado de habitos-app, 2026-07-28 · Solo sets `Done` cuentan para PR, volumen y gráficas, 2026-07-28 · Stack: HTML + CSS + JS vanilla con ES modules, sin dependencias, 2026-07-28 · Unidades: guardar en kg, mostrar en lbs, teclear en ambas, 2026-08-02 · Actualización automática, nunca reinstalar, 2026-08-12 · Autollenado desde la última sesión, NO plantillas (reemplazada en parte el 2026-11-16), 2026-08-12 · Estética "Vidrio Negro" (reemplazada el 2026-09-26) (+23 more)

### Community 7 - "_arnes.mjs"
Cohesion: 0.11
Nodes (26): Reglas, ref_node_child_process, ref_node_fs, ref_node_http, ref_node_module, ref_node_os, ref_node_path, abrirNavegador() (+18 more)

### Community 9 - "manifest.json"
Cohesion: 0.17
Nodes (11): background_color, description, display, icons, lang, name, orientation, scope (+3 more)

### Community 10 - "gym-tracker: reglas para agentes"
Cohesion: 0.20
Nodes (10): 0. Regla dorada: estandarizar (antes de escribir una línea), 1. Quién es el dueño y qué quiere, 2. Cómo comunicarte con Esteban, 3. Ahorro de tokens: lee solo lo necesario, 4. Flujo de trabajo estándar, 5. Merge automático: autorización permanente de Esteban, 7. graphify (mapa del código, ahorra tokens), 8. Comandos (+2 more)

### Community 11 - "Guía de vibe coding para gym-tracker"
Cohesion: 0.20
Nodes (10): 0. La idea en una frase, 1. Cómo pedir algo: cuatro partes, 2. Pasos pequeños y verificables, 3. La documentación que el agente mantiene, 4. Git sin tecnicismos: nunca perder trabajo, 5. Verificar sin saber programar, 6. Patrones de falla y cómo detectarlos, 7. Plantilla para pedir una función nueva (+2 more)

### Community 12 - "Pruebas en el iPhone"
Cohesion: 0.12
Nodes (16): Actualizaciones (nunca reinstalar), Ajustes y Apariencia (2026-10-02), Arranque, Buscador, récords, descanso y discos (pendiente, 2026-11-12), Descanso y alarma, Entrenar, Movilidad 3: rotación interna y aductores (pendiente, 2026-11-19), Movilidad con énfasis en el hombro (pendiente, 2026-11-16) (+8 more)

### Community 13 - "movilidad.js"
Cohesion: 0.22
Nodes (22): Archivos y funciones, dayKey(), addMobilityDay(), buildSteps(), dosisText(), estimateMinutes(), MOBILITY_PREF, validateRoutine() (+14 more)

### Community 14 - "package.json"
Cohesion: 0.12
Nodes (15): description, devDependencies, @cloudflare/oxlint-config, oxlint, tsrs, name, private, scripts (+7 more)

### Community 15 - "Progreso"
Cohesion: 0.29
Nodes (6): Estado (2026-11-16), Ideas anotadas (sin compromiso; requieren OK de Esteban), Lo que sigue, Pendiente de probar en el iPhone (Esteban), Pendientes técnicos conocidos, Progreso

### Community 16 - "el"
Cohesion: 0.14
Nodes (60): 6. Reglas técnicas (resumen; detalle en `docs/convenciones.md`), Dónde va cada cosa, Archivos y funciones, Cómo construirla, dbBulkImport(), dbDelete(), dbDeleteSessionCascade(), dbGet() (+52 more)

### Community 17 - "Ruta: datos, IndexedDB y respaldos"
Cohesion: 0.25
Nodes (8): Cómo probar, Esquema IndexedDB (`gymtracker-db` v1), graphify, Lecciones que aplican, Qué es, Reglas, Riesgo abierto, Ruta: datos, IndexedDB y respaldos

### Community 18 - "Índice: por dónde empezar según la tarea"
Cohesion: 0.33
Nodes (6): Antes de escribir código, Documentos para Esteban (lenguaje sencillo), Mantener este índice, Memoria del proyecto, Referencias viejas "README §N", Índice: por dónde empezar según la tarea

### Community 19 - "boot"
Cohesion: 0.09
Nodes (36): Lecciones aprendidas, Actualizaciones automáticas (nunca hay que reinstalar la PWA), Archivos y funciones, Arranque (por qué index.html NO está vacío), Cómo probar, graphify, Lecciones que aplican, Qué es (+28 more)

### Community 20 - "Ruta: movilidad (rutina guiada con animaciones)"
Cohesion: 0.33
Nodes (6): Cómo probar, graphify, Lecciones que aplican, Qué es, Reglas, Ruta: movilidad (rutina guiada con animaciones)

### Community 21 - "Ruta: progresión, estadísticas y cálculos"
Cohesion: 0.29
Nodes (6): Cómo probar, graphify, Lecciones que aplican, Qué es, Reglas, Ruta: progresión, estadísticas y cálculos

### Community 22 - "Ruta: publicar y verificar"
Cohesion: 0.33
Nodes (6): Cómo se publica hoy, Lecciones que aplican, Pasos de cada entrega, Ruta: publicar y verificar, Verificar en el iPhone (lo hace Esteban), Verificar en navegador

### Community 23 - "README.md"
Cohesion: 0.20
Nodes (6): 1. Cada pedido tiene cuatro partes, 2. Rutina de cada sesión, 3. Señales de alarma, Cómo trabajar en este proyecto (vibe coding, lo esencial), Estado, Gym Tracker

### Community 25 - "theme.js"
Cohesion: 0.33
Nodes (9): applyThemePreference(), darkModeQuery(), readThemePreference(), saveThemePreference(), startThemeSync(), THEME_COLORS, THEME_LABELS, THEME_STORAGE_KEY (+1 more)

### Community 28 - "Movilidad: fuentes, evidencia y cómo mejorar la rutina"
Cohesion: 0.20
Nodes (10): 1. Proceso estándar para cambiar la rutina, 2. Evidencia (qué sabemos y qué no), 3. Dónde conseguir animaciones (de mejor a peor), 4. Sacar el contenido de un video sin verlo, 5. Ideas para después (sin compromiso), 6. Registro de cambios de la rutina, 7. Hombros de Esteban: test y fisioterapia (2026-11-16), Movilidad: fuentes, evidencia y cómo mejorar la rutina (+2 more)

### Community 29 - "Ruta: calidad y revisión (suite de ingeniería)"
Cohesion: 0.25
Nodes (7): Archivos, Cuándo se usa cada pieza, Cómo probar, Lecciones que aplican, Qué es, Reglas que no se rompen, Ruta: calidad y revisión (suite de ingeniería)

### Community 30 - "Ruta: interfaz y diseño"
Cohesion: 0.25
Nodes (8): Archivos, Cómo probar, graphify, Lecciones que aplican, Pendiente de confirmar en el iPhone, Qué es, Ruta: interfaz y diseño, Tokens (usa estos nombres; no hay otros)

### Community 33 - "entrenar.js"
Cohesion: 0.10
Nodes (50): Reglas de código, Agregar ejercicio, récords y discos (2026-11-12), Archivos y funciones, graphify, Las tarjetas de ejercicio NO se abren solas (2026-09-13), Lecciones que aplican, Modelo de sets: propuesto vs registrado (leer antes de tocar `entrenar.js`), Qué es (+42 more)

### Community 34 - "Convenciones: una sola forma de hacer cada cosa"
Cohesion: 0.33
Nodes (5): Commits y ramas, Convenciones: una sola forma de hacer cada cosa, Instrucciones para Esteban, Mapa de archivos, Verificar (no negociable)

## Knowledge Gaps
- **217 isolated node(s):** `npx`, `PULSOS`, `MESES`, `TABS`, `RENOMBRES` (+212 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 229 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Registro de decisiones` connect `Registro de decisiones` to `00-INDICE.md`, `progresion.js`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Why does `el()` connect `el` to `Archivos y funciones`, `entrenar.js`, `progresion.js`, `audio.js`, `enableDragOrder`, `movilidad.js`, `boot`, `theme.js`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Why does `Historial de cambios` connect `progresion.js` to `Archivos y funciones`, `entrenar.js`, `audio.js`, `00-INDICE.md`, `el`, `boot`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `el()` (e.g. with `6. Reglas técnicas (resumen; detalle en `docs/convenciones.md`)` and `Dónde va cada cosa`) actually correct?**
  _`el()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `guard()` (e.g. with `6. Reglas técnicas (resumen; detalle en `docs/convenciones.md`)` and `Dónde va cada cosa`) actually correct?**
  _`guard()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `clear()` (e.g. with `Historial de cambios` and `Reglas (2026-09-13)`) actually correct?**
  _`clear()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `npx`, `PULSOS`, `MESES` to the rest of the system?**
  _217 weakly-connected nodes found - possible documentation gaps or missing edges._