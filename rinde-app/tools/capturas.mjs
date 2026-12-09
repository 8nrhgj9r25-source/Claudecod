// Rinde — App Store screenshots for the 6,9" iPhone (1320 × 2868 px), taken from the iPhone build (www/)
// with invented demo data (tools/demo.mjs) and framed with a short headline.
//   cd rinde-app && node ../rinde/tools/build.mjs --app && node tools/capturas.mjs
// Only needed to regenerate the images; it uses Playwright with Chromium (npx playwright install chromium).
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join, extname, dirname, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { DEMO_TODAY, DEMO_NAME, DEMO_TICKETS, DEMO_LIST } from './demo.mjs';
import { ramaSVG } from '../../rinde/js/ui/botanica.js';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const WWW = join(APP, 'www');
const OUT = join(APP, 'store', 'capturas');
const FONTS = join(APP, '..', 'rinde', 'fonts');
const { chromium } = createRequire(import.meta.url)('playwright');
if (!existsSync(join(WWW, 'index.html'))) throw new Error('Falta www/: ejecuta antes «node ../rinde/tools/build.mjs --app».');
mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- tiny static server for www/
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.gz': 'application/gzip', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  const rel = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '') || 'index.html';
  const file = join(WWW, rel);
  if (!file.startsWith(WWW + sep) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

// ---------------------------------------------------------------- what each screenshot shows
// The companion of the pictures, and the cuisines and home of the demo person (invented, like the tickets).
const KIND = 'chapi';
const SHOTS = [
  { file: '01-mi-mes', title: 'Tu mes, de un vistazo', sub: 'Lo que llevas gastado, lo que te queda y qué puedes cocinar hoy.', tab: 'mes' },
  { file: '02-companero', title: 'Elige quién te acompaña', sub: 'Seis compañeros, cada uno con su forma de ser.', pick: true },
  { file: '03-ticket', title: 'Foto al ticket y listo', sub: 'Rinde lee los productos en tu iPhone. Tú revisas y guardas.', ticket: true },
  { file: '04-despensa', title: 'Tu despensa, en orden', sub: 'Comida, limpieza y aseo, cada cosa en su sitio.', tab: 'compra', sub2: 'despensa' },
  { file: '05-recetas', title: 'Recetas de casa y del mundo', sub: 'De tus cocinas favoritas, con su coste y lo que te falta.', tab: 'recetas' },
  { file: '06-menu', title: 'El menú de la semana', sub: 'Desayuno, comida y cena con lo que ya tienes.', tab: 'menu' },
  { file: '07-lista', title: 'La lista, por pasillos', sub: 'Con lo que pide tu menú y lo que se acaba en casa.', tab: 'compra', sub2: 'lista' },
  { file: '08-precios', title: 'Sabrás cuándo sube un precio', sub: 'Qué ha subido y qué ha bajado desde tu última compra.', tab: 'compra', sub2: 'precios' },
  { file: '09-retos', title: 'Ahorrar también es un juego', sub: 'Retos sencillos y un compañero que te anima.', tab: 'retos' },
];

const b = await chromium.launch({ args: ['--lang=es-ES'], env: { ...process.env, LANG: 'es_ES.UTF-8', LANGUAGE: 'es_ES:es' } }); // Spanish date fields
const ctx = await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'light', locale: 'es-ES', timezoneId: 'Europe/Madrid' });
const p = await ctx.newPage();
// a calm morning: the greeting matches the 9:41 of the status bar
await p.clock.setFixedTime(new Date(`${DEMO_TODAY}T09:41:00+01:00`));
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(`${BASE}/index.html?hoy=${DEMO_TODAY}`, { waitUntil: 'domcontentloaded' });
await p.waitForSelector('#splash', { state: 'detached', timeout: 20000 });

// iPhone chrome: safe areas, status bar at 9:41, Dynamic Island and home indicator
const ICONS = `<svg width="19" height="12" viewBox="0 0 19 12"><rect x="0" y="8" width="3.2" height="4" rx=".8"/><rect x="5" y="5.5" width="3.2" height="6.5" rx=".8"/><rect x="10" y="3" width="3.2" height="9" rx=".8"/><rect x="15" y="0" width="3.2" height="12" rx=".8"/></svg>
<svg width="17" height="12" viewBox="0 0 17 12"><path d="M8.5 2.2c2.5 0 4.8 1 6.5 2.6l1.2-1.3C14.2 1.6 11.5.4 8.5.4S2.8 1.6.8 3.5L2 4.8c1.7-1.6 4-2.6 6.5-2.6Zm0 3.6c1.5 0 2.9.6 3.9 1.6l1.3-1.3C12.3 4.8 10.5 4 8.5 4s-3.8.8-5.2 2.1l1.3 1.3c1-1 2.4-1.6 3.9-1.6Zm0 3.6c.6 0 1.2.3 1.6.7L8.5 11.8 6.9 10.1c.4-.4 1-.7 1.6-.7Z"/></svg>
<svg width="28" height="13" viewBox="0 0 28 13"><rect x=".6" y=".6" width="23.8" height="11.8" rx="3.6" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="1.2"/><rect x="2.4" y="2.4" width="20.2" height="8.2" rx="2.2"/><path d="M26 4.4v4.2c.9-.3 1.5-1.2 1.5-2.1s-.6-1.8-1.5-2.1Z" fill-opacity=".45"/></svg>`;
async function chrome() {
  await p.evaluate((icons) => {
    const r = document.documentElement; r.style.setProperty('--safe-t', '59px'); r.style.setProperty('--safe-b', '30px');
    if (document.getElementById('demo-sb')) return;
    const sb = document.createElement('div'); sb.id = 'demo-sb';
    sb.style.cssText = 'position:fixed;left:0;right:0;top:0;height:54px;z-index:99999;pointer-events:none;display:flex;align-items:center;justify-content:space-between;padding:6px 30px 0 52px;font:700 17px/1 Figtree,system-ui,sans-serif;color:#0B1A12;fill:#0B1A12';
    sb.innerHTML = `<span>9:41</span><span style="display:flex;gap:6px;align-items:center">${icons}</span>`;
    const island = document.createElement('div'); island.id = 'demo-island';
    island.style.cssText = 'position:fixed;left:50%;top:11px;width:125px;height:37px;margin-left:-62.5px;border-radius:20px;background:#000;z-index:99999;pointer-events:none';
    const hi = document.createElement('div'); hi.id = 'demo-hi';
    hi.style.cssText = 'position:fixed;left:50%;bottom:8px;width:144px;height:5px;margin-left:-72px;border-radius:3px;background:#0B1A12;z-index:99999;pointer-events:none';
    document.body.append(sb, island, hi);
  }, ICONS);
}
async function calm() { // no floating leaves, toasts, reactions or celebrations in the pictures
  await p.evaluate(async () => {
    const N = await import('/js/ui/nav.js');
    N.endCelebration(); N.nav.toasts.length = 0; N.nav.pop = null; N.emit();
    document.querySelectorAll('.leafchip').forEach((e) => e.remove());
  });
  await p.waitForTimeout(500);
}

const raw = {};
// the welcome as a new person sees it, up to choosing a companion: it jumps into the cart
await p.waitForSelector('.wl-screen', { timeout: 20000 });
await p.evaluate(async () => (await import('/js/core/store.js')).setMeta({ onboarding: { step: 'pick' } }));
await p.reload({ waitUntil: 'domcontentloaded' });
await p.waitForSelector('#splash', { state: 'detached', timeout: 20000 });
await p.waitForSelector('.pk-screen .pk-pet', { timeout: 20000 }); await p.waitForTimeout(1500);
const NAME = { copito: 'Copito', pocholo: 'Pocholo', robin: 'Robin', chapi: 'Chapi', chipas: 'Chipas', pingu: 'Pingu' }[KIND];
await p.locator('.pk-pet', { hasText: NAME }).locator('button.live-mascot').click(); await p.waitForTimeout(900);
await p.locator('.pk-card button.btn').click(); await p.waitForTimeout(2600);
await chrome(); await p.waitForTimeout(300);
raw['02-companero'] = await p.screenshot({ type: 'png' });
// the rest of the welcome (account, glass doors, interview) is answered directly, with the same data it would save
await p.evaluate(async ({ name, kind }) => {
  const St = await import('/js/core/store.js');
  St.setMascot({ kind, repick: false, visible: true });
  St.setProfile({ name, people: 2, cuisines: ['es', 'it', 'mx', 'jp'], stores: ['Mercadona', 'Lidl'] });
  St.setMeta({ onboarded: true, onboarding: { step: 'done', at: Date.now() } });
  sessionStorage.setItem('rinde.entered', '1');
}, { name: DEMO_NAME, kind: KIND });
await p.waitForTimeout(900);

// demo history, this week's menu (Monday already eaten) and the shopping list
await p.evaluate(async ({ tickets, list }) => {
  const P = await import('/js/domain/purchases.js');
  const St = await import('/js/core/store.js');
  const Pl = await import('/js/domain/planner.js');
  const L = await import('/js/domain/list.js');
  const U = await import('/js/core/util.js');
  const A = await import('/js/actions.js');
  for (const t of tickets) {
    P.savePurchase({ store: t.store, date: t.date, time: t.time, channel: 'tienda', source: 'ticket-ocr', payment: 'Tarjeta',
      lines: t.lines.map(([name, qty, unitPrice, discount]) => ({ name, qty, unitPrice, discount: discount || 0 })) });
  }
  const start = U.startOfWeek(U.today());
  Pl.applyPlan(Pl.autoPlan(start, { slots: ['desayuno', 'comida', 'cena'], seed: 24, fromToday: false }));
  const monday = start;
  for (const slot of ['desayuno', 'comida', 'cena']) for (const e of Pl.entries(monday, slot)) A.setMealDone(monday, slot, e, true);
  L.addMenuMissing(Pl.missingFor(U.today(), U.addDays(start, 6)));
  for (const n of list) L.addFree(n);
  // a budget the month is comfortably inside of
  const spent = St.all('purchases').filter((x) => x.month === U.thisMonth()).reduce((s, x) => s + x.total, 0);
  St.setProfile({ budget: Math.ceil(spent / 0.7 / 10) * 10, budgetAt: U.today() });
}, { tickets: DEMO_TICKETS, list: DEMO_LIST });
await p.waitForTimeout(1500);

for (const s of SHOTS) {
  if (s.pick) continue;
  if (s.ticket) {
    await p.evaluate(async () => (await import('/js/ui/nav.js')).go('mes'));
    await p.evaluate(async () => (await import('/js/ui/nav.js')).push('ticket')); await p.waitForTimeout(700);
    await p.getByText('Probar con un ticket de ejemplo').click();
    await p.getByText('Revisa el ticket', { exact: true }).waitFor({ timeout: 180000 });
    await p.waitForTimeout(1200); // the companion's reaction to the reading pops in after 0.7 s: calm() then clears it
  } else {
    await p.evaluate(async ({ tab, sub2 }) => {
      const N = await import('/js/ui/nav.js');
      N.nav.sheets.length = 0;
      if (sub2) N.setSub(tab, sub2);
      N.go(tab); // switching tabs also closes pushed screens
    }, { tab: s.tab, sub2: s.sub2 || null });
    await p.waitForTimeout(900);
    await p.evaluate(() => document.querySelectorAll('.scroll').forEach((el) => { el.scrollTop = 0; }));
  }
  await calm(); await chrome(); await p.waitForTimeout(400);
  raw[s.file] = await p.screenshot({ type: 'png' });
}

// ---------------------------------------------------------------- frames
const font = (f) => `data:font/woff2;base64,${readFileSync(join(FONTS, f)).toString('base64')}`;
const BGS = ['linear-gradient(180deg,#C6EED6 0%,#E4F6EA 58%,#F4FBF6 100%)', 'linear-gradient(180deg,#FFF6B8 0%,#FFFBDF 58%,#FFFDF2 100%)'];
const framer = await ctx.newPage();
let i = 0;
for (const s of SHOTS) {
  const img = `data:image/png;base64,${raw[s.file].toString('base64')}`;
  await framer.setContent(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
    @font-face { font-family: Gabarito; src: url(${font('gabarito.woff2')}) format('woff2'); font-weight: 400 900; }
    @font-face { font-family: Figtree; src: url(${font('figtree.woff2')}) format('woff2'); font-weight: 300 900; }
    html, body { margin: 0; }
    body { width: 440px; height: 956px; overflow: hidden; position: relative; background: ${BGS[i % 2]}; }
    .rama { position: absolute; opacity: .95; }
    .tr { top: -30px; right: -34px; width: 118px; height: 118px; } .bl { bottom: -16px; left: -16px; width: 170px; height: 170px; }
    .copy { position: absolute; top: 56px; left: 50%; width: 330px; margin-left: -165px; text-align: center; color: #13382B; }
    h1 { margin: 0; font: 800 33px/1.06 Gabarito, sans-serif; letter-spacing: -.015em; text-wrap: balance; }
    p { margin: 11px auto 0; max-width: 340px; font: 500 16.5px/1.35 Figtree, sans-serif; color: #2B5A44; text-wrap: balance; }
    .phone { position: absolute; left: 50%; top: 196px; width: 316px; margin-left: -165px; padding: 7px; border-radius: 47px; background: #13382B;
      box-shadow: 0 34px 60px -24px rgba(19,56,43,.55), 0 10px 24px rgba(19,56,43,.16); }
    .phone img { display: block; width: 100%; border-radius: 40px; }
  </style></head><body>
    <div class="rama tr">${ramaSVG('citricos', { mirror: true })}</div>
    <div class="rama bl">${ramaSVG('fresas')}</div>
    <div class="copy"><h1>${s.title}</h1><p>${s.sub}</p></div>
    <div class="phone"><img src="${img}" alt=""></div>
  </body></html>`);
  await framer.evaluate(() => document.fonts.ready);
  await framer.waitForTimeout(150);
  writeFileSync(join(OUT, `${s.file}.jpg`), await framer.screenshot({ type: 'jpeg', quality: 92 }));
  i++;
}
await b.close();
server.close();
if (errors.length) { console.error('Errores en la página:\n' + errors.join('\n')); process.exitCode = 1; }
console.log(`${SHOTS.length} capturas en ${OUT}`);
