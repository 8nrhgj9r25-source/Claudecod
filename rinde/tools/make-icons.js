// Renders icon.svg to the PNG sizes iOS/Android need. Run: node tools/make-icons.js (needs Playwright)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const root = path.join(__dirname, '..');
  const svg = fs.readFileSync(path.join(root, 'icon.svg'), 'utf8');
  const b = await chromium.launch();
  const p = await b.newPage();
  const shot = async (size, file, maskable) => {
    await p.setViewportSize({ width: size, height: size });
    const inner = maskable ? svg.replace(/rx="116"/g, 'rx="0"').replace('<path d="M256 402', '<g transform="translate(256 256) scale(.78) translate(-256 -256)"><path d="M256 402').replace('</svg>', '</g></svg>') : svg;
    await p.setContent(`<html><body style="margin:0;background:transparent">${inner.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await p.screenshot({ path: path.join(root, file), omitBackground: !maskable });
  };
  await shot(192, 'icon-192.png'); await shot(512, 'icon-512.png'); await shot(512, 'icon-maskable-512.png', true); await shot(180, 'apple-touch-icon.png', true);
  await b.close();
})();
