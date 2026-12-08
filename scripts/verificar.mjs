// Verificación de funciones de punta a punta, como las usa Esteban: abre la app en un
// iPhone 11 simulado (táctil), hace la acción con toques y comprueba dos cosas, lo que
// se ve en pantalla y lo que quedó guardado en IndexedDB.
//
// Uso:  node scripts/verificar.mjs <recorrido> [carpeta de evidencia]
//       PW_CHANNEL=chrome node scripts/verificar.mjs <recorrido>   (con el Chrome del equipo)
// Recorridos: doctor · registrar-set · quitar-ejercicio · copiar-sets · todos
//
// Cada recorrido usa un contexto nuevo del navegador, con su propia base vacía: nunca
// toca los datos reales del iPhone ni de otra corrida. La evidencia (capturas y un
// evidencia.json) queda en la carpeta temporal del sistema y sobrevive al cierre.
// Sale con código 1 si algo falla. Lo documenta .claude/skills/verify-gym-tracker/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { RAIZ, servirRepo, abrirNavegador, restaurarSeed, leerAlmacen } from './_arnes.mjs';

const RECORRIDOS = ['doctor', 'registrar-set', 'quitar-ejercicio', 'copiar-sets'];
const pedido = process.argv[2];
if (!pedido || (pedido !== 'todos' && !RECORRIDOS.includes(pedido))) {
  console.error(`Uso: node scripts/verificar.mjs <${[...RECORRIDOS, 'todos'].join('|')}> [carpeta]`);
  process.exit(2);
}
const SALIDA = process.argv[3] ?? path.join(tmpdir(), 'verificar-gym-tracker', new Date().toISOString().replaceAll(/[:.]/g, '-'));
mkdirSync(SALIDA, { recursive: true });

// La sesión abierta es la única sin finalizar (misma regla que js/ui/entrenar.js).
async function sesionActiva(page) {
  const sesiones = await leerAlmacen(page, 'sesiones');
  return sesiones.find((s) => s.finalizada !== true) ?? null;
}
async function setsDe(page, sesionId, ejercicioId) {
  const sets = await leerAlmacen(page, 'sets');
  return sets.filter((s) => s.sesion_id === sesionId && (ejercicioId === undefined || s.ejercicio_id === ejercicioId));
}

// Desde la pantalla de inicio: repetir el primer día de la lista y abrir la primera tarjeta.
async function empezarSesionYAbrirTarjeta(page) {
  await page.tap('.g-start-cta');
  await page.waitForSelector('.g-modal .g-list-row', { timeout: 10_000 });
  await page.tap('.g-modal .g-list-row');
  await page.waitForSelector('.g-ex-card', { timeout: 10_000 });
  await page.waitForTimeout(600);
  await page.tap('.g-ex-card .g-ex-head');
  await page.waitForSelector('.g-ex-card.open', { timeout: 5000 });
  await page.waitForTimeout(400);
  return Number(await page.getAttribute('.g-ex-card.open', 'data-drag-id'));
}

const recorridos = {
  // ¿Vale la pena conducir esta copia? Carga sin errores, versión coherente, base abre.
  async doctor(page, base, ev) {
    const sw = readFileSync(path.join(RAIZ, 'sw.js'), 'utf8').match(/"gymtracker-" \+ "([^"]+)"/)?.[1];
    const app = readFileSync(path.join(RAIZ, 'js/swupdate.js'), 'utf8').match(/APP_VERSION = '([^']+)'/)?.[1];
    ev.versiones = { sw, app };
    if (!sw || !app) throw new Error('no se pudo leer CACHE de sw.js o APP_VERSION de js/swupdate.js (¿cambió el formato de esa línea?)');
    if (sw !== app) throw new Error(`CACHE de sw.js (${sw}) y APP_VERSION (${app}) no coinciden`);
    await page.goto(base);
    await page.waitForSelector('.g-modal', { timeout: 10_000 }); // base vacía: ofrece restaurar
    // Si IndexedDB no abre, leerAlmacen lanza y el doctor falla.
    ev.preferencias_guardadas = (await leerAlmacen(page, 'preferencias')).length;
  },

  // Registrar un set con "+": aparece en la tarjeta, queda Done en la base y arranca el descanso.
  async 'registrar-set'(page, base, ev, foto) {
    await restaurarSeed(page, base);
    const ejId = await empezarSesionYAbrirTarjeta(page);
    const ses = await sesionActiva(page);
    const antes = (await setsDe(page, ses.id, ejId)).filter((s) => s.status === 'Done').length;
    await foto('antes');
    await page.tap('.g-ex-card.open .g-confirm-set');
    await page.waitForSelector('.g-rest-bar:not(.hidden)', { timeout: 5000 });
    await page.waitForTimeout(400);
    await foto('despues');
    const despues = (await setsDe(page, ses.id, ejId)).filter((s) => s.status === 'Done');
    ev.sets_done = { antes, despues: despues.length, ultimo: despues.at(-1) };
    if (despues.length !== antes + 1) throw new Error(`se esperaba 1 set Done más y hay ${despues.length - antes}`);
  },

  // Quitar un ejercicio de la sesión: la tarjeta desaparece, sus sets se borran y sale de ej_orden.
  async 'quitar-ejercicio'(page, base, ev, foto) {
    await restaurarSeed(page, base);
    const ejId = await empezarSesionYAbrirTarjeta(page);
    const ses = await sesionActiva(page);
    ev.antes = { sets: (await setsDe(page, ses.id, ejId)).length, en_orden: (ses.ej_orden || []).includes(ejId) };
    await page.tap('.g-ex-card.open [aria-label="Quitar ejercicio"]');
    await page.waitForSelector('.g-modal .g-danger', { timeout: 5000 });
    await foto('confirmacion');
    await page.tap('.g-modal .g-danger');
    await page.waitForSelector(`.g-ex-card[data-drag-id="${ejId}"]`, { state: 'detached', timeout: 5000 });
    await foto('despues');
    const sesDespues = await sesionActiva(page);
    ev.despues = { sets: (await setsDe(page, ses.id, ejId)).length, en_orden: (sesDespues.ej_orden || []).includes(ejId) };
    if (ev.despues.sets !== 0) throw new Error(`quedaron ${ev.despues.sets} sets del ejercicio en la base`);
    if (ev.despues.en_orden) throw new Error('el ejercicio sigue en ej_orden de la sesión');
  },

  // Copiar los sets de la última sesión: aviso "N sets propuestos" y N sets Pending nuevos.
  async 'copiar-sets'(page, base, ev, foto) {
    await restaurarSeed(page, base);
    const ejId = await empezarSesionYAbrirTarjeta(page);
    const ses = await sesionActiva(page);
    const antes = (await setsDe(page, ses.id, ejId)).length;
    await page.tap('.g-ex-card.open .g-last-toggle');
    await page.waitForSelector('.g-ex-card.open .g-copy-last', { timeout: 5000 });
    await foto('ultima-sesion');
    await page.tap('.g-ex-card.open .g-copy-last');
    const aviso = await page.waitForSelector('.toast:has-text("sets propuestos")', { timeout: 5000 });
    const n = Number((await aviso.textContent()).match(/(\d+) sets propuestos/)?.[1]);
    await page.waitForTimeout(400);
    await foto('despues');
    const despues = await setsDe(page, ses.id, ejId);
    ev.copiados = { aviso: n, antes, despues: despues.length };
    if (!(n > 0)) throw new Error('el aviso no dice cuántos sets copió');
    if (despues.length !== antes + n) throw new Error(`el aviso dice ${n} y la base tiene ${despues.length - antes} sets nuevos`);
  },
};

const servidor = await servirRepo();
const { navegador, devices } = await abrirNavegador();
const resultados = [];
try {
  for (const nombre of pedido === 'todos' ? RECORRIDOS : [pedido]) {
    const contexto = await navegador.newContext({ ...devices['iPhone 11'], hasTouch: true });
    const page = await contexto.newPage();
    const ev = { recorrido: nombre, errores_consola: [] };
    page.on('console', (m) => { if (m.type() === 'error') ev.errores_consola.push(m.text()); });
    page.on('pageerror', (e) => ev.errores_consola.push(e.message));
    // Espera a que terminen las animaciones de hojas y tarjetas antes de capturar.
    const foto = async (etiqueta) => {
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(SALIDA, `${nombre}-${etiqueta}.png`) });
    };
    try {
      await recorridos[nombre](page, servidor.base, ev, foto);
      if (ev.errores_consola.length > 0) throw new Error('errores de consola: ' + ev.errores_consola.join(' | '));
      ev.ok = true;
    } catch (err) {
      ev.ok = false;
      ev.fallo = err.message;
      await foto('fallo').catch(() => { /* la página pudo cerrarse */ });
    }
    resultados.push(ev);
    console.log(`${ev.ok ? 'OK   ' : 'FALLA'} ${nombre}${ev.ok ? '' : ': ' + ev.fallo}`);
    await contexto.close();
  }
} finally {
  await navegador.close();
  await servidor.cerrar();
}
writeFileSync(path.join(SALIDA, 'evidencia.json'), JSON.stringify(resultados, null, 2));
console.log(`Evidencia: ${SALIDA}`);
process.exit(resultados.every((r) => r.ok) ? 0 : 1);
