# Progreso

## Estado (2026-11-16)
App completa y en uso diario en el iPhone 11 de Esteban, publicada en GitHub Pages. Entrenar con autollenado, registro por botón, cardio, descanso con alarma, reordenar arrastrando, directorio de ejercicios con 18 músculos, Progresión con PR, gráfica, sets por músculo y exportar/importar. 101 pruebas automáticas. Desde el 2026-11-12: buscador de ejercicios sobre el teclado, aviso de récord, descanso con −15/+15 y reloj por ejercicio de un toque, discos dibujados, gráfica con tres métricas y ficha en la pantalla bloqueada. Desde el 2026-11-16: plantillas fijas por rutina (**Ejercicios** → **Plantillas**), aviso de ejercicio saltado, directorio por grupo muscular y revisión de músculos. El detalle de cada entrega está en `historial.md`.

## Lo que sigue
- **Refinar la rutina de movilidad** con el uso (pedido de Esteban, 2026-10-15; versión 2 con énfasis en el hombro el 2026-11-16; versión 3 el 2026-11-19: rotación interna de lado y aductores). Proceso, fuentes, su test de hombro y los candidatos a recortar si se le hace larga en `docs/movilidad/fuentes-y-proceso.md`. La versión 2 le tomó unos 20 minutos (2026-11-19). Pendiente: que confirme que entiende y le sirven los dos ejercicios nuevos.
- **Volver deslizando desde el borde izquierdo** (Apple lo espera; las PWA instaladas no lo traen). Esteban lo dejó para después el 2026-10-02: choca con el arrastre para reordenar. Ya estaba anotado abajo como "Sin historial del navegador".
- **Respaldo de datos fuera del teléfono** (en evaluación, 2026-09-26): hoy todo vive en IndexedDB del iPhone y exportar en la PWA instalada no está verificado. Opciones evaluadas con Esteban; la decisión quedará en `decisiones.md`.

## Pendiente de probar en el iPhone (Esteban)
- La rutina de movilidad 2 del 2026-11-16 (sección **Movilidad con énfasis en el hombro**) y la del 2026-10-15: que las animaciones se muevan (también con el modo de bajo consumo), que suene el final del cronómetro y que funcione sin señal (`docs/esteban/pruebas-iphone.md`, **Movilidad**).
- Que la alarma de descanso suene con la pantalla bloqueada (verificada solo en Chromium). Si no suena, la siguiente parada es Web Push, que exige un servidor.
- Que **Exportar** funcione con la app instalada (en modo standalone iOS puede ignorar `<a download>` sin avisar).
- El tema nuevo (crema/Everforest) en claro y oscuro, con la letra nueva.
- Ajustes (⚙︎) y Apariencia del 2026-10-02: forzar Claro u Oscuro y que se mantenga al reabrir.
- Las reglas de Apple del 2026-10-02: texto grande desde **Settings**, Volver con ‹ y Deshacer que no se va solo (`docs/esteban/pruebas-iphone.md`).

- Lo del 2026-11-12 (teclado del buscador, pantalla bloqueada, récords, discos): lista en `docs/esteban/pruebas-iphone.md`.
- Plantillas y revisión de músculos del 2026-11-16: aceptar la revisión al abrir, crear sus plantillas, arrastrar en el editor con el pulgar (`docs/esteban/pruebas-iphone.md`, **Plantillas**).

## Pendientes técnicos conocidos
- **Lo tecleado se pierde al reordenar o agregar ejercicio.** `refreshExercises()` reconstruye la lista entera, así que un peso a medio escribir en otra tarjeta se borra. Detectado 2026-08-02; exige reescribir el render de la lista.
- **Deshacer un registro no para el descanso.** Cancelar siempre rompería el caso de corregir un set viejo mientras descansas del último; habría que recordar qué set arrancó el descanso.
- Sin historial del navegador: el gesto "atrás" del iPhone sale de la app en vez de volver de un detalle (requiere la History API).
- Reordenar no es accesible con VoiceOver ni teclado. Salida: un modo "reordenar" explícito.
- Áreas táctiles por debajo de 44 px a propósito: toggle lbs/kg (36×38), pastillas de filtro (38 de alto), 🗑 de quitar ejercicio (37 de ancho, estrecho a propósito). Medido 2026-09-13; si alguna estorba, se sube.

- **Dos controles segmentados distintos:** `.g-segmented` (Ajustes, elegido invertido) y `.g-seg` (Progresión y Ejercicios, elegido en superficie). Hay que dejar uno en todo el proyecto.
- **Revisión de arquitectura del 2026-12-07** (skill `improve-codebase-architecture`, sin aplicar: espera la ronda de preguntas con Esteban). Recomendado primero: un módulo puro de historial ("qué sets cuentan" y "qué sesión está cerrada" se recalculan en unos 19 sitios de cinco archivos, y `ejercicios.js` ya documenta un récord distinto entre pantallas por eso). Luego: el ciclo de vida de la sesión (el set ancla se escribe en dos sitios y se reconoce en un tercero; toca la excepción de `CLAUDE.md` §5), la política de descanso (límites 10 a 3600 y 90 por defecto copiados en cuatro archivos) y el ciclo de imports `ejercicios.js` ↔ `plantillas.js`. Partir `entrenar.js` (1.720 líneas) va después de esos. La divergencia de la fila "Plantilla · N" ya se corrigió.
- **Un aviso tapa el botón principal de una hoja.** Si se abre una confirmación mientras sigue en pantalla un aviso (por ejemplo "Tu último Legs: 6 ejercicios" al empezar), el aviso queda encima del botón rojo **Quitar** y tapa su texto. `.toast` no tiene `pointer-events: none`, así que mientras el aviso esté, un toque en el centro del botón probablemente cae en el aviso (inferencia del CSS; Playwright esperó a que se fuera y por eso el recorrido pasó). Detectado el 2026-12-07 por `node scripts/verificar.mjs quitar-ejercicio` (captura `quitar-ejercicio-confirmacion.png`). Salida probable: subir el aviso cuando hay una hoja abierta.
- **Parpadeo negro cada segundo en el inicio (2026-12-08, sin causa confirmada).** Esteban abrió la app, sin sesión abierta, y la pantalla parecía recargarse y ponerse negra cada segundo. Se fue sola al cerrar la app (deslizarla hacia arriba) y abrirla de nuevo, antes de cualquier cambio de código. En Chromium con iPhone 11 simulado (sitio publicado, claro y oscuro, inicio y sesión abierta) no se reprodujo: una sola navegación y lo único que cambia en el DOM es el cronómetro de la sesión. Hipótesis principal (inferencia, sin prueba): el cambio de versión del service worker (`js/swupdate.js`: `SKIP_WAITING` → `controllerchange` → `location.reload()`) quedó repitiéndose en iOS; una recarga de la PWA instalada se ve como un pantallazo negro. Si se repite: (1) que Esteban diga en qué pantalla y si es la pantalla entera; (2) mirar **Ajustes** → **VERSIÓN** antes y después de cerrar la app; (3) revisar si `onNewVersionReady` o `controllerchange` se disparan en bucle. Remedio inmediato para Esteban: cerrar la app desde el selector de apps y abrirla otra vez (nunca borrarla).
- La etiqueta vieja `tipo` de cada ejercicio ya no se muestra; solo ordena el buscador de la sesión. Si algún día estorba, el buscador puede ordenar por la plantilla de la rutina.

## Ideas anotadas (sin compromiso; requieren OK de Esteban)
- Desde la investigación de 2026-11 (`proyecto/investigacion-2026-11.md`): tipos de set (calentamiento, drop, fallo) y RPE (cambian el export); sugerencia de "sube peso" por doble progresión (exige rango de reps por ejercicio); tabla de récords por número de repeticiones (Strong); informe mensual (Hevy); series por músculo contando los secundarios a media serie (Boostcamp).
- Live Activity real con PushWard (servicio externo gratis hasta 250 actualizaciones al mes): rompe "cero dependencias"; solo si Esteban lo acepta (`decisiones.md`, 2026-11-12).
- Preferencia para mostrar en kg (hoy siempre lbs).
- Gráfica de volumen por sesión además del peso máximo.
- Series de calentamiento aparte, superseries y RPE (evaluados 2026-08-12: los tres agregan un campo por set).
- Recordatorio de exportar si el último export tiene más de 30 días.
- Editar sets de sesiones finalizadas (en la sesión activa ya se puede).
- Progresión de cardio en el tiempo, si acumula datos.
