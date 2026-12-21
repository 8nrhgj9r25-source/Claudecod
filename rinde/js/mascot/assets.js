// Rinde — the illustrated (felt) art for the companions and the scenes, made from the generated pictures by
// tools/importar-arte.py. Everything here is optional: each picture has a drawn (SVG) fallback, used when the
// picture is missing or fails to load, when the person turns the illustrations off, or when the companion
// wears an accessory (accessories are drawn for the SVG companions only).
// Sizes: companions 512 px (+ "-s" 256 px), carts 720 px high (+ "-s" 360), scenes 1080 px (+ "-s" 540).
import { meta } from '../core/store.js';

const KINDS = ['copito', 'pocholo', 'robin', 'chapi', 'chipas', 'pingu'];
const BASE = 'img/m/';

// the portrait set each companion uses for its everyday faces. Robin's first portrait comes from an earlier
// session with a different framing; its "sonrisa" set (smile, wink, closed eyes) matches, so it leads.
const FACE = {
  copito: { happy: 'base', calm: 'sonrisa', wink: 'guino', joy: 'ojos-cerrados', blink: 'ojos-cerrados' },
  pocholo: { happy: 'base', calm: 'sonrisa', wink: 'guino', joy: 'ojos-cerrados', blink: 'ojos-cerrados' },
  robin: { happy: 'sonrisa', calm: 'sonrisa', wink: 'guino', joy: 'ojos-cerrados', blink: 'ojos-cerrados' },
  // Chapi has no closed-eyes portrait: no blink, and its joy uses the calm smile instead of an invented face
  chapi: { happy: 'base', calm: 'sonrisa', wink: 'guino', joy: 'sonrisa', blink: null },
  chipas: { happy: 'base', calm: 'sonrisa', wink: 'guino', joy: 'ojos-cerrados', blink: 'ojos-cerrados' },
  pingu: { happy: 'base', calm: 'sonrisa', wink: 'guino', joy: 'ojos-cerrados', blink: 'ojos-cerrados' },
};
// expressions shown with a full-body pose (the same nine poses for all six)
const POSE_OF = {
  celebrate: 'celebrate', cheer: 'celebrate', surprised: 'surprised', think: 'think', curious: 'think',
  proud: 'proud', worried: 'worried', sad: 'worried', sleep: 'sleep', cook: 'cook', love: 'accion-corazon',
};
// the drawn extras that still float over a picture (sparkles, z, ?, hearts); the sweat drop is left out because
// its place depends on the drawn head
export const FX_OVER_ART = ['celebrate', 'cheer', 'sleep', 'think', 'love', 'surprised'];

const failed = new Set();
/** Remember a picture that failed so every companion on screen falls back to the drawing at once */
export const markFailed = (src) => { if (src) failed.add(src.replace(/-s\.webp$/, '.webp')); };
const ok = (src) => !failed.has(src);

/** Illustrations on, unless the person chose the classic drawings */
export const artOn = () => (meta().mascot || {}).art !== 'clasico';

/** The picture for a companion in a mood, or null when the drawing must be used */
const ACTIONS = ['ticket', 'cesta', 'caja', 'hucha', 'corazon', 'campana', 'olla', 'trofeo', 'calendario'];
export function artFor(kind, { expr = 'happy', pose, prop, wear, act } = {}) {
  if (!artOn() || !KINDS.includes(kind) || (wear && wear.length)) return null;
  const f = FACE[kind];
  let name;
  if (act && ACTIONS.includes(act)) name = 'accion-' + act;
  else if (prop === 'cuchara') name = 'cook';
  else if (prop) return null; // coins, stars and shells are drawn props
  else if (pose === 'cheer') name = 'celebrate';
  else if (POSE_OF[expr]) name = POSE_OF[expr];
  else if (pose === 'wave' && (expr === 'happy' || expr === 'joy' || expr === 'wink')) name = 'wave';
  else if (pose === 'think') name = 'think';
  else name = f[expr] || f.happy;
  const src = BASE + kind + '/' + name + '.webp';
  if (!ok(src)) return null;
  const blink = name === f.happy && f.blink ? BASE + kind + '/' + f.blink + '.webp' : null;
  return { src, small: src.replace(/\.webp$/, '-s.webp'), blink, name };
}

/** The companion with its cart: 'carrera' (running, pushing it) or 'saludo' (sitting inside, waving) */
export function cartArt(kind, which = 'saludo') {
  if (!artOn() || !KINDS.includes(kind)) return null;
  const src = BASE + kind + '/carrito-' + which + '.webp';
  return ok(src) ? { src, small: src.replace(/\.webp$/, '-s.webp') } : null;
}

/** Round app-style portrait on its own tile (Ajustes) */
export function iconArt(kind) {
  if (!artOn() || !KINDS.includes(kind)) return null;
  const src = BASE + kind + '/icono.webp';
  return ok(src) ? { src, small: src.replace(/\.webp$/, '-s.webp') } : null;
}

// each companion's home (Su rincón); Pingu's igloo has a night version for dark mode
const HOME = { copito: 'copito-jardin', pocholo: 'pocholo-estanque', robin: 'robin-arbol', chapi: 'chapi-termas', chipas: 'chipas-rio', pingu: 'pingu-iglu-dia' };
const HOME_NIGHT = { pingu: 'pingu-iglu-noche' };
export function homeArt(kind, dark = false) {
  if (!artOn() || !HOME[kind]) return null;
  const name = (dark && HOME_NIGHT[kind]) || HOME[kind];
  const src = 'img/escenas/' + name + '.webp';
  return ok(src) ? { src, small: 'img/escenas/' + name + '-s.webp' } : null;
}

/** The shop seen from inside, looking out to the street: a 9:16 crop for phones and the square original for wider
 *  screens. Box: where the doorway is in each picture (fractions of its width and height): left and right edges of
 *  the opening, its top, the threshold, and the far edge of the road, which the perspective uses as its horizon.
 *  In the phone crop the opening fills the whole width. */
export const SHOP = {
  tall: { src: 'img/escenas/tienda-movil.webp', w: 1080, h: 1920, L: 0, R: 1, T: 470 / 1920, B: 1575 / 1920, hz: 1318 / 1920 },
  square: { src: 'img/escenas/tienda.webp', w: 1440, h: 1440, L: 0.139, R: 0.854, T: 0.247, B: 0.818, hz: 0.69 },
};
export function shopArt(W, H) {
  if (!artOn()) return null;
  const s = W / H < 0.75 ? SHOP.tall : SHOP.square;
  return ok(s.src) ? s : null;
}

/** Felt objects (256 px) for empty states and small illustrations */
export const OBJECTS = ['calendario', 'campana', 'carrito', 'cesta', 'etiqueta', 'hoja', 'hucha', 'lista', 'llama', 'lupa', 'nevera', 'olla', 'regalo', 'temporizador', 'ticket', 'trofeo'];
export const objectArt = (name) => (artOn() && OBJECTS.includes(name) && ok('img/objetos/' + name + '.webp') ? 'img/objetos/' + name + '.webp' : null);

/** Felt branches (480 px high, upright sprigs) for the corners */
export const branchArt = (kind) => (artOn() && ['citricos', 'tomates', 'fresas', 'zanahorias'].includes(kind) && ok('img/ramas/' + kind + '.webp') ? 'img/ramas/' + kind + '.webp' : null);

/** Load a picture, resolving true when it is ready and false on error (remembered) or after `ms` (not remembered) */
export function preload(src, ms = 1500) {
  return new Promise((resolve) => {
    if (!src) return resolve(false);
    const im = new Image();
    let done = false;
    const fin = (v) => { if (done) return; done = true; resolve(v); };
    im.onload = () => fin(true);
    im.onerror = () => { markFailed(src); fin(false); };
    setTimeout(() => fin(false), ms);
    im.decoding = 'async';
    im.src = src;
  });
}
