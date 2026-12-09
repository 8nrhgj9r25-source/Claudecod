// Renders the logo (js/mascot/brand.js) to icon.svg and the PNG sizes iOS/Android need.
// Run: node tools/make-icons.mjs (needs Playwright)
import { writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { logoSVG } from '../js/mascot/brand.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

// favicon / in-browser icon: rounded tile
writeFileSync(join(root, 'icon.svg'), logoSVG({ uid: 'ic', rounded: true }) + '\n');
const b = await chromium.launch();
const p = await b.newPage();
const shot = async (size, file, opts) => {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<html><body style="margin:0">${logoSVG({ uid: 'x', size, ...opts })}</body></html>`);
  await p.waitForTimeout(80);
  await p.screenshot({ path: join(root, file) });
};
// full-bleed squares: iOS and Android round the corners themselves
await shot(192, 'icon-192.png', {});
await shot(512, 'icon-512.png', {});
await shot(180, 'apple-touch-icon.png', {});
// maskable: artwork inside the central safe zone
await shot(512, 'icon-maskable-512.png', { scale: 0.8 });
// iPhone app (rinde-app): 1024 px, opaque (the App Store rejects icons with an alpha channel)
const IOS_ICON = '../rinde-app/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png';
if (existsSync(join(root, '../rinde-app/ios'))) await shot(1024, IOS_ICON, {});
await b.close();
console.log('icons written');
