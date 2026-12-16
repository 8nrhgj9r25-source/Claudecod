// Historias de dos personas de principio a fin, con dos pestañas como dos móviles (modo demo).
// Uso: npm run e2e   (necesita Edge o Chrome instalado; ver README)
import { mkdir } from 'node:fs/promises';
import { contextOptions, launchBrowser, LEO, MAR, startDemoServer } from './e2e-util.mjs';

const PORT = Number(process.env.LOVI_E2E_PORT ?? 4174);
const T = 10_000;
const results = [];
let pages = {};

const { base, close } = await startDemoServer(PORT);
const browser = await launchBrowser();
const ctx = await browser.newContext({ ...contextOptions(), reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });

// Cada «móvil» se trae al frente antes de tocarlo o comprobarlo: Chromium frena las pestañas en
// segundo plano (temporizadores y fotogramas), cosa que no pasa con dos móviles reales.
const go = async (page, path) => {
  await page.bringToFront();
  await page.goto(base + path);
};
const see = async (page, text, timeout = T) => {
  await page.bringToFront();
  await page.getByText(text).first().waitFor({ state: 'visible', timeout });
};
const absent = async (page, text, timeout = T) => {
  await page.bringToFront();
  await page.getByText(text).first().waitFor({ state: 'detached', timeout });
};
async function never(page, text, ms = 1500) {
  await page.bringToFront();
  await page.waitForTimeout(ms);
  if (await page.getByText(text).count()) throw new Error(`No debería verse «${text}»`);
}
async function dismissTips(page) {
  const b = page.getByRole('button', { name: 'Entendido' });
  try {
    await b.waitFor({ timeout: 2500 });
    await b.click();
  } catch {
    /* ya visto */
  }
}
const db = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('lovi-demo-v1')));

async function step(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - t0 });
    console.log(`  ✓ ${name} (${Date.now() - t0} ms)`);
  } catch (e) {
    results.push({ name, ok: false, error: e.message });
    console.log(`  ✗ ${name}\n      ${String(e.message).split('\n')[0]}`);
    await mkdir('test-results', { recursive: true });
    for (const [who, p] of Object.entries(pages)) await p.screenshot({ path: `test-results/${results.length}-${who}.png` }).catch(() => {});
  }
}

async function signUp(page, email, name) {
  await go(page, '/bienvenida');
  await page.getByRole('link', { name: '¡Empecemos!' }).click();
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL('**/alta/nombre');
  await page.getByRole('textbox', { name: 'Tu nombre' }).fill(name);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.waitForURL('**/alta/avatar');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.waitForURL(/\/alta\/(espacio|unirme)/);
}

console.log(`\nlovi · pruebas de dos personas en ${base}\n`);
const mar = await ctx.newPage();
const leo = await ctx.newPage();
pages = { mar, leo };
const errors = [];
for (const [who, p] of Object.entries(pages)) p.on('pageerror', (e) => errors.push(`${who}: ${e.message}`));

await step('Mar y Leo entran cada uno en su «móvil»', async () => {
  await go(mar, '/bienvenida');
  await mar.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await go(mar, '/bienvenida');
  await mar.getByRole('button', { name: /Entrar como Mar/ }).click();
  await mar.waitForURL('**/hoy');
  await go(leo, '/bienvenida');
  await leo.getByRole('button', { name: /Entrar como Leo/ }).click();
  await leo.waitForURL('**/hoy');
  await see(leo, 'Mar aún no ha compartido cómo se siente hoy');
  await see(leo, 'Estoy de enfado');
});

await step('Elegir una cara no publica nada hasta «Compartir»', async () => {
  const since = new Date().toISOString();
  await mar.bringToFront();
  await mar.getByRole('radio', { name: /^poco lovi/ }).click();
  await mar.getByRole('button', { name: 'Que me escuches' }).click();
  await never(leo, 'Mar se siente');
  await see(leo, 'Mar aún no ha compartido cómo se siente hoy');
  const pub = (await db(leo)).moods.filter((m) => m.authorId === MAR && m.createdAt >= since);
  if (pub.length) throw new Error('Se ha publicado un estado sin confirmar');
  await mar.bringToFront();
  await mar.getByRole('button', { name: 'Compartir', exact: true }).click();
  await see(mar, 'Compartido a las');
  await see(leo, 'Mar se siente poco lovi');
  await see(leo, 'Le vendría bien que le escuches');
});

await step('«Cancelar» tampoco publica', async () => {
  await leo.bringToFront();
  await leo.getByRole('radio', { name: /^lovi:/ }).click();
  await leo.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await never(mar, 'Leo se siente');
  const pub = (await db(mar)).moods.filter((m) => m.authorId === LEO && m.createdAt.slice(0, 10) === new Date().toISOString().slice(0, 10));
  if (pub.length) throw new Error('Cancelar ha publicado un estado');
});

await step('Gesto «Te escucho»: llega a Mar y solo se envía una vez', async () => {
  await leo.bringToFront();
  await leo.getByRole('button', { name: 'Te escucho' }).click();
  await see(leo, 'Le has dicho «Te escucho»');
  await see(mar, 'Leo te escucha');
  if (await leo.getByRole('button', { name: 'Te escucho' }).count()) throw new Error('El botón sigue disponible');
});

await step('Alerta de enfado: aviso, «Te he leído ❤️» y solo Mar la cierra', async () => {
  await mar.bringToFront();
  await mar.getByRole('button', { name: 'Estoy de enfado' }).click();
  await mar.getByRole('radio', { name: 'Necesito un rato' }).click();
  await mar.getByRole('button', { name: 'Avisar a mi pareja' }).click();
  await see(leo, 'Mar está de enfado y necesita un rato');
  await go(leo, '/avisos');
  await see(leo, 'Mar está de enfado y necesita un rato');
  if (await leo.getByRole('button', { name: 'Ya se me pasó' }).count()) throw new Error('Leo no debería poder cerrarla');
  await leo.getByRole('button', { name: 'Te he leído ❤️' }).first().click();
  await see(leo, 'Leído');
  await see(mar, 'Leo te ha leído');
  await mar.getByRole('button', { name: 'Ya se me pasó' }).click();
  await go(leo, '/hoy');
  await absent(leo, 'Mar está de enfado');
});

let activityUrl = '';
await step('Pregunta: la respuesta de Mar no se ve hasta que Leo responde', async () => {
  await go(mar, '/jugar/formato/quien');
  await mar.locator('.prompt-row').first().click();
  await mar.waitForURL(/\/actividad\//);
  activityUrl = new URL(mar.url()).pathname;
  await dismissTips(mar);
  await mar.getByRole('radio', { name: 'Yo' }).click();
  await mar.getByRole('button', { name: 'Enviar', exact: true }).click();
  await see(mar, 'Esperando a Leo');
  await go(leo, activityUrl);
  await dismissTips(leo);
  await see(leo, 'Mar ya ha respondido');
  if (await leo.locator('.answer').count()) throw new Error('Leo ve una respuesta antes de responder');
  await leo.getByRole('radio', { name: 'Mar' }).click();
  await leo.getByRole('button', { name: 'Enviar', exact: true }).click();
  await see(leo, '¡Coincidís!');
  await see(mar, '¡Coincidís!');
});

await step('Dibujo: confirma antes de salir y se envía', async () => {
  await go(mar, '/jugar/formato/dibujo');
  await mar.locator('.prompt-row').first().click();
  await mar.waitForURL(/\/actividad\//);
  const canvas = mar.locator('canvas');
  await canvas.waitFor();
  const b = await canvas.boundingBox();
  const y0 = await mar.evaluate(() => window.scrollY);
  await mar.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.25);
  await mar.mouse.down();
  for (let i = 1; i <= 12; i++) await mar.mouse.move(b.x + b.width * (0.2 + i * 0.05), b.y + b.height * (0.25 + i * 0.04));
  await mar.mouse.up();
  if ((await mar.evaluate(() => window.scrollY)) !== y0) throw new Error('La página se ha desplazado al dibujar');
  await mar.getByRole('button', { name: 'Volver' }).click();
  await see(mar, '¿Salir sin enviar el dibujo?');
  await mar.getByRole('button', { name: 'Seguir dibujando' }).click();
  await mar.getByRole('button', { name: 'Enviar dibujo' }).click();
  await see(mar, 'Tu respuesta está guardada');
});

await step('Nota con formato: Leo la lee pero no puede editarla', async () => {
  await go(mar, '/notas/nueva');
  const box = mar.getByRole('textbox', { name: 'Texto de la nota' });
  await box.click();
  await mar.getByRole('button', { name: 'Negrita' }).click();
  await mar.keyboard.type('Te espero con chocolate caliente');
  await mar.getByRole('button', { name: 'Guardar' }).click();
  await mar.waitForURL((u) => !u.pathname.startsWith('/notas'));
  const note = (await db(mar)).notes.find((n) => n.authorId === MAR && JSON.stringify(n.doc).includes('chocolate'));
  if (!note?.doc[0]?.c?.[0]?.b) throw new Error('La negrita no se ha guardado');
  await go(leo, '/hoy');
  await leo.getByText('Te espero con chocolate caliente').first().click();
  await see(leo, 'Solo quien la escribió puede editarla');
});

let memoryUrl = '';
await step('Recuerdo con lugar elegido a mano: aparece a Leo y en el mapa', async () => {
  await go(mar, '/momentos');
  await mar.getByRole('button', { name: 'Añadir recuerdo o día especial' }).click();
  await mar.getByRole('button', { name: /^Recuerdo/ }).click();
  await mar.waitForURL(/tipo=recuerdo/);
  await mar.getByLabel('Título').fill('Paseo junto al río');
  await mar.getByLabel('Buscar ciudad').fill('Sevilla');
  await mar.getByRole('option', { name: /Sevilla/ }).first().click();
  await mar.getByRole('button', { name: 'Guardar', exact: true }).click();
  await mar.waitForURL(/\/momentos\/recuerdo\/[0-9a-f-]{36}$/);
  memoryUrl = new URL(mar.url()).pathname;
  await go(leo, '/momentos');
  await see(leo, 'Paseo junto al río');
  await go(leo, '/momentos/mapa');
  await see(leo, 'país visitado');
});

const setOffline = (page, v) =>
  page.evaluate((off) => {
    if (off) sessionStorage.setItem('lovi-demo-offline', '1');
    else sessionStorage.removeItem('lovi-demo-offline');
    window.dispatchEvent(new Event('lovi-demo-offline'));
  }, v);

await step('Sin conexión: el estado se queda y «Reintentar» lo envía', async () => {
  await go(mar, '/hoy');
  await see(mar, 'Compartiste «poco lovi»');
  try {
    await setOffline(mar, true);
    await mar.getByRole('radio', { name: /^lovisimo/ }).click();
    await mar.getByRole('button', { name: 'Compartir', exact: true }).click();
    await see(mar, 'No se ha podido enviar. Tu estado sigue aquí.');
  } finally {
    await setOffline(mar, false);
  }
  await mar.getByRole('button', { name: /Reintentar/ }).click();
  await see(mar, 'Compartido a las');
  await go(leo, '/hoy');
  await see(leo, 'Mar se siente lovisimo');
});

await step('Al volver la conexión, la app se recupera sola', async () => {
  await setOffline(mar, true);
  await go(mar, '/hoy');
  await see(mar, 'No podemos abrir lovi ahora');
  await setOffline(mar, false);
  await see(mar, '¿Cuánto cariño sientes ahora mismo?');
});

await step('Invitación: código para Bea; el enlace ya usado no sirve a una tercera persona', async () => {
  const ana = await ctx.newPage();
  const bea = await ctx.newPage();
  const carla = await ctx.newPage();
  pages = { ...pages, ana, bea, carla };
  await signUp(ana, 'ana@demo.lovi', 'Ana');
  await ana.getByRole('button', { name: /Crear nuestro espacio/ }).click();
  await ana.getByRole('button', { name: 'Crear invitación' }).click();
  const code = (await ana.locator('.big-code').getAttribute('aria-label')).replace(/\D/g, '');
  await ana.getByRole('button', { name: /Copiar enlace/ }).click();
  const link = await ana.evaluate(() => navigator.clipboard.readText());
  if (code.length !== 8 || !/\/unirme#t=[A-Za-z0-9_-]{32}$/.test(link)) throw new Error('Invitación sin código o enlace válidos');

  await signUp(bea, 'bea@demo.lovi', 'Bea');
  await bea.getByRole('button', { name: /Unirme a mi pareja/ }).click();
  await bea.locator('#join-code').fill(code);
  await bea.getByRole('button', { name: /Comprobar/ }).click();
  await see(bea, 'Ana te invita a su espacio');
  await bea.getByRole('button', { name: 'Unirme a Ana' }).click();
  await bea.waitForURL('**/alta/temas');
  await see(ana, '¡Pareja conectada!');

  await signUp(carla, 'carla@demo.lovi', 'Carla');
  await carla.goto(link);
  await carla.waitForURL('**/alta/nombre');
  if (carla.url().includes('#t=')) throw new Error('El token sigue en la barra de direcciones');
  await carla.getByRole('button', { name: 'Continuar' }).click();
  await carla.getByRole('button', { name: 'Continuar' }).click();
  await carla.waitForURL('**/alta/unirme');
  await see(carla, 'Esta invitación ya se ha usado.');
  await carla.locator('#join-code').fill(code);
  await carla.getByRole('button', { name: /Comprobar/ }).click();
  await see(carla, 'El código no es válido o ha caducado');
});

await step('Desvincular: Leo deja de ver lo de Mar y empieza un espacio vacío', async () => {
  await go(mar, '/perfil');
  await mar.getByRole('button', { name: /Desvincular/ }).first().click();
  await mar.getByRole('alertdialog').getByRole('button', { name: 'Desvincular' }).click();
  await see(mar, 'Invitar a mi pareja');
  await go(leo, '/hoy');
  await see(leo, 'Invitar a mi pareja');
  await never(leo, 'Te espero con chocolate caliente', 500);
  await go(leo, memoryUrl);
  await never(leo, 'Paseo junto al río', 1500);
  await go(leo, activityUrl);
  await never(leo, '¡Coincidís!', 1000);
});

if (errors.length) results.push({ name: 'Sin errores de JavaScript en las páginas', ok: false, error: errors.join(' | ') });
else results.push({ name: 'Sin errores de JavaScript en las páginas', ok: true });

await browser.close();
await close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} de ${results.length} pasos correctos${failed.length ? ` · fallan: ${failed.map((f) => f.name).join('; ')}` : ''}\n`);
process.exit(failed.length ? 1 : 0);
