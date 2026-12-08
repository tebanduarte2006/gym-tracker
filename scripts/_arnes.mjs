// Arnés compartido de las pruebas en navegador: una sola forma de servir el repo,
// cargar Playwright, restaurar el seed y tocar con el dedo. Lo usan
// scripts/capturas-iphone.mjs y scripts/verificar.mjs; no se crea otro.
// Playwright NO es dependencia del proyecto: en la nube viene global; en local,
// `npm i -g playwright` y PW_CHANNEL=chrome para usar el Chrome del equipo.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';

export const RAIZ = path.resolve(import.meta.dirname, '..');

const TIPOS = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'
};

// Sirve el repo en un puerto libre de 127.0.0.1. Devuelve la URL base y cómo cerrarlo.
export async function servirRepo() {
  const servidor = createServer(async (req, res) => {
    let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (ruta.endsWith('/')) ruta += 'index.html';
    const archivo = path.join(RAIZ, ruta);
    // RAIZ + separador: sin él, una carpeta hermana con el mismo prefijo pasaría el filtro.
    if (archivo !== RAIZ && !archivo.startsWith(RAIZ + path.sep)) { res.writeHead(403).end(); return; }
    try {
      const cuerpo = await readFile(archivo);
      res.writeHead(200, { 'content-type': TIPOS[path.extname(archivo)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(cuerpo);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((ok) => { servidor.listen(0, '127.0.0.1', ok); });
  return {
    base: `http://127.0.0.1:${servidor.address().port}/`,
    cerrar: () => new Promise((ok) => { servidor.close(ok); }),
  };
}

export function cargarPlaywright() {
  const require = createRequire(import.meta.url);
  try { return require('playwright'); } catch { /* no está en el proyecto: se busca el global */ }
  return require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
}

// PW_CHANNEL=chrome usa el Chrome instalado en el equipo en vez del Chromium de Playwright.
export async function abrirNavegador() {
  const { chromium, devices } = cargarPlaywright();
  const navegador = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
  return { navegador, devices };
}

// Primera apertura con la base vacía: restaurar el seed y aceptar las dos ofertas de
// músculos (agosto y noviembre). `alCapturar(nombre)` es opcional (lo usa capturas).
export async function restaurarSeed(page, base, alCapturar = null) {
  await page.goto(base);
  await page.waitForSelector('.g-modal', { timeout: 10_000 });
  if (alCapturar) await alCapturar('01-restaurar');
  await page.click('.g-modal .g-btn-primary');
  await page.waitForSelector('text=Lista de músculos nueva', { timeout: 10_000 });
  await page.click('.g-modal .g-btn-primary');
  await page.waitForSelector('text=Revisión de músculos', { timeout: 10_000 });
  if (alCapturar) await alCapturar('01b-revision-musculos');
  await page.click('.g-modal:has-text("Revisión de músculos") .g-btn-primary');
  await page.waitForTimeout(800);
}

// Arrastre con el DEDO de verdad (CDP Input.dispatchTouchEvent), no con el
// ratón: pulsación larga sobre el centro de `selector`, luego `dy` px hacia
// abajo en pasos, y soltar. docs/rutas/gestos-y-reordenar.md.
export async function arrastrarConDedo(page, selector, dy) {
  const cdp = await page.context().newCDPSession(page);
  const box = await page.locator(selector).first().boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const toque = (type, yy) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy, id: 1 }]
  });
  await toque('touchStart', y);
  await page.waitForTimeout(450); // vence la pulsación larga (320 ms)
  const pasos = 12;
  for (let i = 1; i <= pasos; i++) {
    await toque('touchMove', y + (dy * i) / pasos);
    await page.waitForTimeout(16);
  }
  await toque('touchEnd', y + dy);
  await page.waitForTimeout(300);
  await cdp.detach();
}

// Lee un almacén entero de IndexedDB desde la página: es la segunda vista, independiente
// de la pantalla, para probar que una acción sí quedó guardada.
export function leerAlmacen(page, almacen) {
  return page.evaluate((nombre) => new Promise((ok, mal) => {
    const req = indexedDB.open('gymtracker-db');
    req.onerror = () => mal(req.error);
    req.onsuccess = () => {
      const db = req.result;
      try {
        const todo = db.transaction(nombre, 'readonly').objectStore(nombre).getAll();
        todo.onsuccess = () => { db.close(); ok(todo.result); };
        todo.onerror = () => { db.close(); mal(todo.error); };
      } catch (err) {
        db.close(); // almacén inexistente: se cierra igual y se informa
        mal(err);
      }
    };
  }), almacen);
}
