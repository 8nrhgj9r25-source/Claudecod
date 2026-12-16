// Capturas de la app (modo demo, perfiles ficticios) a 320, 390 y 430 px de ancho.
// Uso: npm run capturas  → docs/capturas/<ancho>/*.jpg
// Solo se captura lovi: nunca fotogramas del vídeo de referencia.
import { mkdir, rm } from 'node:fs/promises';
import { contextOptions, launchBrowser, startDemoServer } from './e2e-util.mjs';

const PORT = Number(process.env.LOVI_E2E_PORT ?? 4175);
const WIDTHS = [
  [320, 640],
  [390, 844],
  [430, 932],
];
const OUT = 'docs/capturas';

const { base, close } = await startDemoServer(PORT, 'dist-capturas');
const browser = await launchBrowser();
await rm(OUT, { recursive: true, force: true });

const settle = (page, ms = 450) => page.waitForTimeout(ms);
async function shot(page, dir, name, fullPage = false) {
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
  await page.screenshot({ path: `${dir}/${name}.jpg`, type: 'jpeg', quality: 80, fullPage });
  console.log(`  ${dir}/${name}.jpg`);
}

async function captureWidth(w, h) {
  const ctx = await browser.newContext({ ...contextOptions(w, h), isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  try {
    await captureIn(ctx, w);
  } catch (e) {
    // Deja constancia de cómo estaba cada página al fallar (test-results está fuera del repositorio).
    await mkdir('test-results', { recursive: true });
    for (const [i, p] of ctx.pages().entries()) await p.screenshot({ path: `test-results/capturas-${w}-fallo-${i}.png` }).catch(() => {});
    throw e;
  } finally {
    await ctx.close();
  }
}

async function captureIn(ctx, w) {
  const dir = `${OUT}/${w}`;
  await mkdir(dir, { recursive: true });
  const leo = await ctx.newPage();
  const mar = await ctx.newPage();

  // Partimos de la pareja ficticia recién creada.
  await mar.goto(base + '/bienvenida');
  await mar.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await mar.goto(base + '/bienvenida');
  await shot(mar, dir, '01-bienvenida');

  // Leo comparte cómo está (para que Hoy muestre el estado de la pareja). Su pestaña se trae al
  // frente: Chromium frena las pestañas ocultas y cada clic tardaría segundos.
  await leo.bringToFront();
  await leo.goto(base + '/bienvenida');
  await leo.getByRole('button', { name: /Entrar como Leo/ }).click();
  await leo.waitForURL('**/hoy');
  await leo.getByRole('radio', { name: /^muy lovi/ }).click();
  await leo.getByRole('button', { name: 'Un rato contigo' }).click();
  await leo.getByRole('button', { name: 'Compartir', exact: true }).click();
  await leo.getByText('Compartido a las').first().waitFor();

  await mar.bringToFront();
  await mar.getByRole('button', { name: /Entrar como Mar/ }).click();
  await mar.waitForURL('**/hoy');
  await mar.getByText('Leo se siente muy lovi').first().waitFor();
  await shot(mar, dir, '03-hoy');
  if (w === 390) {
    // En la captura de página completa la barra fija saldría a media altura: se oculta solo aquí.
    // También se congela el ajuste de los carruseles, que el navegador recoloca al redimensionar.
    const hide = await mar.addStyleTag({
      content: '.navbar{display:none!important}.carousel,.notes-stack,.cat-carousel{scroll-snap-type:none!important}',
    });
    await shot(mar, dir, '03-hoy-completa', true);
    await hide.evaluate((el) => el.remove());
  }

  await mar.getByRole('button', { name: 'Estoy de enfado' }).click();
  await mar.getByRole('radio', { name: 'Quiero hablar' }).click();
  await shot(mar, dir, '04-enfado');
  await mar.getByRole('button', { name: 'Cancelar', exact: true }).last().click();

  await mar.goto(base + '/jugar');
  await mar.getByText('Preguntas y juegos').first().waitFor();
  await shot(mar, dir, '05-jugar');

  await mar.goto(base + '/momentos');
  await mar.getByText('Vuestro diario está vacío').waitFor();
  await shot(mar, dir, '06-diario-vacio');
  await mar.getByRole('button', { name: 'Añadir recuerdo o día especial' }).click();
  await mar.getByText('Día especial').first().waitFor();
  await shot(mar, dir, '07-hoja-crear');

  await mar.goto(base + '/momentos/historial');
  await mar.getByText('Leo').first().waitFor();
  await shot(mar, dir, '08-historial');

  await mar.goto(base + '/notas/nueva');
  await mar.getByRole('textbox', { name: 'Texto de la nota' }).click();
  await mar.getByRole('button', { name: 'Título' }).click();
  await mar.keyboard.type('Plan del sábado');
  await mar.keyboard.press('Enter');
  await mar.getByRole('button', { name: 'Lista con viñetas' }).click();
  await mar.keyboard.type('Desayuno sin prisa');
  await mar.keyboard.press('Enter');
  await mar.getByRole('button', { name: 'Negrita' }).click();
  await mar.keyboard.type('Paseo por el parque');
  await shot(mar, dir, '09-nota');
  await mar.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('lovi-draft:')).forEach((k) => localStorage.removeItem(k)));

  await mar.goto(base + '/jugar/formato/dibujo');
  await mar.locator('.prompt-row').first().click();
  await mar.waitForURL(/\/actividad\//);
  const tips = mar.getByRole('button', { name: 'Entendido' });
  const tipsShown = await tips.waitFor({ timeout: 4000 }).then(
    () => true,
    () => false,
  );
  if (tipsShown) {
    await shot(mar, dir, '10-consejo');
    await tips.click();
    await tips.waitFor({ state: 'detached' });
  }
  const b = await mar.locator('canvas').boundingBox();
  const stroke = async (pts) => {
    await mar.mouse.move(b.x + pts[0][0] * b.width, b.y + pts[0][1] * b.height);
    await mar.mouse.down();
    for (const [x, y] of pts.slice(1)) await mar.mouse.move(b.x + x * b.width, b.y + y * b.height, { steps: 4 });
    await mar.mouse.up();
  };
  await mar.getByRole('radio', { name: 'Azul' }).click().catch(() => {});
  await stroke([[0.18, 0.7], [0.3, 0.55], [0.45, 0.62], [0.6, 0.5], [0.8, 0.58]]);
  await mar.getByRole('radio', { name: 'Rojo' }).click().catch(() => {});
  await stroke([[0.42, 0.3], [0.36, 0.22], [0.42, 0.18], [0.5, 0.26], [0.58, 0.18], [0.64, 0.22], [0.58, 0.3], [0.5, 0.38], [0.42, 0.3]]);
  await shot(mar, dir, '11-lienzo');

  await mar.goto(base + '/avisos');
  await mar.getByRole('heading', { name: 'Avisos', level: 1 }).waitFor();
  await shot(mar, dir, '12-avisos');
  await mar.goto(base + '/perfil');
  await mar.getByRole('heading', { name: 'Perfil', level: 1 }).waitFor();
  await shot(mar, dir, '13-perfil');

  // Invitación: cuenta ficticia nueva que crea su espacio.
  const ana = await ctx.newPage();
  await ana.bringToFront();
  await ana.goto(base + '/bienvenida');
  await ana.getByRole('link', { name: '¡Empecemos!' }).click();
  await ana.getByLabel('Correo electrónico').fill(`ana${w}@demo.lovi`);
  await ana.getByRole('button', { name: 'Entrar', exact: true }).click();
  await ana.getByRole('textbox', { name: 'Tu nombre' }).fill('Ana');
  await ana.getByRole('button', { name: 'Continuar' }).click();
  await ana.getByRole('button', { name: 'Continuar' }).click();
  await ana.getByRole('button', { name: /Crear nuestro espacio/ }).click();
  await ana.getByRole('button', { name: 'Crear invitación' }).click();
  await ana.locator('.big-code').waitFor();
  await shot(ana, dir, '02-invitacion');
}

// Un fallo puntual (una animación que no se asienta a tiempo) repite ese ancho una vez desde cero.
try {
  for (const [w, h] of WIDTHS) {
    for (let attempt = 1; ; attempt++) {
      try {
        await captureWidth(w, h);
        break;
      } catch (e) {
        if (attempt >= 2) throw e;
        console.warn(`  Repito ${w}px tras un fallo: ${String(e?.message ?? e).split('\n')[0]}`);
      }
    }
  }
} finally {
  await browser.close();
  await close();
}
console.log('\nCapturas listas en docs/capturas\n');
