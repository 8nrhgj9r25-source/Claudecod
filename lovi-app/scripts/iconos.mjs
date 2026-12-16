// Genera los iconos PNG de la app a partir de public/icon.svg (marca propia de lovi).
// Uso: npm run iconos  → public/icon-180.png, icon-192.png, icon-512.png, icon-maskable-512.png
import { readFile } from 'node:fs/promises';
import { launchBrowser } from './e2e-util.mjs';

const svg = await readFile('public/icon.svg', 'utf8');
// Versión a sangre (sin esquinas redondeadas) para iOS y para iconos adaptables de Android.
const bleed = svg.replace('rx="16"', 'rx="0"');
// En los adaptables el contenido debe quedar en el 80 % central: se reduce la marca.
const maskable = bleed.replace(/<path/, '<g transform="translate(6.4 6.4) scale(.8)"><path').replace('</g>\n</svg>', '</g></g>\n</svg>');

const ICONS = [
  ['public/icon-180.png', 180, bleed],
  ['public/icon-192.png', 192, svg],
  ['public/icon-512.png', 512, svg],
  ['public/icon-maskable-512.png', 512, maskable],
];

const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  for (const [out, size, src] of ICONS) {
    await page.setViewportSize({ width: size, height: size });
    const sized = src.replace('<svg ', `<svg width="${size}" height="${size}" `);
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${sized}</body></html>`);
    await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    console.log(`  ${out}`);
  }
} finally {
  await browser.close();
}
