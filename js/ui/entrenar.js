// entrenar.js — Tab 1: sesión activa, historial de sesiones, cardio.
//
// Decisiones clave (ver docs/rutas/entrenar.md y docs/proyecto/lecciones.md):
// · Render QUIRÚRGICO: agregar un set o cambiar un status actualiza solo la
//   card afectada. La app vieja re-renderizaba toda la lista y colapsaba las
//   cards en pleno entrenamiento.
// · Rest timer por timestamp (resttimer.js) + beep Web Audio + Wake Lock.
// · Al finalizar, los sets Pending se ELIMINAN de verdad (la vieja avisaba
//   "se descartarán" pero los dejaba en la DB).

import { el, clear, toast, guard } from '../dom.js';
import {
  dbGetAll, dbGetAllBy, dbPut, dbDelete, dbDeleteSessionCascade, prefGet, prefSet
} from '../db.js';
import {
  fmtWeight, fmtDateShort, fmtDateLong, fmtDuration, fmtInt, kgToLbs,
  inputToKg, parseDecimal, normalizeKey, tsToDatetimeLocal, dayKey, fmtClock
} from '../format.js';
import {
  STATUS, visibleSets, isAutofillLeftover, volumeKg, sessionTs, suggestNextSet, autofillPlan,
  sessionName, weekSummary, prKind, weekStreak
} from '../stats.js';
import { plateBreakdown, plateSummary, nearestLoadable, DEFAULT_BAR_LBS } from '../plates.js';
import { startRest, stopRest, adjustRest, restActive, restState, bindRestUI } from '../resttimer.js';
import { keepAwake, releaseAwake } from '../wakelock.js';
import { ICON, backButton } from './icons.js';
import { sheet, confirmAction, confirmRow, attachSuggest, once } from './modals.js';
import { showNewExerciseModal, openEditMusclesModal, pickExercise } from './ejercicios.js';
import { enableDragOrder } from './dragorder.js';
import { TEMPLATES_PREF, sanitizeTemplates, findTemplate, templateExerciseIds, skippedStreak } from '../templates.js';
import { renderMobility, mobilityProgress } from './movilidad.js';
import { MOBILITY_PREF } from '../mobility.js';

const DEFAULT_REST = 90;

let _ack = null;                    // sesión activa ya "reconocida" en esta apertura
let _sessionTimerId = null;
let _openEj = new Set();            // cards abiertas (persiste entre refreshes)
let _restOverrides = {};            // ejId → sec, solo esta sesión (en memoria)
let _restDefault = DEFAULT_REST;
let _barras = {};                   // pref `barras`: ejId → lbs de la barra (0 = sin barra)
let _dragOff = null;              // desactivador del arrastre del render actual
let _finArrastre = 0;             // instante del último arrastre (ver head.click)
// Cuántas veces seguidas se saltó cada ejercicio en esta rutina (ejId → n). Se
// calcula UNA vez por sesión: depende solo de sesiones ya finalizadas, y leer
// todos los sets en cada vuelta al tab sería tirar lecturas.
let _saltados = { sesionId: null, porEj: new Map() };

// ─── Entry point ──────────────────────────────────────────────────────────────
// DEVUELVE una promesa que resuelve cuando la pantalla ya tiene su contenido.
// `main.js` la encadena para pintar el tab oculto y revelarlo entero: sin esto,
// cambiar de pestaña enseñaba el panel vacío y el contenido caía encima uno o
// dos frames después — el "flash" que reportó Esteban. Las funciones de abajo
// devuelven sus propias promesas por la misma razón.
export function renderEntrenar(panel) {
  clear(panel);
  stopSessionTimer();
  return guard(Promise.all([dbGetAll('sesiones'), prefGet('rest_default', DEFAULT_REST), prefGet('barras', {})]), 'cargando sesiones')
    .then(([sesiones, restDef, barras]) => {
      _restDefault = Number(restDef) || DEFAULT_REST;
      _barras = barras && typeof barras === 'object' ? barras : {};
      const activa = sesiones.find((s) => s.finalizada !== true);
      if (activa) {
        if (_ack === activa.id) return renderActiveSession(panel, activa);
        return promptResume(panel, activa);
      }
      _ack = null;
      releaseAwake();
      return renderStartScreen(panel, sesiones);
    });
}

// ─── Pantalla inicial (sin sesión activa) ─────────────────────────────────────
// Texto del botón de movilidad: a medias manda, después si ya la hizo hoy.
function mobilityLabel(dias) {
  const prog = mobilityProgress();
  if (prog) return 'Movilidad · continuar (' + prog.paso + ' de ' + prog.total + ')';
  if (Array.isArray(dias) && dias.includes(dayKey(Date.now()))) return 'Movilidad · hecha hoy';
  return 'Movilidad';
}

// Resumen de la semana + tira de actividad de 7 días.
// La pantalla de inicio era un 70% de negro vacío: el botón de empezar, tres
// tarjetas y nada más. Esto lo llena con lo único que merece ocupar sitio ahí,
// que es saber cómo vas — y sale de datos que ya existían sin pedir nada nuevo.
// `movilidad`: días 'YYYY-MM-DD' con la rutina de movilidad hecha. Van como un
// segundo punto, más pequeño y sin acento (el naranja es del entreno, y el
// color nunca es la única señal: diseno-ios.md, D11).
function buildWeekCard(sesiones, sets, movilidad) {
  const r = weekSummary(sesiones, sets);
  const conMovilidad = new Set(movilidad || []);
  const volLbs = Math.round(kgToLbs(r.volumenKg) || 0);
  const racha = weekStreak(sesiones);

  const cifra = (valor, unidad) => el('div', { class: 'g-week-stat' }, [
    el('div', { class: 'g-week-num' }, [valor]),
    el('div', { class: 'g-week-unit' }, [unidad])
  ]);

  const tira = el('div', { class: 'g-week-days' });
  r.dias.forEach((d) => {
    tira.appendChild(el('div', { class: 'g-week-day' + (d.hoy ? ' hoy' : '') }, [
      el('div', { class: 'g-week-day-l' }, [d.letra]),
      el('div', { class: 'g-week-dot' + (d.entrenado ? ' on' : '') }),
      el('div', { class: 'g-week-mob' + (conMovilidad.has(d.clave) ? ' on' : '') })
    ]));
  });

  return el('div', { class: 'g-week-card' }, [
    el('div', { class: 'g-week-head' }, [
      el('div', { class: 'g-week-label' }, ['ÚLTIMOS 7 DÍAS' + (racha >= 2 ? ' · ' + racha + ' SEMANAS SEGUIDAS' : '')]),
      el('div', { class: 'g-week-legend' }, [el('span', { class: 'g-week-mob on', 'aria-hidden': 'true' }), 'movilidad'])
    ]),
    el('div', { class: 'g-week-stats' }, [
      cifra(String(r.sesiones), r.sesiones === 1 ? 'sesión' : 'sesiones'),
      cifra(fmtInt(volLbs), 'lbs'),
      cifra(String(r.sets), r.sets === 1 ? 'set' : 'sets')
    ]),
    tira
  ]);
}

function renderStartScreen(panel, sesiones) {
  const wrap = el('div', { class: 'g-start' });
  const pendientes = [];

  const finalizadas = sesiones
    .filter((s) => s.finalizada === true)
    .sort((a, b) => sessionTs(b) - sessionTs(a));

  // La tarjeta va primero y se rellena al llegar los sets: es lo primero que se
  // ve al abrir la app.
  const weekSlot = el('div', {});
  wrap.appendChild(weekSlot);
  const mobBtn = el('button', { class: 'g-btn-secondary g-mob-entry', type: 'button' }, [mobilityLabel(null)]);
  pendientes.push(guard(Promise.all([dbGetAll('sets'), prefGet(MOBILITY_PREF, [])]), 'resumen semanal')
    .then(([allSets, movilidad]) => {
      weekSlot.appendChild(buildWeekCard(sesiones, allSets, movilidad));
      mobBtn.textContent = mobilityLabel(movilidad);
    }));

  if (finalizadas.length > 0) {
    const headRow = el('div', { class: 'g-head-row' }, [
      el('div', { class: 'g-section-label', style: 'padding:0;' }, ['ÚLTIMAS SESIONES'])
    ]);
    const verTodas = el('button', { class: 'g-link-btn', type: 'button' }, ['Ver todas →']);
    verTodas.addEventListener('click', () => renderAllSessions(panel));
    headRow.appendChild(verTodas);
    wrap.appendChild(headRow);
    // Cinco, no tres: con la tarjeta semanal arriba y cinco sesiones, la pantalla
    // de inicio queda llena en un iPhone 11 en vez de dejar un tercio en negro.
    const cards = buildSessionCards(panel, finalizadas.slice(0, 5), false);
    pendientes.push(cards.listo);
    wrap.appendChild(cards);
  } else {
    wrap.appendChild(el('div', { class: 'g-empty-card' }, [
      'Aún no hay sesiones. Toca "Iniciar sesión" para empezar.'
    ]));
  }

  const startBtn = el('button', { class: 'g-start-cta', type: 'button' }, [ICON.play({ size: 15 }), 'Iniciar sesión']);
  startBtn.addEventListener('click', () => showStartModal(panel));
  wrap.appendChild(startBtn);
  // Secundario a propósito: la acción principal de esta pantalla es entrenar
  // (una sola en naranja, diseno-ios.md D9). Ver docs/rutas/movilidad.md.
  mobBtn.addEventListener('click', () => {
    renderMobility(panel, () => renderEntrenar(panel)).catch(() => {});
  });
  wrap.appendChild(mobBtn);
  panel.appendChild(wrap);
  return Promise.all(pendientes).catch(() => {});
}

// Devuelve el nodo (los llamadores lo insertan) y le cuelga `list.listo`: la
// promesa de que las tarjetas ya están dentro. El nodo se necesita YA para
// mantener el orden de la pantalla, pero quien pinta el tab necesita saber
// cuándo terminó de llenarse.
function buildSessionCards(panel, sesiones, fromAll) {
  const list = el('div', { class: 'g-recent-list' });
  list.listo = guard(dbGetAll('sets'), 'cargando sets').then((allSets) => {
    sesiones.forEach((s) => {
      const count = visibleSets(allSets.filter((st) => st.sesion_id === s.id)).length;
      const card = el('div', { class: 'g-recent-card' }, [
        el('div', {}, [
          el('div', { class: 'g-recent-name' }, [sessionName(s)]),
          el('div', { class: 'g-recent-sub' }, [
            fmtDateLong(s.fecha) + ' · ' + count + (count === 1 ? ' set' : ' sets')
          ])
        ]),
        el('div', { class: 'g-recent-meta' }, [s.duracion_ms ? fmtDuration(s.duracion_ms) : ''])
      ]);
      card.addEventListener('click', () => renderSessionDetail(panel, s.id, fromAll));
      list.appendChild(card);
    });
  });
  return list;
}

function renderAllSessions(panel) {
  clear(panel);
  const wrap = el('div', { class: 'g-start' });
  const back = backButton();
  back.addEventListener('click', () => renderEntrenar(panel));
  wrap.appendChild(back);
  wrap.appendChild(el('h2', { class: 'g-detail-title', style: 'margin-left:4px;' }, ['Todas las sesiones']));
  panel.appendChild(wrap);

  guard(dbGetAll('sesiones'), 'cargando sesiones').then((sesiones) => {
    const fin = sesiones.filter((s) => s.finalizada === true).sort((a, b) => sessionTs(b) - sessionTs(a));
    if (fin.length === 0) {
      wrap.appendChild(el('div', { class: 'g-empty-card' }, ['No hay sesiones finalizadas.']));
      return;
    }
    wrap.appendChild(buildSessionCards(panel, fin, true));
  });
}

// ─── Detalle de sesión finalizada ─────────────────────────────────────────────
function renderSessionDetail(panel, sesionId, fromAll) {
  clear(panel);
  const wrap = el('div', { class: 'g-start' });
  const back = backButton();
  back.addEventListener('click', () => (fromAll ? renderAllSessions(panel) : renderEntrenar(panel)));
  wrap.appendChild(back);
  panel.appendChild(wrap);

  guard(Promise.all([
    dbGetAll('sesiones'),
    dbGetAllBy('sets', 'sesion_id', sesionId),
    dbGetAll('ejercicios'),
    dbGetAllBy('cardio', 'sesion_id', sesionId)
  ]), 'cargando sesión').then(([sesiones, sets, ejercicios, cardio]) => {
    const sesion = sesiones.find((x) => x.id === sesionId);
    if (!sesion) { renderEntrenar(panel); return; }
    const ejMap = {};
    ejercicios.forEach((e) => { ejMap[e.id] = e; });
    // Una sesión finalizada solo contiene lo que registraste: los propuestos se
    // borran al cerrar. Se filtra igual por si un backup importado trae basura.
    const visible = visibleSets(sets).filter((s) => (s.status || STATUS.DONE) === STATUS.DONE);
    const ejIds = [...new Set(visible.map((s) => s.ejercicio_id))];
    const volLbs = Math.round(kgToLbs(volumeKg(visible)) || 0);
    const cardioMin = cardio.reduce((sum, c) => sum + (Number(c.duracion_min) || 0), 0);

    // El sobretítulo solo aparece si dice algo distinto del nombre. En una
    // sesión con `routine_type` son la misma cadena y salía dos veces seguidas;
    // en el historial viejo sin `routine_type` sí aportaba.
    const nombreSes = sessionName(sesion);
    const rt = (sesion.routine_type || '').toUpperCase();
    const cabecera = el('div', { class: 'g-session-card', style: 'margin-top:8px;' });
    if (rt && rt !== nombreSes.toUpperCase()) {
      cabecera.appendChild(el('div', { class: 'g-session-rt' }, [rt]));
    }
    cabecera.appendChild(el('div', { class: 'g-session-name' }, [nombreSes]));
    cabecera.appendChild(el('div', { class: 'g-recent-sub', style: 'margin-top:6px;' }, [fmtDateLong(sesion.fecha)]));
    wrap.appendChild(cabecera);

    const stats = el('div', { class: 'g-confirm-summary', style: 'margin-top:14px;' }, [
      confirmRow('Duración', sesion.duracion_ms ? fmtDuration(sesion.duracion_ms) : '—'),
      confirmRow('Ejercicios', String(ejIds.length)),
      confirmRow('Sets', String(visible.length)),
      confirmRow('Volumen total', fmtInt(volLbs) + ' lbs')
    ]);
    if (cardioMin > 0) stats.appendChild(confirmRow('Cardio', cardioMin + ' min'));
    wrap.appendChild(stats);

    const byEj = {};
    visible.forEach((s) => { (byEj[s.ejercicio_id] = byEj[s.ejercicio_id] || []).push(s); });
    Object.keys(byEj).forEach((ejId) => {
      const ej = ejMap[ejId];
      if (!ej) return;
      const ejCard = el('div', { class: 'g-ex-card open', style: 'margin-top:10px;' });
      ejCard.appendChild(el('div', { class: 'g-ex-head', style: 'cursor:default;' }, [
        el('div', { class: 'g-ex-name' }, [ej.nombre])
      ]));
      const setsList = el('div', { class: 'g-sets-list', style: 'padding:0 18px 14px;' });
      byEj[ejId]
        .sort((a, b) => (a.orden || a.id) - (b.orden || b.id))
        .forEach((st, idx) => {
          setsList.appendChild(el('div', { class: 'g-set-row' }, [
            el('div', { class: 'g-set-info' }, [
              'Set ' + (idx + 1) + ' · ' + fmtWeight(st.peso) + ' lbs × ' + (Number(st.reps) || 0) + ' reps'
            ])
          ]));
        });
      ejCard.appendChild(setsList);
      wrap.appendChild(ejCard);
    });

    if (cardio.length > 0) {
      wrap.appendChild(el('div', { class: 'g-section-label' }, ['CARDIO']));
      const cardioList = el('div', { class: 'g-cardio-list' });
      cardio.sort((a, b) => (a.orden || a.id) - (b.orden || b.id)).forEach((c) => {
        cardioList.appendChild(buildCardioRow(c, null));
      });
      wrap.appendChild(cardioList);
    }

    const actions = el('div', { class: 'g-actions-col' });
    const editBtn = el('button', { class: 'g-btn-secondary', type: 'button' }, ['✏️ Editar duración']);
    editBtn.addEventListener('click', () => {
      openEditDurationModal(sesion, () => renderSessionDetail(panel, sesionId, fromAll));
    });
    actions.appendChild(editBtn);
    const delBtn = el('button', { class: 'g-btn-secondary g-danger', type: 'button' }, ['Eliminar sesión']);
    delBtn.addEventListener('click', () => {
      confirmAction('¿Eliminar sesión?',
        'Se eliminarán la sesión "' + sessionName(sesion) + '", sus ' + visible.length +
        ' sets y su cardio. Los ejercicios del directorio no se tocan. Esta acción no se puede deshacer.',
        () => {
          guard(dbDeleteSessionCascade(sesion.id), 'eliminando sesión').then(() => {
            toast('Sesión eliminada');
            if (fromAll) renderAllSessions(panel);
            else renderEntrenar(panel);
          });
        },
        { destructive: true, okLabel: 'Eliminar definitivamente' });
    });
    actions.appendChild(delBtn);
    wrap.appendChild(actions);
  });
}

function openEditDurationModal(sesion, onSaved) {
  const inicioMs = sesion.timestamp_inicio || new Date(sesion.fecha).getTime();
  const s = sheet('Editar duración');
  s.modal.appendChild(el('div', { class: 'g-modal-sub' }, ['Hora de inicio']));
  s.modal.appendChild(el('div', { class: 'g-modal-input', style: 'opacity:.6;pointer-events:none;' }, [
    new Date(inicioMs).toLocaleString('es-CO', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  ]));
  s.modal.appendChild(el('div', { class: 'g-modal-sub', style: 'margin-top:14px;' }, ['Hora de fin']));
  const finInput = el('input', {
    class: 'g-modal-input', type: 'datetime-local',
    value: tsToDatetimeLocal(inicioMs + (sesion.duracion_ms || 0))
  });
  s.modal.appendChild(finInput);
  const save = el('button', { class: 'g-btn-primary', type: 'button' }, ['Guardar']);
  save.addEventListener('click', () => {
    const v = finInput.value;
    const newFin = v ? new Date(v).getTime() : NaN;
    if (isNaN(newFin)) { toast('Hora inválida'); return; }
    if (newFin <= inicioMs) { toast('La hora de fin debe ser posterior al inicio'); return; }
    sesion.duracion_ms = newFin - inicioMs;
    guard(dbPut('sesiones', sesion), 'guardando duración').then(() => {
      s.close();
      toast('Duración actualizada');
      if (onSaved) onSaved();
    });
  });
  s.modal.appendChild(save);
  s.open();
}

// ─── Modal de reanudación ─────────────────────────────────────────────────────
function promptResume(panel, activa) {
  // Fondo del panel: si cierran el sheet sin decidir, no queda en blanco.
  clear(panel);
  const fallback = el('button', { class: 'g-empty-card', type: 'button', style: 'width:100%;margin:20px 0 0;cursor:pointer;' }, [
    'Tienes una sesión sin terminar (' + (activa.routine_type || 'Workout') + '). Toca aquí para decidir qué hacer.'
  ]);
  fallback.addEventListener('click', () => promptResume(panel, activa));
  const fallbackWrap = el('div', { class: 'g-start' }, [fallback]);
  panel.appendChild(fallbackWrap);

  const startTs = sessionTs(activa) || Date.now();
  return guard(dbGetAllBy('sets', 'sesion_id', activa.id), 'cargando sesión activa').then((sets) => {
    const real = visibleSets(sets);
    const nEj = new Set(sets.map((s) => s.ejercicio_id)).size;
    const age = Date.now() - startTs;

    const s = sheet('Sesión sin terminar');
    s.modal.appendChild(el('div', { class: 'g-resume-summary' }, [
      el('div', { class: 'g-resume-meta' }, [
        ((activa.routine_type || 'Workout').toUpperCase()) + ' · iniciada hace ' + fmtDuration(age)
      ]),
      el('div', { class: 'g-resume-stats' }, [
        el('div', {}, [
          el('span', { class: 'g-resume-num' }, [String(nEj)]),
          el('span', { class: 'g-resume-unit' }, [nEj === 1 ? 'ejercicio' : 'ejercicios'])
        ]),
        el('div', {}, [
          el('span', { class: 'g-resume-num' }, [String(real.length)]),
          el('span', { class: 'g-resume-unit' }, [real.length === 1 ? 'set' : 'sets'])
        ])
      ])
    ]));

    const btnResume = el('button', { class: 'g-btn-primary', type: 'button' }, ['Reanudar sesión']);
    btnResume.addEventListener('click', () => {
      s.close();
      _ack = activa.id;
      void renderActiveSession(panel, activa);
    });
    const btnSave = el('button', { class: 'g-btn-secondary', type: 'button' }, ['Guardar y cerrar']);
    btnSave.addEventListener('click', () => {
      s.close();
      finalizeSession(activa, sets, panel, { silent: true });
    });
    const btnDelete = el('button', { class: 'g-btn-destructive', type: 'button' }, ['Eliminar sesión']);
    btnDelete.addEventListener('click', () => {
      s.close();
      guard(dbDeleteSessionCascade(activa.id), 'eliminando sesión').then(() => renderEntrenar(panel));
    });
    s.modal.appendChild(btnResume);
    s.modal.appendChild(btnSave);
    s.modal.appendChild(btnDelete);
    s.open();
  });
}

// ─── Iniciar sesión ───────────────────────────────────────────────────────────
// Se ELIGE el día de una lista, no se escribe. El autollenado busca la última
// sesión con el mismo nombre de rutina: si un día tecleas "Upper A" y otro
// "upper a " con un espacio, el día se parte en dos y te quedas sin propuesta.
// (La comparación normaliza tildes y mayúsculas, pero elegir lo hace imposible
// de romper y además ahorra teclear en el gimnasio.)
function showStartModal(panel) {
  const s = sheet('¿Qué entrenas hoy?');

  // Un solo campo que hace de buscador Y de nombre para un día nuevo. Escribir
  // filtra tus días; si lo que escribes no existe, la última fila ofrece
  // crearlo. Así elegir un día conocido es exacto (imposible que "Upper A" y
  // "Upper A " se conviertan en dos días y te dejen sin propuesta) y crear uno
  // nuevo no cuesta un paso extra.
  const input = el('input', {
    class: 'g-modal-input', type: 'text', autocomplete: 'off',
    placeholder: 'Busca un día o escribe uno nuevo…'
  });
  s.modal.appendChild(input);
  const lista = el('div', {});
  s.modal.appendChild(lista);

  // NO se enfoca el campo al abrir: el teclado taparía la lista de días, que es
  // lo que se usa el 95% de las veces.
  const dias = [];
  // Hasta que la DB conteste no se sabe si hay días o no. Sin esta bandera, el
  // primer pintado (con `dias` vacío) enseñaba "escribe tu primer día" a alguien
  // que tiene seis: un parpadeo en escritorio, pero en el iPhone con IndexedDB
  // fría se lee perfectamente y desconcierta.
  let cargado = false;
  const arrancar = (nombre) => {
    s.close();
    return createSession(panel, nombre);
  };

  function pintar() {
    clear(lista);
    const termino = input.value.trim();
    const clave = normalizeKey(termino);
    const filtrados = clave ? dias.filter((d) => d.key.indexOf(clave) >= 0) : dias;

    if (filtrados.length > 0) {
      lista.appendChild(el('div', { class: 'g-modal-sub' }, ['Repetir un día']));
      const card = el('div', { class: 'g-list-card' });
      filtrados.slice(0, 8).forEach((d) => {
        const row = el('button', { class: 'g-list-row', type: 'button' }, [
          el('div', {}, [
            el('div', { class: 'g-list-name' }, [d.nombre]),
            el('div', { class: 'g-list-sub' }, [d.detalle])
          ]),
          el('span', { class: 'g-list-arrow' }, ['›'])
        ]);
        once(row, () => arrancar(d.nombre));
        card.appendChild(row);
      });
      lista.appendChild(card);
    }

    // Día nuevo: solo si lo escrito no es exactamente uno que ya existe.
    if (clave && !dias.some((d) => d.key === clave)) {
      lista.appendChild(el('div', { class: 'g-modal-sub' }, ['Día nuevo']));
      const crear = el('button', { class: 'g-btn-primary', type: 'button', style: 'margin-top:0;' }, [
        'Empezar "' + termino + '" desde cero'
      ]);
      once(crear, () => arrancar(termino));
      lista.appendChild(crear);
      lista.appendChild(el('div', { class: 'g-modal-body', style: 'margin-top:10px;' }, [
        'Arranca vacío. Lo que registres hoy será la propuesta de la próxima vez.'
      ]));
    } else if (filtrados.length === 0 && cargado) {
      lista.appendChild(el('div', { class: 'g-empty-card' }, [
        'Escribe el nombre de tu primer día — por ejemplo Upper A, Push o Legs.'
      ]));
    }
  }

  input.addEventListener('input', pintar);
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const termino = input.value.trim();
    if (termino) arrancar(termino);
  });

  // Cada fila dice ANTES de tocarla de dónde saldrá la lista: "Plantilla" (fija)
  // o "Sin plantilla" (copia tu última vez). Saberlo después, por un aviso al
  // arrancar, llega tarde para decidir.
  void guard(Promise.all([dbGetAll('sesiones'), dbGetAll('sets'), prefGet(TEMPLATES_PREF, []), dbGetAll('ejercicios')]), 'cargando rutinas').then(([ses, sets, rawTpl, ejercicios]) => {
    const plantillas = sanitizeTemplates(rawTpl);
    const idsExistentes = ejercicios.map((e) => e.id);
    const vistos = new Set();
    const nEjTxt = (n) => n + (n === 1 ? ' ejercicio' : ' ejercicios');
    ses.slice()
      .filter((x) => x.finalizada === true && x.routine_type)
      .sort((a, b) => sessionTs(b) - sessionTs(a))
      .forEach((x) => {
        const key = normalizeKey(x.routine_type);
        if (vistos.has(key)) return;
        vistos.add(key);
        // Misma cuenta que createSession: solo los ejercicios de la plantilla que
        // siguen en el directorio. Si no queda ninguno, arranca sin plantilla y la
        // fila lo dice así.
        const tpl = findTemplate(plantillas, x.routine_type);
        const tplIds = tpl ? templateExerciseIds(tpl, idsExistentes) : [];
        if (tplIds.length > 0) {
          dias.push({ key, nombre: tpl.nombre, plantilla: true,
            detalle: 'Plantilla · ' + nEjTxt(tplIds.length) + ' · ' + fmtDateShort(x.fecha) });
          return;
        }
        const plan = autofillPlan(x.routine_type, ses, sets);
        dias.push({
          key,
          nombre: x.routine_type,
          detalle: plan
            ? 'Sin plantilla · ' + nEjTxt(plan.ejercicios.length) + ' de tu última vez · ' + fmtDateShort(x.fecha)
            : 'Sin plantilla · sin sets registrados · ' + fmtDateShort(x.fecha)
        });
      });
    // Plantillas de rutinas que todavía no has hecho nunca: también se eligen.
    plantillas.forEach((t) => {
      const key = normalizeKey(t.nombre);
      if (vistos.has(key)) return;
      vistos.add(key);
      dias.push({ key, nombre: t.nombre, plantilla: true, detalle: 'Plantilla · ' + nEjTxt(t.ejercicios.length) + ' · nueva' });
    });
    cargado = true;
    pintar();
  });

  pintar();
  s.open();
}

function createSession(panel, routineType) {
  // Contador persistente + máximo del historial: no se repite aunque borres
  // sesiones (bug heredado) ni tras importar un backup con numeración mayor.
  return guard(
    Promise.all([dbGetAll('sesiones'), dbGetAll('sets'), dbGetAll('ejercicios'), prefGet(TEMPLATES_PREF, [])])
      .then(([all, allSets, ejercicios, rawTpl]) => {
        // Con plantilla se carga la plantilla ENTERA, aunque la última vez te
        // saltaras algo (decisión 2026-11-16). Sin plantilla, como siempre: la
        // lista de tu última vez de esta rutina.
        const tpl = findTemplate(rawTpl, routineType);
        const tplIds = tpl ? templateExerciseIds(tpl, ejercicios.map((e) => e.id)) : [];
        const plan = tplIds.length > 0
          ? { ejercicios: tplIds.map((id) => ({ ejercicio_id: id })) }
          : autofillPlan(routineType, all, allSets);
        const now = Date.now();
        const sesion = {
          // Sin "Workout #N": era numeración heredada del template de Notion y
          // no dice nada que la fecha no diga mejor (ver stats.js › sessionName).
          nombre: routineType,
          fecha: new Date(now).toISOString(),
          timestamp_inicio: now,
          finalizada: false,
          routine_type: routineType,
          ej_orden: plan ? plan.ejercicios.map((e) => e.ejercicio_id) : []
        };
        return dbPut('sesiones', sesion)
          .then((id) => {
            sesion.id = id;
            _ack = id;
            _openEj = new Set();
            _restOverrides = {};
            if (!plan) { void renderActiveSession(panel, sesion); return null; }

            // Cada ejercicio del plan entra solo como ANCLA (set vacío y oculto):
            // la tarjeta aparece sin sets propuestos. La referencia de pesos es
            // la última vez que hiciste ESE ejercicio (subtarjeta "Última
            // sesión"), sin importar el día; se lleva a la sesión con "Copiar".
            const inserts = plan.ejercicios.map((e) => dbPut('sets', {
              sesion_id: id, ejercicio_id: e.ejercicio_id,
              peso: 0, reps: 0, orden: 0, status: STATUS.PENDING, ts: now
            }));
            // NADA se abre solo: las tarjetas arrancan cerradas siempre y solo
            // las abre un toque suyo. Abrir la primera al empezar parecía
            // cómodo y era justo lo que Esteban reportó como molesto — ver el
            // bloque equivalente (retirado) de refreshExercises.
            return Promise.all(inserts).then(() => {
              const nEj = plan.ejercicios.length;
              const nTxt = nEj + (nEj === 1 ? ' ejercicio' : ' ejercicios');
              toast(tplIds.length > 0 ? 'Plantilla ' + tpl.nombre + ': ' + nTxt : 'Tu último ' + routineType + ': ' + nTxt);
              void renderActiveSession(panel, sesion);
            });
          });
      }),
    'creando sesión'
  );
}

// ─── Sesión activa ────────────────────────────────────────────────────────────
function renderActiveSession(panel, sesion) {
  clear(panel);
  keepAwake();
  const wrap = el('div', { class: 'g-train' });

  // La línea de arriba decía el nombre de la rutina y la de abajo lo repetía:
  // desde que se retiró "Workout #N" (2026-08-12) `sessionName` devuelve
  // exactamente `routine_type`, así que la tarjeta abría el entrenamiento con
  // "LEGS / Legs". El sobretítulo pasa a decir algo que el nombre no dice.
  const sessionCard = el('div', { class: 'g-session-card' }, [
    el('div', { class: 'g-session-meta' }, [
      el('div', { class: 'g-session-rt' }, ['EN CURSO']),
      el('div', { class: 'g-session-name' }, [sessionName(sesion)])
    ]),
    el('div', { class: 'g-session-timer-wrap' }, [
      el('div', {}, [
        el('div', { class: 'g-session-timer-label' }, ['DURACIÓN']),
        el('div', { class: 'g-session-timer', id: 'gt-session-timer' }, ['0:00'])
      ])
    ])
  ]);
  wrap.appendChild(sessionCard);
  startSessionTimer(sesion.timestamp_inicio);

  // Rest bar
  const restBar = el('div', { class: 'g-rest-bar hidden' });
  wrap.appendChild(restBar);
  setupRestBar(restBar);

  // Ejercicios. `g-ex-list` le da el gap que dragorder.js lee para calcular
  // el hueco que deja la card levantada.
  const exList = el('div', { class: 'g-ex-list' });
  wrap.appendChild(exList);
  const ejerciciosListos = refreshExercises(sesion, exList);

  const addBtn = el('button', { class: 'g-add-exercise', type: 'button' }, ['+ Agregar ejercicio']);
  addBtn.addEventListener('click', () => showAddExerciseModal(sesion, exList));
  wrap.appendChild(addBtn);

  // Cardio
  const cardioWrap = el('div', { class: 'g-cardio-list' });
  wrap.appendChild(cardioWrap);
  const cardioListo = refreshCardio(sesion, cardioWrap);
  const addCardio = el('button', { class: 'g-add-exercise', type: 'button' }, ['+ Agregar cardio']);
  addCardio.addEventListener('click', () => showAddCardioModal(sesion, cardioWrap));
  wrap.appendChild(addCardio);

  const finBtn = el('button', { class: 'g-finalize', type: 'button' }, ['■ Finalizar sesión']);
  finBtn.addEventListener('click', () => confirmFinalize(sesion, panel));
  wrap.appendChild(finBtn);

  panel.appendChild(wrap);
  return Promise.all([ejerciciosListos, cardioListo]).catch(() => {});
}

function startSessionTimer(startTs) {
  stopSessionTimer();
  const tick = () => {
    const elx = document.getElementById('gt-session-timer');
    if (!elx) { stopSessionTimer(); return; }
    elx.textContent = fmtDuration(Date.now() - (startTs || Date.now()));
  };
  tick();
  _sessionTimerId = setInterval(tick, 1000);
}

function stopSessionTimer() {
  if (_sessionTimerId) { clearInterval(_sessionTimerId); _sessionTimerId = null; }
}

// main.js la llama al salir del tab: el panel sigue en el DOM (solo oculto), así
// que el cronómetro seguía latiendo 1×/s mientras mirabas otra pestaña.
// El rest timer NO se toca: debe seguir corriendo aunque cambies de tab.
export function suspendEntrenar() {
  stopSessionTimer();
}

// ─── Rest bar UI ──────────────────────────────────────────────────────────────
function setupRestBar(bar) {
  clear(bar);
  const label = el('div', { class: 'g-rest-label' }, ['Descanso']);
  const time = el('div', { class: 'g-rest-time', role: 'timer' }, ['']);
  const prog = el('div', { class: 'g-rest-progress' });
  const fill = el('div', { class: 'g-rest-progress-fill' });
  prog.appendChild(fill);
  // −15 / +15 como en Hevy: el descanso real rara vez es exactamente el
  // configurado, y cambiarlo en Ajustes en mitad de una serie no es opción.
  const ajuste = (delta) => {
    const b = el('button', {
      class: 'g-rest-adj', type: 'button',
      'aria-label': (delta > 0 ? 'Sumar ' : 'Quitar ') + Math.abs(delta) + ' segundos'
    }, [(delta > 0 ? '+' : '−') + Math.abs(delta)]);
    b.addEventListener('click', () => adjustRest(delta));
    return b;
  };
  const skip = el('button', { class: 'g-rest-skip', type: 'button' }, ['Saltar']);
  skip.addEventListener('click', () => { stopRest(); bar.classList.add('hidden'); });
  bar.appendChild(el('div', { class: 'g-rest-main' }, [label, time, ajuste(-15), ajuste(15), skip]));
  bar.appendChild(prog);

  const pintar = (remaining, total) => {
    if (remaining <= 0) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    time.textContent = fmtClock(remaining);
    fill.style.width = (total > 0 ? Math.min(100, (remaining / total) * 100) : 0) + '%';
  };
  bindRestUI(pintar, () => {
    bar.classList.add('hidden');
    toast('Descanso terminado');
  });
  if (restActive()) {
    const st = restState();
    pintar(st.remaining, st.total);
  }
}

// Lo que muestra la pantalla bloqueada durante el descanso (audio.js › ficha).
function restFicha(ej, detalle) {
  return { titulo: 'Descanso · ' + ej.nombre, detalle: detalle || '' };
}

// Aviso de récord al registrar (como el "Live PR" de Hevy). `previos` son los
// sets del ejercicio SIN el recién registrado.
const PR_TEXTO = { peso: 'más peso que nunca', '1rm': 'mejor 1RM estimado', reps: 'más reps con ese peso' };
function avisarPR(set, previos) {
  const tipo = prKind(set, previos);
  if (!tipo) return;
  toast('Récord · ' + fmtWeight(set.peso) + ' lbs × ' + set.reps + ' · ' + PR_TEXTO[tipo]);
}

function resolveRest(ej) {
  if (_restOverrides[ej.id] != null) return _restOverrides[ej.id];
  if (ej.rest_sec != null && Number(ej.rest_sec) > 0) return Number(ej.rest_sec);
  return _restDefault;
}

// Descanso de ESTE ejercicio, desde su tarjeta (botón del reloj). Un toque en
// un tiempo lo deja guardado para siempre en el ejercicio: antes había que
// teclear segundos y elegir entre "solo esta sesión" y "default", y Esteban
// terminaba yendo a la pestaña Ejercicios a cambiarlo (2026-11-12).
const REST_PRESETS = [30, 45, 60, 90, 120, 150, 180, 240, 300];

function openRestConfigModal(ej, onSaved) {
  const s = sheet('Descanso · ' + ej.nombre);
  let valor = resolveRest(ej);
  const cifra = el('div', { class: 'g-rest-pick-value', role: 'status' }, [fmtClock(valor)]);
  const chips = el('div', { class: 'g-chip-grid' });
  const guardar = (seg) => {
    ej.rest_sec = seg;
    delete _restOverrides[ej.id];
    guard(dbPut('ejercicios', ej), 'guardando descanso').then(() => {
      s.close();
      toast(seg == null
        ? ej.nombre + ' usa el descanso general (' + fmtClock(_restDefault) + ')'
        : 'Descanso de ' + ej.nombre + ': ' + fmtClock(seg));
      if (onSaved) onSaved();
    });
  };
  const pintar = () => {
    cifra.textContent = fmtClock(valor);
    [...chips.children].forEach((c) => c.classList.toggle('active', Number(c.dataset.seg) === valor));
  };
  REST_PRESETS.forEach((seg) => {
    const chip = el('button', { class: 'g-chip', type: 'button', 'data-seg': String(seg) }, [fmtClock(seg)]);
    chip.addEventListener('click', () => guardar(seg));
    chips.appendChild(chip);
  });
  const paso = (delta) => {
    const b = el('button', {
      class: 'g-step-btn', type: 'button',
      'aria-label': (delta > 0 ? 'Sumar ' : 'Quitar ') + Math.abs(delta) + ' segundos'
    }, [(delta > 0 ? '+' : '−') + Math.abs(delta)]);
    b.addEventListener('click', () => { valor = Math.min(3600, Math.max(10, valor + delta)); pintar(); });
    return b;
  };
  s.modal.appendChild(el('div', { class: 'g-rest-pick' }, [paso(-15), cifra, paso(15)]));
  s.modal.appendChild(chips);
  const ok = el('button', { class: 'g-btn-primary', type: 'button' }, ['Guardar']);
  ok.addEventListener('click', () => guardar(valor));
  s.modal.appendChild(ok);
  if (ej.rest_sec != null) {
    const general = el('button', { class: 'g-btn-secondary', type: 'button' }, ['Usar el descanso general (' + fmtClock(_restDefault) + ')']);
    general.addEventListener('click', () => guardar(null));
    s.modal.appendChild(general);
  }
  pintar();
  s.open();
}

// ─── Lista de ejercicios de la sesión ─────────────────────────────────────────
// "No lo hiciste la última vez": para que un ejercicio de la plantilla que te
// saltaste no se te pase otra vez (Esteban: "soy distraído, puedo durar varias
// sesiones así"). Ver templates.js › skippedStreak.
function loadSkipped(sesion, sesiones, order) {
  if (_saltados.sesionId === sesion.id) return Promise.resolve();
  return dbGetAll('sets').then((allSets) => {
    const porEj = new Map();
    order.forEach((id) => {
      const n = skippedStreak(sesion.routine_type, id, sesiones, allSets);
      if (n > 0) porEj.set(id, n);
    });
    _saltados = { sesionId: sesion.id, porEj };
  }).catch(() => {}); // es una ayuda: si falla, la lista se pinta igual
}

function skipLabel(ejId) {
  const n = _saltados.porEj.get(ejId) || 0;
  if (n === 0) return null;
  return n === 1 ? 'No lo hiciste la última vez' : 'Saltado las últimas ' + n + ' veces';
}

function refreshExercises(sesion, listEl) {
  clear(listEl);
  // `sesiones` se carga UNA vez aquí y se pasa a las cards. Antes cada card
  // hacía su propio dbGetAll('sesiones') completo dentro de loadLastSession:
  // con 8 ejercicios en la sesión eran 8 barridos de la tabla entera para
  // pintar una pantalla.
  return guard(Promise.all([
    dbGetAllBy('sets', 'sesion_id', sesion.id),
    dbGetAll('ejercicios'),
    dbGetAll('sesiones')
  ]), 'cargando ejercicios')
    .then(([sets, ejercicios, sesiones]) => {
      const ejMap = {};
      ejercicios.forEach((e) => { ejMap[e.id] = e; });
      const sesMap = {};
      sesiones.forEach((s) => { sesMap[s.id] = s; });

      // Orden: sesion.ej_orden si existe; si no, primera aparición en sets.
      const seen = [];
      sets.slice().sort((a, b) => (a.orden || a.id) - (b.orden || b.id)).forEach((st) => {
        if (!seen.includes(st.ejercicio_id)) seen.push(st.ejercicio_id);
      });
      const order = Array.isArray(sesion.ej_orden) && sesion.ej_orden.length > 0
        ? sesion.ej_orden.filter((id) => seen.includes(id))
        : seen;
      seen.forEach((id) => { if (!order.includes(id)) order.push(id); });

      if (order.length === 0) {
        listEl.appendChild(el('div', { class: 'g-empty-card' }, ['Toca "+ Agregar ejercicio" para empezar.']));
        return;
      }
      return loadSkipped(sesion, sesiones, order).then(() => ({ order, ejMap, sesMap }));
    })
    .then((r) => {
      if (!r) return;
      const { order, ejMap, sesMap } = r;
      // NO se abre ninguna tarjeta sola. Antes se abría la primera cuando no
      // había ninguna abierta, y como `refreshExercises` corre en CADA vuelta al
      // tab (switchTab re-renderiza siempre), el ejercicio 1 se abría solo al
      // salir y volver, o al reanudar: Esteban lo reportó como "se abre en un
      // momento aleatorio y me desconcentra". Una tarjeta solo se abre si la
      // tocas, o si acabas de agregar ese ejercicio a la sesión.

      order.forEach((ejId, idx) => {
        const ej = ejMap[ejId];
        if (!ej) return;
        listEl.appendChild(buildExerciseCard(sesion, ej, listEl, { idx, total: order.length, order, sesMap }));
      });

      // Reordenar con pulsación larga + arrastre, como el homescreen del
      // iPhone. Se engancha DESPUÉS de pintar y una sola vez por render: el
      // listener vive en el contenedor, no en cada card.
      if (_dragOff) { _dragOff(); _dragOff = null; }
      if (order.length > 1) {
        _dragOff = enableDragOrder(listEl, {
          onStart: () => { document.body.classList.add('g-drag-activo'); },
          onEnd: () => {
            document.body.classList.remove('g-drag-activo');
            _finArrastre = Date.now();
          },
          onDrop: (ids) => {
            sesion.ej_orden = ids.map(Number);
            guard(dbPut('sesiones', sesion), 'reordenando').then(() => {
              toast('Orden guardado');
              refreshExercises(sesion, listEl);
            });
          }
        });
      }
    });
}

// Envoltorio de "abrir y cerrar suave". Son DOS divs y cada uno hace falta: el
// de fuera es la rejilla que anima su única fila de 0fr a 1fr —la única forma de
// transicionar una altura DESCONOCIDA sin medirla en JS— y el de dentro recorta
// lo que sobra mientras esa fila mide cero. Si el contenido con padding colgara
// directo de la rejilla, su padding seguiría midiendo y la tarjeta cerrada
// quedaría 14 px más alta que ahora. Las reglas viven en styles.css §Colapsables.
function colapsable(contenido, clase) {
  return el('div', { class: 'g-collapse' + (clase ? ' ' + clase : '') }, [
    el('div', { class: 'g-collapse-clip' }, [contenido])
  ]);
}

function buildExerciseCard(sesion, ej, listEl, pos) {
  const card = el('div', {
    class: 'g-ex-card' + (_openEj.has(ej.id) ? ' open' : ''),
    'data-drag-id': String(ej.id)
  });

  // Header
  // `data-drag-handle`: la cabecera es el asa del arrastre (como el icono en el
  // homescreen del iPhone). Es un <button> —abre y cierra el ejercicio— y sin
  // esta marca dragorder.js la trataría como un control cualquiera y no dejaría
  // empezar el gesto encima.
  const head = el('button', { class: 'g-ex-head', type: 'button', 'data-drag-handle': '' });
  const musculoEl = el('div', { class: 'g-ex-muscle' }, [(ej.musculos || []).join(' · ') || 'sin músculo']);
  const salto = skipLabel(ej.id);
  head.appendChild(el('div', {}, [
    el('div', { class: 'g-ex-name' }, [ej.nombre]),
    salto ? el('div', { class: 'g-ex-skip' }, [salto]) : null,
    musculoEl
  ]));
  const countEl = el('div', { class: 'g-ex-count' }, ['']);
  const chev = ICON.chevronDown({ size: 18, class: 'g-ex-chevron' });
  head.appendChild(el('div', { class: 'g-ex-head-right' }, [countEl, chev]));
  head.addEventListener('click', () => {
    // Tras reordenar, iOS dispara el click de la cabecera y el ejercicio se
    // abría solo — Esteban lo describió como "confunde mucho". Tragar el click
    // en fase de captura no basta: en iOS a veces no llega ninguno y a veces
    // llega después del re-render. Comprobar cuándo terminó el último arrastre
    // sí es determinista.
    if (Date.now() - _finArrastre < 400) return;
    const open = card.classList.toggle('open');
    if (open) _openEj.add(ej.id);
    else _openEj.delete(ej.id);
  });
  card.appendChild(head);

  const body = el('div', { class: 'g-ex-body' });

  // Tools: descanso · subir · bajar · quitar
  const tools = el('div', { class: 'g-ex-tools' });
  const restTxt = el('span', {}, [fmtClock(resolveRest(ej))]);
  const restBtn = el('button', { class: 'g-tool-btn', type: 'button', title: 'Descanso de este ejercicio' }, [ICON.clock({ size: 16 }), restTxt]);
  restBtn.addEventListener('click', () => openRestConfigModal(ej, () => {
    restTxt.textContent = fmtClock(resolveRest(ej));
  }));
  tools.appendChild(restBtn);
  const platesBtn = el('button', { class: 'g-tool-btn', type: 'button', title: 'Discos por lado' }, [ICON.dumbbell({ size: 16 }), 'Discos']);
  platesBtn.addEventListener('click', () => openPlateModal(ej, addRow.currentLbs(), pintarDiscos));
  tools.appendChild(platesBtn);
  // Los ↑ / ↓ que vivían aquí los sustituye el arrastre por pulsación larga
  // (dragorder.js), como el homescreen del iPhone. Dejaban la fila con cinco
  // botones y reordenar seis ejercicios eran quince toques.
  const musclesBtn = el('button', { class: 'g-tool-btn', type: 'button', title: 'Músculos' }, ['Músculos']);
  musclesBtn.addEventListener('click', () => {
    openEditMusclesModal(ej, (upd) => {
      musculoEl.textContent = (upd.musculos || []).join(' · ') || 'sin músculo';
    });
  });
  tools.appendChild(musclesBtn);
  const delEx = el('button', { class: 'g-tool-btn g-tool-icon', type: 'button', title: 'Quitar ejercicio', 'aria-label': 'Quitar ejercicio' }, [ICON.trash({ size: 17 })]);
  delEx.addEventListener('click', () => {
    confirmAction('Quitar ejercicio', '¿Quitar "' + ej.nombre + '" y sus sets de esta sesión?', () => {
      // Toda la cadena va dentro de guard(): si falla el borrado de un set o el
      // guardado de la sesión, sale el aviso.
      void guard(
        dbGetAllBy('sets', 'sesion_id', sesion.id)
          .then((all) => Promise.all(all.filter((s) => s.ejercicio_id === ej.id).map((s) => dbDelete('sets', s.id))))
          .then(() => {
            sesion.ej_orden = (sesion.ej_orden || []).filter((id) => id !== ej.id);
            _openEj.delete(ej.id);
            return dbPut('sesiones', sesion);
          }),
        'quitando ejercicio'
      ).then(() => refreshExercises(sesion, listEl));
    }, { destructive: true, okLabel: 'Quitar' });
  });
  tools.appendChild(delEx);
  body.appendChild(tools);

  // Última sesión (colapsable) + copiar
  const lastToggle = el('button', { class: 'g-last-toggle', type: 'button' }, [
    el('span', { class: 'g-last-chev' }, ['›']), 'Última sesión'
  ]);
  const lastDateSpan = el('span', { class: 'g-last-date' }, ['']);
  lastToggle.appendChild(lastDateSpan);
  body.appendChild(lastToggle);
  const lastBody = el('div', { class: 'g-last-body' }, [
    el('div', { class: 'g-last-empty' }, ['Cargando…'])
  ]);
  body.appendChild(colapsable(lastBody, 'g-collapse-last'));
  lastToggle.addEventListener('click', () => {
    const open = lastToggle.classList.toggle('open');
    card.classList.toggle('last-open', open);
  });

  // Sets
  const setsList = el('div', { class: 'g-sets-list' });
  body.appendChild(setsList);

  // Add-set row
  const addRow = buildAddSetRow(sesion, ej, () => updateSets());
  body.appendChild(addRow.row);

  // Discos por lado, bajo el campo de peso. Solo en los ejercicios donde ya
  // elegiste una barra en "Discos" (pref `barras`): así no aparece en máquinas
  // de placas ni mancuernas, donde no significa nada. Se actualiza al teclear.
  const discosHint = el('div', { class: 'g-plate-hint', 'aria-live': 'polite' });
  body.appendChild(discosHint);
  function pintarDiscos() {
    const barra = _barras[ej.id];
    const lbs = addRow.currentLbs();
    const resumen = barra == null || lbs == null ? '' : plateSummary(plateBreakdown(lbs, barra));
    discosHint.textContent = resumen ? 'Por lado: ' + resumen : '';
    discosHint.classList.toggle('on', !!resumen);
  }
  addRow.onWeightChange(pintarDiscos);

  card.appendChild(colapsable(body));

  // Render quirúrgico: solo esta card re-consulta y re-pinta sus sets.
  function updateSets() {
    guard(dbGetAllBy('sets', 'sesion_id', sesion.id), 'cargando sets').then((all) => {
      const todos = visibleSets(all.filter((s) => s.ejercicio_id === ej.id));
      const mine = todos.filter((s) => !isAutofillLeftover(s, sesion))
        .sort((a, b) => (a.orden || a.id) - (b.orden || b.id));
      clear(setsList);
      mine.forEach((st, idx) => {
        setsList.appendChild(buildSetRow(sesion, ej, st, idx + 1, () => updateSets()));
      });
      const done = mine.filter((s) => (s.status || STATUS.DONE) === STATUS.DONE).length;
      countEl.textContent = done > 0 ? String(done) : '';
      addRow.setNextOrden(todos.length > 0 ? Math.max(...todos.map((s) => s.orden || 0)) + 1 : 1);
      // El fantasma avanza con la serie: tras registrar el set 2, propone lo que
      // hiciste en el set 3 de la última sesión, no otra vez el 1.
      addRow.setDone(mine.length);
    });
  }
  updateSets();

  // Última sesión: datos + botón copiar
  loadLastSession(ej.id, sesion.id, pos && pos.sesMap).then((prev) => {
    clear(lastBody);
    // Alimenta el set fantasma de la fila de "agregar set".
    addRow.setPrev(prev ? prev.sets : []);
    if (!prev || prev.sets.length === 0) {
      lastBody.appendChild(el('div', { class: 'g-last-empty' }, ['N/A — sin registros previos']));
      return;
    }
    lastDateSpan.textContent = ' · ' + fmtDateShort(prev.fecha);
    lastBody.appendChild(el('div', { class: 'g-last-header' }, [fmtDateLong(prev.fecha)]));
    prev.sets.forEach((st, i) => {
      lastBody.appendChild(el('div', { class: 'g-last-row' }, [
        el('span', {}, ['Set ' + (i + 1)]),
        el('span', {}, [
          el('b', {}, [fmtWeight(st.peso)]), ' lbs × ', el('b', {}, [String(st.reps)])
        ])
      ]));
    });
    const copyBtn = el('button', { class: 'g-copy-last', type: 'button' }, ['⧉ Copiar estos sets']);
    copyBtn.addEventListener('click', () => {
      // Las escrituras también van dentro de guard(): si una falla, sale el aviso.
      void guard(dbGetAllBy('sets', 'sesion_id', sesion.id).then((all) => {
        const mine = all.filter((s) => s.ejercicio_id === ej.id);
        let orden = mine.length > 0 ? Math.max(...mine.map((s) => s.orden || 0)) : 0;
        return Promise.all(prev.sets.map((st) => {
          orden += 1;
          return dbPut('sets', {
            sesion_id: sesion.id, ejercicio_id: ej.id,
            peso: st.peso, reps: st.reps, orden,
            status: STATUS.PENDING, unidad: st.unidad || null, ts: Date.now()
          });
        }));
      }), 'copiando sets').then(() => {
        toast(prev.sets.length + ' sets propuestos');
        updateSets();
      });
    });
    lastBody.appendChild(copyBtn);
  });

  return card;
}

// Última sesión FINALIZADA con sets reales de este ejercicio.
// `sesMap` lo provee refreshExercises (una sola carga para todas las cards);
// si no llega, se carga aquí como respaldo.
function loadLastSession(ejercicioId, excludeSesionId, sesMap) {
  const sesionesPromise = sesMap
    ? Promise.resolve(sesMap)
    : dbGetAll('sesiones').then((arr) => {
        const m = {};
        arr.forEach((s) => { m[s.id] = s; });
        return m;
      });
  return guard(Promise.all([dbGetAllBy('sets', 'ejercicio_id', ejercicioId), sesionesPromise]), 'última sesión')
    .then(([sets, sesionMap]) => {
      const real = visibleSets(sets).filter((s) => {
        if (s.sesion_id === excludeSesionId) return false;
        const ses = sesionMap[s.sesion_id];
        return ses && ses.finalizada === true;
      });
      if (real.length === 0) return null;
      const bySes = {};
      real.forEach((s) => { (bySes[s.sesion_id] = bySes[s.sesion_id] || []).push(s); });
      const ids = Object.keys(bySes).map(Number).sort((a, b) => sessionTs(sesionMap[b]) - sessionTs(sesionMap[a]));
      const pick = ids[0];
      return {
        fecha: sesionMap[pick] ? sesionMap[pick].fecha : null,
        sets: bySes[pick].sort((a, b) => (a.orden || a.id) - (b.orden || b.id))
      };
    });
}

// Modal de corrección de un set ya guardado. Antes la única forma de arreglar
// un "135" tecleado donde iba "155" era borrar el set y volver a crearlo, lo
// que además le cambiaba el orden.
function openEditSetModal(set, num, onSaved) {
  const s = sheet('Editar set ' + num);
  let unit = set.unidad === 'kg' ? 'kg' : 'lbs';
  const shown = unit === 'kg' ? Math.round(Number(set.peso) * 1000) / 1000 : kgToLbs(set.peso);

  s.modal.appendChild(el('div', { class: 'g-modal-sub' }, ['Peso']));
  const pesoInput = el('input', {
    class: 'g-modal-input', type: 'text', inputmode: 'decimal',
    autocomplete: 'off', value: shown == null ? '' : String(shown)
  });
  s.modal.appendChild(pesoInput);

  const lbsBtn = el('button', { type: 'button', class: unit === 'lbs' ? 'active' : null }, ['lbs']);
  const kgBtn = el('button', { type: 'button', class: unit === 'kg' ? 'active' : null }, ['kg']);
  const setUnit = (u) => {
    // Reexpresa el valor visible en la unidad nueva: cambiar el toggle no debe
    // reinterpretar 100 lbs como 100 kg.
    const actual = parseDecimal(pesoInput.value);
    if (isFinite(actual)) {
      const kg = inputToKg(actual, unit);
      pesoInput.value = String(u === 'kg' ? Math.round(kg * 1000) / 1000 : kgToLbs(kg));
    }
    unit = u;
    lbsBtn.classList.toggle('active', u === 'lbs');
    kgBtn.classList.toggle('active', u === 'kg');
  };
  lbsBtn.addEventListener('click', () => setUnit('lbs'));
  kgBtn.addEventListener('click', () => setUnit('kg'));
  s.modal.appendChild(el('div', { class: 'g-unit-toggle', style: 'margin-top:8px;' }, [lbsBtn, kgBtn]));

  s.modal.appendChild(el('div', { class: 'g-modal-sub', style: 'margin-top:14px;' }, ['Reps']));
  const repsInput = el('input', {
    class: 'g-modal-input', type: 'number', inputmode: 'numeric', step: '1',
    value: String(Number(set.reps) || 0)
  });
  s.modal.appendChild(repsInput);

  const save = el('button', { class: 'g-btn-primary', type: 'button' }, ['Guardar cambios']);
  once(save, () => {
    const val = parseDecimal(pesoInput.value);
    const reps = parseInt(repsInput.value, 10);
    if (!(val >= 0) || !(reps > 0)) { toast('Peso y reps requeridos'); return null; }
    set.peso = inputToKg(val, unit);
    set.reps = reps;
    set.unidad = unit;
    return guard(dbPut('sets', set), 'guardando set').then(() => {
      s.close();
      toast('Set actualizado');
      onSaved();
    });
  });
  s.modal.appendChild(save);
  s.open();
}

// Una fila de set tiene DOS estados, no tres etiquetas:
//   · propuesto  — viene del autollenado, en gris, todavía no cuenta;
//   · registrado — lo hiciste, en blanco, cuenta para PR y volumen.
// Los chips "Hecho / Pendiente / Saltado" eran herencia de un template de Notion:
// tres estados que Esteban ciclaba a mano y que la app puede deducir sola. Lo
// que NO se puede quitar es la distinción: con la sesión autollenada, la
// pantalla muestra sets que aún no has hecho, y contarlos convertiría tus PRs en
// ficción. El estado sigue en la DB; lo que desapareció es administrarlo.
//
// Se registra con un BOTÓN DEDICADO, no tocando la fila: decisión de Esteban
// (2026-08-12) porque toda la fila es un blanco enorme para el pulgar y un
// registro accidental ensucia el historial en silencio.
function buildSetRow(sesion, ej, set, num, onChange) {
  const registrado = (set.status || STATUS.DONE) === STATUS.DONE;
  const row = el('div', { class: 'g-set-row' + (registrado ? '' : ' g-set-propuesto') });
  row.appendChild(el('div', { class: 'g-set-n' }, ['Set ' + num]));
  const valores = el('button', { class: 'g-set-edit', type: 'button', title: 'Editar set' }, [
    el('div', { class: 'g-set-val' }, [el('b', {}, [fmtWeight(set.peso)]), el('span', {}, ['lbs'])]),
    el('div', { class: 'g-set-times' }, ['×']),
    el('div', { class: 'g-set-val' }, [el('b', {}, [String(set.reps)])])
  ]);
  // Editar NO registra: cambiar un peso puede ser ajustar el plan antes de
  // levantarlo. Registrar es siempre un acto explícito, en su propio botón.
  valores.addEventListener('click', () => openEditSetModal(set, num, onChange));
  row.appendChild(valores);

  const mark = el('button', {
    class: 'g-set-mark' + (registrado ? ' on' : ''),
    type: 'button',
    'aria-pressed': registrado ? 'true' : 'false',
    'aria-label': (registrado ? 'Quitar el registro del set ' : 'Registrar set ') + num,
    title: registrado ? 'Registrado · toca para deshacer' : 'Registrar'
  }, [ICON.check({ size: 17 })]);
  mark.addEventListener('click', () => {
    set.status = registrado ? STATUS.PENDING : STATUS.DONE;
    guard(Promise.all([dbPut('sets', set), dbGetAllBy('sets', 'ejercicio_id', ej.id)]), 'actualizando set').then(([, todos]) => {
      if (!registrado) {
        startRest(resolveRest(ej), restFicha(ej, 'Hecho: set ' + num + ' · ' + fmtWeight(set.peso) + ' lbs × ' + set.reps)); // registrar arranca el descanso
        avisarPR(set, todos.filter((x) => x.id !== set.id));
      }
      onChange();
    });
  });
  row.appendChild(mark);

  const del = el('button', { class: 'g-set-del', type: 'button', title: 'Eliminar set' }, ['×']);
  del.addEventListener('click', () => {
    // El "×" vive a un centímetro del chip de estado y se toca por error con el
    // pulgar en pleno entrenamiento. Un diálogo de confirmación por cada set
    // sería insoportable, así que se borra ya y se ofrece deshacer: el registro
    // conserva su `id`, así que reponerlo lo devuelve a su sitio y a su orden.
    const respaldo = { ...set };
    guard(dbDelete('sets', set.id), 'eliminando set').then(() => {
      onChange();
      toast('Set eliminado', {
        label: 'Deshacer',
        onAction: () => {
          guard(dbPut('sets', respaldo), 'restaurando set').then(onChange);
        }
      });
    });
  });
  row.appendChild(del);
  return row;
}

function buildAddSetRow(sesion, ej, onAdded) {
  let unit = 'lbs';
  let nextOrden = 1;
  // Set fantasma: sets de la última sesión finalizada + cuántos llevas hoy.
  // Con los dos se sabe qué proponer (stats.js › suggestNextSet).
  let prevSets = [];
  let yaHechos = 0;
  let onPeso = () => {};   // la tarjeta lo usa para repintar "Por lado: …"
  const row = el('div', { class: 'g-add-set' });
  const pesoInput = el('input', {
    class: 'g-input-num', type: 'text', placeholder: 'Peso',
    inputmode: 'decimal', autocomplete: 'off', pattern: '[0-9]*[.,]?[0-9]*'
  });
  const lbsBtn = el('button', { type: 'button', class: 'active' }, ['lbs']);
  const kgBtn = el('button', { type: 'button' }, ['kg']);
  const setUnit = (u) => {
    unit = u;
    lbsBtn.classList.toggle('active', u === 'lbs');
    kgBtn.classList.toggle('active', u === 'kg');
    paintGhost(); // la sugerencia se muestra en la unidad activa
    onPeso();
  };
  lbsBtn.addEventListener('click', () => setUnit('lbs'));
  kgBtn.addEventListener('click', () => setUnit('kg'));
  const toggle = el('div', { class: 'g-unit-toggle' }, [lbsBtn, kgBtn]);
  const repsInput = el('input', {
    class: 'g-input-num', type: 'number', placeholder: 'Reps', step: '1', inputmode: 'numeric'
  });

  // El fantasma va en el `placeholder`, NO en el `value`: si fuera un valor de
  // verdad, registrar lo de la última vez sin querer sería un toque, y corregir
  // un peso exigiría borrar antes de escribir. Como placeholder, teclear encima
  // funciona igual que siempre y el atajo es opt-in.
  function paintGhost() {
    const sug = suggestNextSet(prevSets, yaHechos);
    if (!sug) {
      pesoInput.placeholder = 'Peso';
      repsInput.placeholder = 'Reps';
      return;
    }
    // Un decimal basta: es una pista para leer de reojo, no un valor exacto.
    // 230 lbs son 104.326 kg y "104.326" en gris no se lee, se estorba.
    const shown = unit === 'kg' ? Math.round(sug.peso * 10) / 10 : kgToLbs(sug.peso);
    pesoInput.placeholder = shown == null ? 'Peso' : String(shown);
    repsInput.placeholder = String(sug.reps);
  }

  const confirmBtn = el('button', { class: 'g-confirm-set', type: 'button', title: 'Confirmar set' }, ['+']);
  once(confirmBtn, () => {
    const sug = suggestNextSet(prevSets, yaHechos);
    const rawPeso = pesoInput.value.trim();
    const rawReps = repsInput.value.trim();
    // Campo vacío + fantasma = "repite lo de la última vez", de un solo toque.
    // El peso se toma en kg DIRECTO de la sugerencia, sin pasar por lbs: ir y
    // volver por el display arrastraría su redondeo a un decimal.
    const pesoKg = rawPeso ? inputToKg(parseDecimal(rawPeso), unit) : (sug ? sug.peso : NaN);
    const reps = rawReps ? parseInt(rawReps, 10) : (sug ? sug.reps : NaN);
    if (!(pesoKg >= 0) || !(reps > 0)) { toast('Peso y reps requeridos'); return null; }
    // Se incrementa YA, no cuando vuelva updateSets(): dos toques rápidos
    // creaban dos sets con el mismo `orden` y quedaban en orden aleatorio.
    const orden = nextOrden++;
    const nuevo = { peso: pesoKg, reps, status: STATUS.DONE };
    // Lo que sigue, para la pantalla bloqueada: el set que el fantasma va a
    // proponer después de este.
    const sigue = suggestNextSet(prevSets, yaHechos + 1);
    const ficha = restFicha(ej, sigue
      ? 'Sigue: set ' + (yaHechos + 2) + ' · ' + fmtWeight(sigue.peso) + ' lbs × ' + sigue.reps
      : 'Hecho: ' + fmtWeight(pesoKg) + ' lbs × ' + reps);
    return guard(dbGetAllBy('sets', 'ejercicio_id', ej.id).then((previos) => dbPut('sets', {
      sesion_id: sesion.id, ejercicio_id: ej.id,
      peso: pesoKg, reps, orden,
      // Si repitió el fantasma sin teclear, la unidad que tecleó fue la de aquel
      // set, no la que está seleccionada ahora en el toggle.
      status: STATUS.DONE,
      unidad: rawPeso ? unit : ((sug && prevSets[Math.min(yaHechos, prevSets.length - 1)].unidad) || unit),
      ts: Date.now()
    }).then(() => previos)), 'guardando set').then((previos) => {
      pesoInput.value = '';
      repsInput.value = '';
      pesoInput.focus();
      onAdded();
      startRest(resolveRest(ej), ficha);
      avisarPR(nuevo, previos);
    });
  });
  row.appendChild(pesoInput);
  row.appendChild(toggle);
  row.appendChild(repsInput);
  row.appendChild(confirmBtn);

  // Enter encadena peso → reps → guardar, sin soltar el teclado. Registrar un
  // set exigía teclear, bajar a tocar "+" y volver a subir: es LA acción que se
  // repite 25 veces por entrenamiento y era la más lenta de la app.
  pesoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); repsInput.focus(); }
  });
  repsInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); confirmBtn.click(); }
  });

  // Recordar la última unidad usada en este ejercicio (mejora pedida: hay
  // máquinas donde Esteban registra en kg).
  guard(dbGetAllBy('sets', 'ejercicio_id', ej.id), 'unidad previa').then((all) => {
    const withUnit = all.filter((s) => s.unidad).sort((a, b) => (b.ts || b.id || 0) - (a.ts || a.id || 0));
    if (withUnit.length > 0 && (withUnit[0].unidad === 'kg' || withUnit[0].unidad === 'lbs')) {
      setUnit(withUnit[0].unidad);
    }
  });

  return {
    row,
    setNextOrden(n) { nextOrden = n; },
    // Cuántos sets llevas hoy en este ejercicio → qué set de la última sesión
    // toca proponer. Lo llama updateSets() en cada render quirúrgico.
    setDone(n) { yaHechos = n; paintGhost(); onPeso(); },
    onWeightChange(fn) { onPeso = fn; pesoInput.addEventListener('input', fn); },
    // Sets de la última sesión finalizada. Llega asíncrono desde la card.
    setPrev(sets) { prevSets = Array.isArray(sets) ? sets : []; paintGhost(); onPeso(); },
    // El peso que la calculadora de discos debe abrir por defecto: lo tecleado,
    // o si no la sugerencia del fantasma.
    currentLbs() {
      const raw = pesoInput.value.trim();
      if (raw) {
        const kg = inputToKg(parseDecimal(raw), unit);
        return isFinite(kg) ? kgToLbs(kg) : null;
      }
      const sug = suggestNextSet(prevSets, yaHechos);
      return sug ? kgToLbs(sug.peso) : null;
    }
  };
}

// ─── Calculadora de discos ────────────────────────────────────────────────────
// Qué poner a cada lado de la barra, DIBUJADO (se lee de un vistazo, como en
// Strong y Hevy) y recordando la barra de cada ejercicio. Trabaja en libras
// porque los discos del gimnasio están marcados en libras.
//
// Rehecha el 2026-11-12: la versión anterior era un formulario con dos campos y
// una lista de texto; Esteban la usó una vez y no volvió. Ahora (1) el dibujo
// reemplaza la cuenta, (2) la barra se elige con un toque y se recuerda por
// ejercicio, (3) −/+ saltan al peso cargable siguiente, y (4) una vez elegida
// la barra, los discos aparecen solos bajo el campo de peso de la tarjeta, sin
// abrir nada.
const BARRAS = [
  { lbs: 45, label: '45', nota: 'olímpica' },
  { lbs: 35, label: '35', nota: 'corta' },
  { lbs: 25, label: '25', nota: 'Smith' },
  { lbs: 0, label: 'Sin barra', nota: 'máquina' }
];
// Alto del disco en el dibujo, en % del más grande: el 45 llena, el 2.5 es un aro.
const ALTO_DISCO = { 45: 100, 35: 86, 25: 72, 10: 54, 5: 42, 2.5: 32 };

function openPlateModal(ej, initialLbs, onSaved) {
  const s = sheet('Discos · ' + ej.nombre);
  let barra = _barras[ej.id] != null ? Number(_barras[ej.id]) : DEFAULT_BAR_LBS;
  let peso = initialLbs != null && isFinite(initialLbs) ? Math.round(initialLbs * 10) / 10 : NaN;

  const pesoInput = el('input', {
    class: 'g-plate-input', type: 'text', inputmode: 'decimal', autocomplete: 'off',
    placeholder: '0', 'aria-label': 'Peso total en libras', value: isFinite(peso) ? String(peso) : ''
  });
  const paso = (dir) => {
    const b = el('button', { class: 'g-step-btn', type: 'button', 'aria-label': dir > 0 ? 'Subir al siguiente peso' : 'Bajar al peso anterior' }, [dir > 0 ? '+' : '−']);
    b.addEventListener('click', () => {
      const actual = isFinite(peso) ? peso : barra;
      const cerca = nearestLoadable(actual, barra);
      // Si el peso no es cargable, el primer toque lo lleva al cargable más
      // cercano en esa dirección; si ya lo es, salta un paso (5 lbs).
      peso = dir > 0
        ? (cerca.arriba > actual ? cerca.arriba : actual + cerca.paso)
        : Math.max(barra, cerca.abajo < actual ? cerca.abajo : actual - cerca.paso);
      pesoInput.value = String(peso);
      render();
    });
    return b;
  };
  s.modal.appendChild(el('div', { class: 'g-plate-pick' }, [paso(-1), el('div', { class: 'g-plate-field' }, [pesoInput, el('span', {}, ['lbs'])]), paso(1)]));

  const dibujo = el('div', { class: 'g-barbell', role: 'img' });
  s.modal.appendChild(dibujo);
  const nota = el('div', { class: 'g-plate-note' });
  s.modal.appendChild(nota);

  s.modal.appendChild(el('div', { class: 'g-modal-sub' }, ['Barra']));
  const chips = el('div', { class: 'g-chip-grid g-chip-grid-4' });
  BARRAS.forEach((b) => {
    const chip = el('button', { class: 'g-chip g-chip-two', type: 'button', 'data-lbs': String(b.lbs) }, [
      el('b', {}, [b.label]), el('span', {}, [b.nota])
    ]);
    chip.addEventListener('click', () => { barra = b.lbs; render(); });
    chips.appendChild(chip);
  });
  s.modal.appendChild(chips);

  function render() {
    [...chips.children].forEach((c) => c.classList.toggle('active', Number(c.dataset.lbs) === barra));
    clear(dibujo);
    nota.className = 'g-plate-note';
    const r = plateBreakdown(peso, barra);
    if (r.error) {
      nota.textContent = isFinite(peso) ? r.error : 'Escribe el peso total que quieres levantar.';
      dibujo.setAttribute('aria-label', 'Sin discos');
      dibujo.appendChild(el('div', { class: 'g-barbell-bar' }));
      return;
    }
    // Un lado de la barra: del centro hacia afuera, el disco más grande primero.
    const lado = el('div', { class: 'g-barbell-side' });
    r.perSide.forEach((p) => {
      for (let i = 0; i < p.cantidad; i++) {
        lado.appendChild(el('div', {
          class: 'g-barbell-plate',
          style: 'height:' + (ALTO_DISCO[p.disco] || 40) + '%;'
        }, [el('span', {}, [String(p.disco)])]));
      }
    });
    dibujo.appendChild(el('div', { class: 'g-barbell-bar' }));
    dibujo.appendChild(lado);
    const resumen = plateSummary(r);
    dibujo.setAttribute('aria-label', resumen ? 'Por lado: ' + resumen : 'Solo la barra');
    if (!r.exacto && r.restoLbs > 0) {
      nota.className = 'g-plate-note g-plate-warn';
      nota.textContent = 'No se llega exacto: con estos discos quedan ' + r.totalLbs + ' lbs. Usa − o + para ir al peso cargable.';
    } else {
      nota.textContent = resumen
        ? 'Por lado: ' + resumen + (barra > 0 ? ' · barra de ' + barra : '')
        : 'Solo la barra, sin discos.';
    }
  }
  pesoInput.addEventListener('input', () => { peso = parseDecimal(pesoInput.value); render(); });

  const cerrar = el('button', { class: 'g-btn-primary', type: 'button' }, ['Listo']);
  cerrar.addEventListener('click', () => {
    // Elegir la barra es lo que enciende "Por lado: …" en la tarjeta.
    _barras = { ..._barras, [ej.id]: barra };
    guard(prefSet('barras', _barras), 'guardando la barra').then(() => {
      s.close();
      if (onSaved) onSaved();
    });
  });
  s.modal.appendChild(cerrar);
  if (_barras[ej.id] != null) {
    const quitar = el('button', { class: 'g-btn-secondary', type: 'button' }, ['No mostrar discos en este ejercicio']);
    quitar.addEventListener('click', () => {
      const resto = { ..._barras };
      delete resto[ej.id];
      _barras = resto;
      guard(prefSet('barras', _barras), 'guardando la barra').then(() => { s.close(); if (onSaved) onSaved(); });
    });
    s.modal.appendChild(quitar);
  }
  render();
  s.open();
}

// ─── Agregar ejercicio a la sesión ────────────────────────────────────────────
function showAddExerciseModal(sesion, listEl) {
  pickExercise({
    title: 'Agregar ejercicio',
    // Primero los que usaste en la rutina de hoy (`tipo` guarda la última
    // rutina en la que agregaste cada ejercicio; ver attachExercise).
    featured: sesion.routine_type
      ? { label: sesion.routine_type, test: (e) => e.tipo === sesion.routine_type }
      : null,
    onPick: (e) => attachExercise(sesion, e, listEl),
    onCreate: () => showNewExerciseModal((newEj) => attachExercise(sesion, newEj, listEl))
  });
}

function attachExercise(sesion, ej, listEl) {
  // Agregar un ejercicio que YA está en la sesión creaba un segundo placeholder
  // huérfano y —peor— lo mandaba al final del orden: bastaba tocarlo por error
  // en el buscador para que el ejercicio en el que estabas trabajando saltara
  // al fondo de la lista. Ahora se detecta y solo se abre su card.
  guard(dbGetAllBy('sets', 'sesion_id', sesion.id), 'agregando ejercicio').then((sets) => {
    _openEj.add(ej.id);
    if (sets.some((s) => s.ejercicio_id === ej.id)) {
      toast(ej.nombre + ' ya está en esta sesión');
      refreshExercises(sesion, listEl);
      return;
    }
    const jobs = [];
    if (sesion.routine_type && ej.tipo !== sesion.routine_type) {
      ej.tipo = sesion.routine_type;
      jobs.push(dbPut('ejercicios', ej));
    }
    // Placeholder que ancla el ejercicio (se limpia al finalizar).
    jobs.push(dbPut('sets', {
      sesion_id: sesion.id, ejercicio_id: ej.id,
      peso: 0, reps: 0, orden: 0, status: STATUS.PENDING, ts: Date.now()
    }));
    sesion.ej_orden = (sesion.ej_orden || []).filter((id) => id !== ej.id).concat([ej.id]);
    jobs.push(dbPut('sesiones', sesion));
    return Promise.all(jobs).then(() => refreshExercises(sesion, listEl));
  });
}

// ─── Cardio ───────────────────────────────────────────────────────────────────
function refreshCardio(sesion, wrap) {
  clear(wrap);
  return guard(dbGetAllBy('cardio', 'sesion_id', sesion.id), 'cargando cardio').then((rows) => {
    if (rows.length === 0) return;
    wrap.appendChild(el('div', { class: 'g-section-label' }, ['CARDIO']));
    rows.sort((a, b) => (a.orden || a.id) - (b.orden || b.id)).forEach((c) => {
      wrap.appendChild(buildCardioRow(c, () => refreshCardio(sesion, wrap)));
    });
  });
}

export function buildCardioRow(c, onDeleted) {
  const meta = [];
  if (c.velocidad_kmh != null) meta.push(c.velocidad_kmh + ' km/h');
  if (c.inclinacion != null) meta.push('incl. ' + c.inclinacion);
  const card = el('div', { class: 'g-recent-card' }, [
    el('div', {}, [
      el('div', { class: 'g-recent-name' }, ['🏃 ' + c.tipo]),
      el('div', { class: 'g-recent-sub' }, [c.duracion_min + ' min' + (meta.length ? ' · ' + meta.join(' · ') : '')])
    ])
  ]);
  if (onDeleted) {
    const del = el('button', { class: 'g-set-del', type: 'button', title: 'Eliminar' }, ['×']);
    del.addEventListener('click', () => {
      guard(dbDelete('cardio', c.id), 'eliminando cardio').then(onDeleted);
    });
    card.appendChild(del);
  }
  return card;
}

function showAddCardioModal(sesion, wrap) {
  const s = sheet('Agregar cardio');
  s.modal.appendChild(el('div', { class: 'g-modal-sub' }, ['Tipo']));
  const tipoInput = el('input', {
    class: 'g-modal-input', type: 'text', placeholder: 'Ej. Caminadora, Bicicleta, Escaladora…', autocomplete: 'off'
  });
  s.modal.appendChild(tipoInput);
  const sugg = el('div', { class: 'g-suggest' });
  s.modal.appendChild(sugg);

  s.modal.appendChild(el('div', { class: 'g-modal-sub', style: 'margin-top:12px;' }, ['Duración (min)']));
  const durInput = el('input', { class: 'g-modal-input', type: 'number', inputmode: 'numeric', placeholder: '10', min: '1' });
  s.modal.appendChild(durInput);

  s.modal.appendChild(el('div', { class: 'g-modal-sub', style: 'margin-top:12px;' }, ['Velocidad km/h · opcional']));
  const velInput = el('input', { class: 'g-modal-input', type: 'text', inputmode: 'decimal', placeholder: 'Ej. 4' });
  s.modal.appendChild(velInput);

  s.modal.appendChild(el('div', { class: 'g-modal-sub', style: 'margin-top:12px;' }, ['Inclinación · opcional']));
  const incInput = el('input', { class: 'g-modal-input', type: 'text', inputmode: 'decimal', placeholder: 'Ej. 10' });
  s.modal.appendChild(incInput);

  guard(dbGetAll('cardio'), 'tipos de cardio').then((all) => {
    // Orden alfabético en español: con sort() a secas un nombre que empieza con tilde
    // (Á, É) o en minúscula quedaba al final de la lista.
    const tipos = [...new Set(all.map((c) => c.tipo).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
    attachSuggest(tipoInput, sugg, () => tipos, (n) => { tipoInput.value = n; }, normalizeKey);
  });

  const save = el('button', { class: 'g-btn-primary', type: 'button' }, ['Agregar']);
  save.addEventListener('click', () => {
    const tipo = tipoInput.value.trim();
    const dur = parseInt(durInput.value, 10);
    if (!tipo) { toast('Escribe el tipo de cardio'); return; }
    if (!(dur > 0)) { toast('Duración en minutos requerida'); return; }
    const vel = parseDecimal(velInput.value);
    const inc = parseDecimal(incInput.value);
    guard(dbPut('cardio', {
      sesion_id: sesion.id, tipo, duracion_min: dur,
      velocidad_kmh: isFinite(vel) ? vel : null,
      inclinacion: isFinite(inc) ? inc : null,
      ts: Date.now()
    }), 'guardando cardio').then(() => {
      s.close();
      toast('Cardio agregado');
      refreshCardio(sesion, wrap);
    });
  });
  s.modal.appendChild(save);
  s.open();
  setTimeout(() => tipoInput.focus(), 80);
}

// ─── Finalizar ────────────────────────────────────────────────────────────────
function confirmFinalize(sesion, panel) {
  guard(Promise.all([
    dbGetAllBy('sets', 'sesion_id', sesion.id),
    dbGetAllBy('cardio', 'sesion_id', sesion.id)
  ]), 'preparando cierre').then(([sets, cardio]) => {
    const visible = visibleSets(sets).filter((s) => !isAutofillLeftover(s, sesion));
    const registrados = visible.filter((s) => (s.status || STATUS.DONE) === STATUS.DONE);
    const sinRegistrar = visible.length - registrados.length;
    const dur = Date.now() - (sesion.timestamp_inicio || Date.now());
    const volLbs = Math.round(kgToLbs(volumeKg(visible)) || 0);
    const cardioMin = cardio.reduce((sum, c) => sum + (Number(c.duracion_min) || 0), 0);

    // Ejercicios que se quedaron sin UN solo set registrado. Importa decirlo
    // aquí y no después: al finalizar desaparecen de la sesión, y como el molde
    // de la próxima vez ES esta sesión, tampoco se propondrán. Sin este aviso el
    // plan se encogería solo, en silencio, y semanas después.
    const conRegistro = new Set(registrados.map((s) => s.ejercicio_id));
    // Se parte de `sets` (con anclas), no de `visible`: sin propuestos, un
    // ejercicio sin nada registrado solo tiene su ancla oculta.
    const ejSinRegistro = [...new Set(sets.map((s) => s.ejercicio_id))]
      .filter((id) => !conRegistro.has(id));
    const nEj = conRegistro.size;

    const s = sheet('¿Finalizar sesión?');
    const summary = el('div', { class: 'g-confirm-summary' }, [
      confirmRow('Duración', fmtDuration(dur)),
      confirmRow('Ejercicios', String(nEj)),
      confirmRow('Sets registrados', registrados.length + ' / ' + visible.length),
      confirmRow('Volumen total', fmtInt(volLbs) + ' lbs')
    ]);
    if (cardioMin > 0) summary.appendChild(confirmRow('Cardio', cardioMin + ' min'));
    s.modal.appendChild(summary);
    if (sinRegistrar > 0) {
      s.modal.appendChild(el('div', { class: 'g-confirm-warn' }, [
        sinRegistrar + (sinRegistrar === 1 ? ' set sin registrar se descartará.' : ' sets sin registrar se descartarán.')
      ]));
    }
    if (ejSinRegistro.length > 0) {
      const aviso = el('div', { class: 'g-confirm-warn' });
      s.modal.appendChild(aviso);
      guard(Promise.all([dbGetAll('ejercicios'), prefGet(TEMPLATES_PREF, [])]), 'nombres de ejercicios').then(([ejs, rawTpl]) => {
        const ejMap = {};
        ejs.forEach((e) => { ejMap[e.id] = e; });
        const nombre = (id) => (ejMap[id] ? ejMap[id].nombre : 'un ejercicio');
        // Con plantilla no se pierde nada: la próxima vez vuelve a salir, y con
        // la marca "No lo hiciste la última vez". Sin plantilla sí desaparece.
        const tpl = findTemplate(rawTpl, sesion.routine_type);
        const vuelven = tpl ? ejSinRegistro.filter((id) => tpl.ejercicios.includes(id)) : [];
        const sePierden = ejSinRegistro.filter((id) => vuelven.indexOf(id) < 0);
        const frases = [];
        if (sePierden.length) {
          const uno = sePierden.length === 1;
          frases.push(sePierden.map(nombre).join(', ') + (uno ? ' no tiene' : ' no tienen') +
            ' ningún set registrado, así que no ' + (uno ? 'entrará' : 'entrarán') +
            ' en la propuesta de tu próximo ' + (sesion.routine_type || 'entrenamiento') + '.');
        }
        if (vuelven.length) {
          const uno = vuelven.length === 1;
          frases.push(vuelven.map(nombre).join(', ') + (uno ? ' no tiene' : ' no tienen') +
            ' ningún set registrado. Tu plantilla ' + (uno ? 'lo' : 'los') + ' volverá a proponer la próxima vez.');
        }
        clear(aviso);
        aviso.appendChild(document.createTextNode(frases.join(' ')));
      });
    }
    const doneBtn = el('button', { class: 'g-btn-primary', type: 'button' }, ['Finalizar y guardar']);
    once(doneBtn, () => {
      s.close();
      return finalizeSession(sesion, sets, panel, { silent: false });
    });
    const contBtn = el('button', { class: 'g-btn-secondary', type: 'button' }, ['Continuar entrenando']);
    contBtn.addEventListener('click', () => s.close());
    s.modal.appendChild(doneBtn);
    s.modal.appendChild(contBtn);
    s.open();
  });
}

// Cierre real: borra TODOS los Pending (placeholders y copiados sin hacer).
// silent=true (desde "Guardar y cerrar"): la duración se estima con el último
// set registrado, no con "ahora" (evita sesiones fantasma de 20 horas).
function finalizeSession(sesion, sets, panel, { silent }) {
  const pendings = sets.filter((s) => s.status === STATUS.PENDING);
  const inicio = sesion.timestamp_inicio || Date.now();
  let fin = Date.now();
  if (silent) {
    const lastTs = Math.max(0, ...sets.map((s) => s.ts || 0));
    if (lastTs > inicio) fin = lastTs;
    else if (sesion.duracion_ms) fin = inicio + sesion.duracion_ms;
  }
  sesion.finalizada = true;
  sesion.duracion_ms = Math.max(0, fin - inicio);
  return guard(
    Promise.all(pendings.map((s) => dbDelete('sets', s.id))).then(() => dbPut('sesiones', sesion)),
    'finalizando sesión'
  ).then(() => {
    stopSessionTimer();
    stopRest();
    releaseAwake();
    _ack = null;
    _openEj = new Set();
    _restOverrides = {};
    toast('Sesión guardada');
    renderEntrenar(panel);
  });
}
