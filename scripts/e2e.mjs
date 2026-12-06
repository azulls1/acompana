// Recorrido de punta a punta con un navegador SIN ventana contra scripts/servidor_local.py (API real, sin Postgres ni Redis)
// y el build de producción de Angular servido por un servidor estático mínimo. Lo corre `bash scripts/verificar.sh --e2e`.
//   Requiere: `ng build` hecho, frontend/node_modules (playwright-core) y un Chromium ya descargado
//   (variable CHROMIUM, o el chromium_headless_shell de la caché de Playwright).
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, createReadStream, statSync } from 'node:fs';
import http from 'node:http';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(RAIZ, 'frontend', 'dist', 'frontend', 'browser');
const { chromium } = createRequire(join(RAIZ, 'frontend', 'package.json'))('playwright-core');
const PUERTO_API = 8765;
const PUERTO_WEB = 4765;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };

function chromiumLocal() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const linux = join(homedir(), '.cache', 'ms-playwright');
  for (const base of [cache, linux]) {
    if (!existsSync(base)) continue;
    const dirs = readdirSync(base).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse();
    for (const d of dirs) {
      for (const sub of ['chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-linux64/chrome-headless-shell']) {
        const ruta = join(base, d, sub);
        if (existsSync(ruta)) return ruta;
      }
    }
  }
  return undefined; // que Playwright use el suyo
}

function servidorEstatico() {
  return http.createServer((req, res) => {
    if (req.url.startsWith('/api/')) {
      const p = http.request({ host: '127.0.0.1', port: PUERTO_API, path: req.url, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
      p.on('error', () => { res.writeHead(502); res.end(); });
      req.pipe(p);
      return;
    }
    let f = join(DIST, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(DIST) || !existsSync(f) || statSync(f).isDirectory()) f = join(DIST, 'index.html');
    res.writeHead(200, { 'content-type': TIPOS[extname(f)] ?? 'application/octet-stream' });
    createReadStream(f).pipe(res);
  }).listen(PUERTO_WEB, '127.0.0.1');
}

async function esperarApi() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PUERTO_API}/api/modelo`); if (r.ok) return; } catch { /* aún no */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('el servidor local no respondió en 30 s');
}

const resultados = [];
async function paso(nombre, fn) {
  try { await fn(); resultados.push([nombre, true, '']); console.log(`  OK     ${nombre}`); }
  catch (e) { resultados.push([nombre, false, String(e.message ?? e).split('\n')[0]]); console.log(`  FALLA  ${nombre}\n         ${String(e.message ?? e).split('\n')[0]}`); }
}
const afirma = (cond, msg) => { if (!cond) throw new Error(msg); };

if (!existsSync(join(DIST, 'index.html'))) { console.error('falta frontend/dist: corre antes `npx ng build`'); process.exit(2); }
const python = existsSync(join(RAIZ, 'backend', '.venv', 'bin', 'python')) ? join(RAIZ, 'backend', '.venv', 'bin', 'python') : 'python3';
const api = spawn(python, [join(RAIZ, 'scripts', 'servidor_local.py')], { env: { ...process.env, PUERTO: String(PUERTO_API) }, stdio: 'ignore' });
const web = servidorEstatico();
let navegador;
const cerrar = async () => { try { await navegador?.close(); } catch { /* ya cerrado */ } web.close(); api.kill(); };
process.on('SIGINT', async () => { await cerrar(); process.exit(130); });

try {
  await esperarApi();
  navegador = await chromium.launch({ executablePath: chromiumLocal(), headless: true });
  const BASE = `http://127.0.0.1:${PUERTO_WEB}`;
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const pagina = await contexto.newPage();
  const errores = [];
  pagina.on('pageerror', (e) => errores.push(`pageerror: ${e.message}`));
  pagina.on('console', (m) => { if (m.type() === 'error' && !/503|429|500|Failed to load resource/.test(m.text())) errores.push(`console: ${m.text()}`); });

  const RUTAS = ['resumen', 'problema', 'equipo', 'funcion/percepcion', 'funcion/motora', 'funcion/memoria', 'funcion/emocion', 'unificado', 'modelo',
    'simulador', 'conclusion', 'referencias', 'cumplimiento', 'descargas'];

  await paso('las 14 rutas cargan con su título, un h1 y sin errores de consola', async () => {
    for (const r of RUTAS) {
      await pagina.goto(`${BASE}/${r}`);
      await pagina.waitForSelector('h1', { timeout: 10000 });
      afirma(/Acompaña/.test(await pagina.title()), `${r}: título «${await pagina.title()}»`);
    }
    afirma(errores.length === 0, errores.join(' | '));
  });

  await paso('una ruta inexistente muestra la 404 con la URL pedida y sale a Resumen', async () => {
    await pagina.goto(`${BASE}/esto/no-existe?x=1`);
    await pagina.locator('[data-prueba="url-pedida"]', { hasText: '/esto/no-existe?x=1' }).waitFor({ timeout: 10000 });
    await pagina.getByRole('link', { name: 'Ir al Resumen' }).click();
    await pagina.waitForURL('**/resumen');
  });

  await paso('sin desplazamiento horizontal a 360 px y a 640 px (equivale a 200 % de zoom) en las 14 rutas', async () => {
    for (const ancho of [360, 640]) {
      await pagina.setViewportSize({ width: ancho, height: 800 });
      for (const r of RUTAS) {
        await pagina.goto(`${BASE}/${r}`);
        await pagina.waitForSelector('h1');
        await pagina.waitForTimeout(150);
        const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        afirma(sobra <= 1, `${r} a ${ancho} px: sobran ${sobra} px a lo ancho`);
      }
    }
    await pagina.setViewportSize({ width: 1280, height: 900 });
  });

  await paso('teclado: el primer Tab llega a «Saltar al contenido» y el foco visible mide 3 px', async () => {
    await pagina.goto(`${BASE}/resumen`);
    await pagina.waitForSelector('h1');
    await pagina.keyboard.press('Tab');
    const primero = await pagina.evaluate(() => document.activeElement?.textContent?.trim());
    afirma(primero === 'Saltar al contenido', `el primer foco fue «${primero}»`);
    await pagina.keyboard.press('Tab');
    const ancho = await pagina.evaluate(() => getComputedStyle(document.activeElement).outlineWidth);
    afirma(ancho === '3px', `el anillo de foco mide ${ancho}`);
  });

  await paso('objetivos táctiles: botones y enlaces de la barra y del simulador de al menos 24 × 24 px', async () => {
    await pagina.goto(`${BASE}/simulador`);
    await pagina.getByRole('heading', { name: 'Acción elegida' }).waitFor();
    const chicos = await pagina.evaluate(() => [...document.querySelectorAll('button, nav a, [role="group"] button')]
      .filter((e) => e.offsetParent !== null && !e.closest('.sr-only'))
      .map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), w: r.width, h: r.height }; })
      .filter((x) => x.w < 24 || x.h < 24));
    afirma(chicos.length === 0, `demasiado chicos: ${JSON.stringify(chicos.slice(0, 5))}`);
  });

  await paso('simulador → refuerzo: un escenario nuevo recalcula y un resultado se guarda en la memoria del robot', async () => {
    await pagina.goto(`${BASE}/simulador`);
    await pagina.getByRole('heading', { name: 'Acción elegida' }).waitFor();
    await pagina.getByRole('button', { name: 'Negativa', exact: true }).click();
    await pagina.waitForSelector('text=Calculando', { state: 'detached', timeout: 10000 }).catch(() => {});
    await pagina.getByRole('button', { name: 'La persona aceptó' }).click();
    await pagina.waitForSelector('text=El robot todavía no ha aprendido nada', { state: 'detached', timeout: 10000 });
  });

  await paso('simulador → entrenamiento: corre y dibuja la curva con su tabla equivalente', async () => {
    await pagina.getByRole('button', { name: 'Entrenar al robot' }).click();
    await pagina.waitForSelector('text=Ver los datos de la curva en una tabla', { timeout: 20000 });
    await pagina.locator('summary', { hasText: 'Ver los datos de la curva' }).click();
    afirma((await pagina.locator('details table tbody tr').count()) >= 5, 'la tabla de datos no tiene filas');
  });

  await paso('lecturas transitorias: dos 503 seguidos se reintentan y la página termina cargando', async () => {
    let n = 0;
    await pagina.route('**/api/contenido', (ruta) => (++n <= 2 ? ruta.fulfill({ status: 503, body: '{}' }) : ruta.continue()));
    await pagina.goto(`${BASE}/conclusion`);
    await pagina.waitForSelector('text=Referencias →', { timeout: 15000 });
    afirma(n === 3, `se pidió ${n} vez/veces (se esperaban 3)`);
    await pagina.unroute('**/api/contenido');
  });

  await paso('lecturas fallidas: tras agotar los reintentos aparece el error con «Reintentar»', async () => {
    await pagina.route('**/api/cumplimiento', (ruta) => ruta.fulfill({ status: 503, body: '{}' }));
    await pagina.goto(`${BASE}/cumplimiento`);
    await pagina.getByRole('button', { name: 'Reintentar' }).waitFor({ timeout: 15000 });
    afirma(await pagina.getByRole('alert').first().isVisible(), 'el error no se anuncia con role=alert');
    // el servidor se recupera: el botón vuelve a pedir los datos y la página se llena
    await pagina.unroute('**/api/cumplimiento');
    await pagina.getByRole('button', { name: 'Reintentar' }).click();
    await pagina.waitForSelector('text=Cumple', { timeout: 15000 });
  });

  await paso('simulador: un error al actualizar deja visible el último resultado y muestra el aviso', async () => {
    await pagina.goto(`${BASE}/simulador`);
    await pagina.getByRole('heading', { name: 'Acción elegida' }).waitFor();
    await pagina.route('**/api/simulador/paso', (ruta) => ruta.fulfill({ status: 500, contentType: 'application/json', body: '{"detail":"fallo de prueba"}' }));
    await pagina.getByRole('button', { name: 'Positiva', exact: true }).click();
    await pagina.getByRole('alert').first().waitFor({ timeout: 10000 });
    afirma(await pagina.getByRole('heading', { name: 'Acción elegida' }).isVisible(), 'el último resultado desapareció');
    await pagina.unroute('**/api/simulador/paso');
  });

  afirma(true, '');
} catch (e) {
  resultados.push(['preparación del entorno', false, String(e.message ?? e)]);
  console.error(e);
} finally {
  await cerrar();
}

const fallas = resultados.filter((r) => !r[1]).length;
console.log(`\n${resultados.length - fallas} de ${resultados.length} comprobaciones del recorrido en OK`);
process.exit(fallas === 0 ? 0 : 1);
