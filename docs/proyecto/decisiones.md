# Registro de decisiones

Formato: fecha, decisión, por qué, lo descartado. Léelo antes de proponer cambiar la arquitectura o una función: aquí está lo que ya se evaluó. Una decisión nueva va al final.

## 2026-07-28 · Nace gym-tracker, separado de habitos-app
- **Por qué:** una revisión maestra de habitos-app encontró ~17 bugs y deudas. Se reescribió desde cero solo para el gimnasio y se migraron 35 sesiones y 578 sets con `data/seed.json`.
- **habitos-app** sigue viva y congelada: no se toca.
- **Mental/hábitos:** fuera del alcance para siempre. Esto es SOLO gym.

## 2026-07-28 · Stack: HTML + CSS + JS vanilla con ES modules, sin dependencias
- **Por qué:** una app de un solo usuario y ~6.000 líneas no necesita compilación. Sin npm (el `package.json` existe solo para `node --test` y `"type": "module"`), sin frameworks, sin bundlers, sin CDN, sin `<script src>` remoto.
- **Fuentes:** sin fuentes *remotas*. Desde 2026-09-26 hay una fuente local (ver abajo).
- **Herramientas de verificación** (Playwright, graphify) no son dependencias: están instaladas en el entorno, no en `package.json`.
- **Revisar si:** se aprueba un servidor (ver `progreso.md`, "Lo que sigue").

## 2026-07-28 · Unidades: guardar en kg, mostrar en lbs, teclear en ambas
- **Por qué:** su gimnasio mezcla equipos en kg y lbs. El toggle recuerda la última unidad usada por ejercicio (`unidad` en el set). Guardar en una sola unidad evita que el histórico sea una mezcla (ya pasó: lección 5).
- **Pendiente:** preferencia de mostrar en kg (pedirá OK de Esteban).

## 2026-07-28 · Descanso: 90 s por defecto, configurable por ejercicio o por sesión
- **Widgets y Live Activities descartados:** imposibles en una PWA de iOS. No se prometen.

## 2026-07-28 · Solo sets `Done` cuentan para PR, volumen y gráficas
- **Por qué:** en habitos-app los `Skipped` contaminaron los PR durante meses. Peso 0 con reps es válido (peso corporal).

## 2026-08-02 · Actualización automática, nunca reinstalar
- **Por qué:** borrar la PWA borra IndexedDB, o sea todo el historial. Seis piezas en `js/swupdate.js` (ver `rutas/arranque-y-actualizaciones.md`) + versión visible y botón manual como salida de emergencia.
- **Auto-activación** si no hay sesión de gym a medias; con sesión a medias se pregunta (recargar a mitad de una serie es peor que esperar).

## 2026-08-12 · Autollenado desde la última sesión, NO plantillas (reemplazada en parte el 2026-11-16)
- **Decisión:** al empezar "Upper A" se proponen los ejercicios y sets de la última sesión finalizada llamada "Upper A". Lo que registre se vuelve el molde de la próxima. **El template ES la sesión anterior.**
- **Descartado:** un CRUD de plantillas. Esteban no quiere nada que crear, nombrar, editar ni mantener. No lo construyas.
- **Reemplaza** la decisión original del 2026-07-28 ("sin plantillas, armar cada sesión a mano").

## 2026-08-12 · Registrar es un botón dedicado por fila; sin chips de estado
- **Por qué:** Esteban: *"el verde de 'hecho' me parece innecesario… es una función heredada de un template de Notion obsoleto"*. Los chips se quitaron, pero la distinción propuesto (`Pending`) / registrado (`Done`) se conserva: sin ella, abrir la app crearía PRs ficticios.
- **Botón y no tocar la fila:** decisión explícita suya, *"más seguro y previene accidentes"*. Editar un set NO lo registra.
- **Descartado:** "toca la fila para registrar" por elegancia.

## 2026-08-12 · Taxonomía cerrada de 18 músculos
- **Por qué:** el selector abierto dejó nacer duplicados (`Aductor`/`Aductores`) y mezclar región y parte contaba sets dos veces. Un nivel de granularidad; se separa un músculo solo si cambia una decisión de entrenamiento. Detalle en `rutas/ejercicios-y-musculos.md`.
- **La migración del historial se ofrece, no se aplica sola.**

## 2026-08-12 · Reordenar con pulsación larga + arrastre
- **Por qué:** los botones ↑/↓ convertían reordenar seis ejercicios en quince toques.
- **Coste aceptado:** no es operable con VoiceOver ni teclado. Si algún día importa, la salida es un modo "reordenar" explícito, no devolver los botones.

## 2026-08-12 · Estética "Vidrio Negro" (reemplazada el 2026-09-26)
- Negro real, material Liquid Glass y acento platino `#EDEDF0`; Esteban eligió platino sobre el naranja heredado. Ver la entrada del 2026-09-26.

## 2026-08-12 · Registro mensual en el vault de Obsidian
- Export mensual → un agente lo vuelca a `20 Areas/Salud/Gym/` del vault Ideaverse según `90 Sistema/Formato Registro Gym.md`. Revisar ese documento antes de tocar el formato del export.

## 2026-08-12 · Ícono
- Su imagen de mancuerna cartoon, sin distorsión, fondo blanco. **No regenerar** iconos ni splashes sin que él lo pida.

## 2026-09-13 · Alarma de descanso por `<audio>` con clip generado, apagable
- **Por qué:** iOS suspende el AudioContext con la pantalla bloqueada; la reproducción de un `<audio>` es lo único que sigue. Cuesta ocupar el reproductor del sistema (puede pausar su música), por eso es la preferencia `alarma_fondo`. Best-effort, no garantizado. Detalle en `rutas/descanso-y-alarma.md`.

## 2026-09-13 · Las tarjetas de ejercicio solo se abren cuando él las toca
- **Por qué:** Esteban: *"es muy molesto… en un momento aleatorio se abre la del primer ejercicio y me desconcentra"*. No devolver ninguna auto-apertura "por comodidad".

## 2026-09-26 · Tema crema/Everforest, sin vidrio, letra Atkinson Hyperlegible Next
- **Decisión:** el mismo sistema de diseño que Plata (su app de finanzas): claro crema con acentos naranjas, oscuro Everforest (github.com/sainnhe/everforest), según el modo del iPhone. Superficies sólidas: se retira el material de vidrio.
- **Por qué:** Esteban tiene astigmatismo. La letra está diseñada para baja visión, y el desenfoque detrás del texto le resta nitidez. Un solo sistema de diseño en sus dos apps.
- **Letra:** archivo local en `fonts/` (licencia OFL), copiado de Plata. No se usa Google Fonts: sería un servicio externo y fallaría sin señal en el gimnasio.
- **Reemplaza** "Vidrio Negro" (2026-08-12). El naranja deja de ser una regresión: vuelve como acento, con la regla de una sola acción principal por pantalla.
- **Se conservan:** sin verde de "hecho", rojo solo para lo destructivo, 44 px de área táctil, campos a 16 px o más, todo el sistema de movimiento.

## 2026-09-26 · Documentación en forma de índice y rutas + graphify
- **Por qué:** el README había crecido a 1.070 líneas (~40.000 tokens) de lectura obligatoria para cualquier tarea. Ahora `CLAUDE.md` es corto, `docs/00-INDICE.md` dice qué ruta leer según la tarea, y graphify (`graphify-out/`) permite ubicar funciones sin abrir archivos. Mismo esquema que Plata.
- **Historial:** pasa a `proyecto/historial.md`; se elimina el segundo commit "registra sha en changelog" de cada entrega (el SHA ya está en `git log`).

## 2026-09-26 · Regla dorada: una sola forma de hacer cada cosa
- **Por qué:** Esteban no revisa código; la única defensa contra que la app se vuelva un revoltijo con cada agente o modelo nuevo es una estructura fija. Está en CLAUDE.md §0 y `docs/convenciones.md`.

## 2026-09-26 · Merge automático por defecto
- **Por qué:** Esteban no quiere gastar un mensaje (y los tokens de releer la conversación) en decir "sí, haz merge". Los agentes unen su rama a `main` cuando las verificaciones pasan. Excepciones en CLAUDE.md §5.

## 2026-10-02 · Reglas de Apple (HIG), compartidas con Plata
- **Por qué:** Esteban instaló la skill [apple-design-skill](https://github.com/NutshellEngineering/apple-design-skill) (copia de las Human Interface Guidelines) y pidió revisar sus dos apps con ella y estandarizar. Las reglas exigibles quedaron en `docs/diseno-ios.md`, **idéntico** en `finanzas-ia` y aquí: un solo sistema visual.
- **Letra:** Atkinson se queda (astigmatismo), pero sigue el tamaño de texto del iPhone (Dynamic Type). Descartado: SF Pro, y los tamaños fijos (Apple los considera falla de accesibilidad).
- **Volver** es un símbolo sin texto (antes "‹ Ejercicios"): Apple pide no rotular Atrás/Cerrar. **Deshacer** ya no tiene reloj.
- **Para después:** volver deslizando desde el borde.
- **La skill** (2,5 MB) vive en la cuenta de Claude de Esteban, no en el repo.

## 2026-10-02 · Hoja de Ajustes y Apariencia elegible
- **Por qué:** Esteban: la alarma de descanso, exportar/importar y la versión "no pegan" al final de Progresión. Ahora viven en una hoja de Ajustes que abre el botón ⚙︎ junto al título (como el engranaje de Plata), con Apariencia y el descanso por defecto.
- **Engranaje y no cuarta pestaña:** Apple reserva la barra de pestañas para secciones principales ("Use a tab bar to support navigation, not to provide actions") y cuatro pestañas aprietan el texto grande. Lo eligió Esteban.
- **Apariencia en localStorage, no en IndexedDB:** hay que saber el modo antes del primer frame (script clásico en el `<head>`), e IndexedDB contesta tarde. Perderla no hace daño: vuelve a Automático. Por eso tampoco va en `PREFS_IMPORTABLES`. Mismo mecanismo que Plata (`js/theme.js` es su copia).
- **Excepción a Apple** ("Avoid offering an app-specific appearance setting"): anotada en `docs/diseno-ios.md`, igual que en Plata.
- **Descanso por defecto** queda en dos lugares (Ajustes y la hoja de descanso de cada ejercicio) porque ambos son naturales: la misma preferencia `rest_default` y los mismos límites.

## 2026-10-04 · El autollenado propone ejercicios, no sets
- **Por qué:** al abrir una tarjeta se veían dos "últimas veces" distintas: los sets propuestos (último *día* igual, p. ej. 60 lbs) y la subtarjeta **Última sesión** (última vez del *ejercicio*, 33.1 lbs). Esteban: la referencia es siempre la última vez del ejercicio, sin importar el día.
- **Qué quedó:** `createSession` sigue usando `autofillPlan` para la lista y el orden de ejercicios, con un ancla oculta por ejercicio; los sets solo aparecen con **Copiar estos sets** o al teclearlos. El contador de la tarjeta cuenta solo registrados.
- **Compatibilidad:** los propuestos de una sesión abierta antes del cambio se ocultan (`isAutofillLeftover`: Pending con orden y `ts` igual al inicio de la sesión); se descartan al finalizar como todo Pending.
- **Descartado:** borrarlos al abrir la app (escritura sobre datos sin que él la pida).

## 2026-10-14 · REA (ingeniería inversa) como herramienta de los agentes

- **Por qué:** Esteban la pidió para analizar cómo funcionan otras apps desde los agentes. [REA](https://github.com/morluto/rea) (MIT) es un servidor MCP con ~210 herramientas (JavaScript, webs, binarios, APK).
- **No rompe "cero dependencias":** es herramienta del agente, no de la app. No entra en `package.json` ni en lo que se publica; GitHub Pages no la sirve.
- **Cómo:** `.mcp.json` con versión fija `rea-agents@6.5.0` (la descarga `npx` al abrir la sesión), `enabledMcpjsonServers: ["rea"]` en `.claude/settings.json` y la skill en `.claude/skills/reverse-engineer-anything/` (con su licencia). Igual que en finanzas-ia.
- **Seguridad:** skill y referencias revisadas sin instrucciones ocultas (prompt injection); el paquete no tiene `postinstall`. Para subir de versión: cambiar el número en `.mcp.json` y revisar la skill de nuevo.

## 2026-10-15 · Rutina de movilidad guiada, con animaciones
- **Qué:** botón **Movilidad** en el inicio de Entrenar que abre una rutina aparte (portada y un paso por pantalla, con animación en bucle). Rutina inicial de Jeremy Ethier más un bloque de equilibrio. Ver `rutas/movilidad.md` y `movilidad/fuentes-y-proceso.md`.
- **La rutina es un archivo (`data/movilidad.json`), no una entidad editable.** Esteban la refina pidiéndoselo a un agente. Coherente con 2026-08-12 (nada que crear, nombrar ni mantener en la app).
- **Solo se guarda el día** (`movilidad_dias` en preferencias, dentro del respaldo). No crea sesiones ni sets: no contamina PR ni volumen, y el formato del export no cambia. Esteban eligió que no aparezca en el registro de Obsidian.
- **WebP animado en `<img>`, no video.** Un `<video>` servido por el service worker puede no reproducirse en Safari, porque Safari pide el video por rangos y la caché responde el archivo entero; además, el modo de bajo consumo de iOS bloquea la reproducción automática. El WebP pesa ~5 veces menos que el GIF original y anima siempre.
- **Las animaciones van dentro de la app** (en la caché, sin señal desde el primer día), elegido por Esteban. Las fuentes (fitnessprogramer, Fitbod, Bend) están acreditadas en el JSON.
- **Descartado:** enlazar las animaciones a la web de origen (necesitaría señal y se rompe si cambian sus enlaces); recortar el video de YouTube (YouTube bloquea las descargas desde la nube); sacar los videos de la app de Bend con ingeniería inversa (no están en su web: vienen de su servidor, detrás de la suscripción).

## 2026-11-12 · Widgets y Live Activities: no existen para una PWA; lo que sí se hizo
- **Hecho comprobado:** en iOS no hay API web para widgets ni Live Activities (WidgetKit y ActivityKit son solo para apps nativas). Safari 26 y 27 no agregan nada de esto ([WebKit, Safari 26](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/), [WWDC26](https://webkit.org/blog/17967/news-from-wwdc26-webkit-in-safari-27-beta/)). El iPhone 11 tampoco tiene Dynamic Island.
- **Lo que se implementó (gratis, sin terceros):** título y cuenta regresiva en el *Now Playing* de la pantalla bloqueada durante el descanso, aprovechando el clip de audio de la alarma (`rutas/descanso-y-alarma.md`). Límites conocidos por reportes de terceros, sin confirmar en su iPhone: la ficha se refresca con retraso y solo existe con la alarma de fondo encendida (que puede pausar la música).
- **Descartado, con la razón:**
  - *App nativa propia* (widget y Live Activity reales): exige un Mac con Xcode y, sin pagar 99 USD al año, reinstalarla cada 7 días. Rompe "cero costos" y "nunca reinstalar".
  - *PushWard* (Live Activities por HTTP, gratis hasta 250 actualizaciones al mes): es un servicio externo y necesita señal. Rompe "cero dependencias externas". Es la única vía a un Live Activity estilo Uber; queda anotada por si Esteban decide aceptar esa dependencia.
  - *Web Push*: necesita un servidor que envíe el aviso; iOS prohíbe los avisos silenciosos y no reemplaza un aviso por otro, así que no sirve de cuenta regresiva.
  - *Notificaciones locales programadas*: la API (Notification Triggers) fue abandonada.
- **Para Plata** sí hay widget real con la app gratuita Scriptable (repo `finanzas-ia`, `docs/rutas/widget.md`): Plata tiene servidor; el gym no.

## 2026-11-12 · Qué se copió de Hevy, Strong y compañía, y qué no
- **Copiado:** aviso de récord al marcar el set (Hevy *Live PR*), −15/+15 en el descanso (Hevy), gráfica con varias métricas (Strong *Focus metric*), racha por semanas (Hevy), dibujo de discos (Strong/Hevy).
- **No copiado, y por qué:** tipos de set (calentamiento, drop, fallo) y RPE agregan un campo por set y cambian el formato del export (lo consume Obsidian): requieren el visto bueno de Esteban. Sugerencia automática de "sube peso" (doble progresión de Hevy Trainer, BWS+, Alpha Progression): exige un rango de repeticiones por ejercicio, que la app no tiene. Ambos quedan en `progreso.md`, "Ideas anotadas".
- Fuentes y detalle: `proyecto/investigacion-2026-11.md`.

## 2026-11-16 · Plantillas fijas por rutina (reemplaza en parte la de 2026-08-12)
- **Por qué:** Esteban: *"hay días que no puedo hacer uno o más ejercicios. La siguiente vez no van a salir, y soy distraído: puedo durar varias sesiones así"*. Con el autollenado, un ejercicio sin sets registrados desaparecía del molde; el aviso de finalizar no bastaba.
- **Qué:** cada rutina puede tener UNA plantilla (ejercicios y orden; pesos y sets no). Si la tiene, al empezar se carga entera. Si no, sigue el autollenado desde la última sesión. La clave es `normalizeKey(nombre)`: "Upper A", "upper a" y "Upper  A" son la misma, y no se puede crear una segunda.
- **Dónde se editan:** solo en **Ejercicios** → **Plantillas** (crear, editar, reordenar arrastrando, borrar). Quitar un ejercicio con la caneca en una sesión NO toca la plantilla. Esteban rechazó un botón en la tarjeta EN CURSO: prefiere una sección propia.
- **Se crean a mano**, no copiando una sesión (decisión suya).
- **Aviso "No lo hiciste la última vez"** en la tarjeta cerrada, con el número de veces seguidas si se acumula (`templates.js › skippedStreak`).
- **Guardado:** preferencia `plantillas` en `PREFS_IMPORTABLES`: entra en el respaldo sin cambiar el esquema ni las sesiones/sets del export. Esteban lo aprobó.
- **Descartado:** "rutina con memoria" (que lo saltado volviera solo, sin plantillas). Se la propuse por cero mantenimiento; Esteban prefirió plantillas fijas.
- **De paso:** `normalizeKey` ahora trata espacios repetidos como uno (su historial tenía "Legs  A").

## 2026-11-16 · Pestaña Ejercicios: Plantillas | Ejercicios, agrupada por grupo muscular
- **Control segmentado** arriba (el de Progresión, `.g-seg`). Arranca en Plantillas.
- **Directorio agrupado por Empuje · Tirón · Core · Pierna** (`muscles.js › exerciseGroup`: gana el grupo con más músculos). La etiqueta vieja `tipo` (Legs/Pull/Push/Upper) estaba mal en muchos ejercicios y ya no se muestra ni se edita; sigue en los datos (no se borró) y `attachExercise` la sigue escribiendo para ordenar el buscador de la sesión.
- **Ficha del ejercicio** como lista de Ajustes de iOS (Nombre, Músculos, Descanso, Plantillas) en lugar de botones punteados con emojis.
- **Un solo buscador de ejercicios** (`ejercicios.js › pickExercise`) para la sesión y para las plantillas.
- **Pendiente de unificar:** hay dos controles segmentados con estilos distintos (`.g-segmented` en Ajustes y `.g-seg`). Anotado en `progreso.md`.

## 2026-11-16 · Revisión de músculos con criterio único
- **Criterio (aprobado por Esteban fila por fila):** cuentan el músculo principal y los ayudantes grandes (tríceps en todo press, bíceps en jalones y remos) y no los que casi no trabajan (isquios y abductores en sentadillas y prensas, Bryanton et al. 2012; lumbares en el RDL). 17 ejercicios cambian (`muscles.js › REVISION_2026_11`).
- **Se borran** Single Leg Extension (duplicado de S/L Extensions) y High-To-Low Cable Fly: 0 sets en toda su historia. Solo si siguen en 0 sets y fuera de toda plantilla al aplicarla.
- **Se ofrece, no se aplica sola** (`main.js › maybeOfferMuscleReview`), después de la migración de agosto. Su decisión queda en `revision_musculos_2026_11`.

## 2026-11-16 · Movilidad 2: el hombro sin duplicar la fisioterapia
- **Contexto:** Esteban tuvo tendinitis y bursitis en ambos hombros; está en fisioterapia (unos 2 meses) y el derecho sigue rígido. Su test (`docs/movilidad/fuentes-y-proceso.md` §7) mostró un déficit de rotación interna del derecho de ~25° y un pinchazo adelante al final de varios rangos.
- **Decisión:** la rutina de movilidad cubre lo que la fisioterapia no: rotación interna (estiramiento cruzado con el omóplato contra la pared, McClure 2007), espalda alta y el resto del cuerpo. **No** lleva ejercicios de fuerza del manguito ni del omóplato mientras su fisio se los dé (rotación externa en banco, T, espantapájaros, nadadores, plancha lateral con rotación, flexiones de omóplato, 3×10): duplicarlos sumaría carga sobre un tejido que aún pincha. Si deja la fisioterapia, se reconsidera.
- **Descartado:** la toalla detrás de la espalda (rotación interna en extensión, justo la posición que le dolía) y, por ahora, el estiramiento de pectoral en el marco de la puerta (puede pinchar adelante). Duración objetivo: unos 25 min, no 45: pesa más la frecuencia.

## 2026-12-07 · Lint con Oxlint y suite de ingeniería
- **Excepción a cero dependencias, autorizada por Esteban:** `oxlint`, `@cloudflare/oxlint-config` y `tsrs` entran solo como `devDependencies` para el lint local y el CI. La app publicada no carga nada de npm, y el CI instala con `npm ci`.
- **Reglas apagadas a propósito** (razón al lado de cada una en `oxlint.config.ts`): `curly`, `prefer-dom-node-append`, `prefer-number-properties`, `consistent-function-scoping`, `prefer-arrow-callback`, `catch-error-name`, `use-unknown-in-catch-callback-variable`, `no-instanceof` y `no-array-filter-map`. `eqeqeq` acepta `== null`.
- **Un solo arnés de navegador:** `scripts/_arnes.mjs`. `capturas-iphone.mjs` sigue siendo el sitio de las capturas; `verificar.mjs` es el de los recorridos que comprueban lo guardado. Se descartó meter los recorridos en capturas porque mezclaba dos preguntas (cómo se ve y qué se guarda) y alargaba cada corrida.
- **Skills del video descartadas por Esteban:** `grill-me` (ya lo cubre la entrevista con recomendación de `CLAUDE.md` §4.2) y las de animación de Emil Kowalski.

