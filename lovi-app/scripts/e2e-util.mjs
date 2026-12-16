// Utilidades compartidas por las pruebas de extremo a extremo y las capturas.
// Compilan la app en modo demo (sin credenciales ni red) y la sirven en local.
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';

export const MAR = '6f1a3c0e-8a52-4c4e-9a43-2d1f0b7c9e11';
export const LEO = '0b7e9d24-3c6f-4a8e-b1d2-5e9f7a6c4d22';

/** Compila en modo demo en una carpeta aparte y la sirve en 127.0.0.1. */
export async function startDemoServer(port, outDir = 'dist-e2e') {
  const base = `http://127.0.0.1:${port}`;
  // Las variables del proceso tienen prioridad sobre .env: la demo nunca toca Supabase.
  process.env.VITE_LOVI_MODE = 'demo';
  process.env.VITE_SITE_URL = base;
  await build({ logLevel: 'warn', build: { outDir, emptyOutDir: true } });
  const server = await preview({ logLevel: 'warn', build: { outDir }, preview: { port, strictPort: true, host: '127.0.0.1', open: false } });
  return { base, close: () => server.close() };
}

/** Edge o Chrome instalados en el equipo (o la ruta de LOVI_E2E_BROWSER). */
export async function launchBrowser() {
  const want = process.env.LOVI_E2E_BROWSER;
  if (want && /[\\/]/.test(want)) return chromium.launch({ executablePath: want });
  let last;
  for (const channel of want ? [want] : ['msedge', 'chrome', 'chromium']) {
    try {
      return await chromium.launch({ channel });
    } catch (e) {
      last = e;
    }
  }
  throw new Error(`No encuentro Edge ni Chrome. Indica la ruta del navegador en LOVI_E2E_BROWSER.\n${last?.message ?? ''}`);
}

export const contextOptions = (width = 390, height = 844) => ({
  viewport: { width, height },
  deviceScaleFactor: 2,
  locale: 'es-ES',
  timezoneId: 'Europe/Madrid',
  colorScheme: 'light',
});
