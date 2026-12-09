// Rinde — the brand symbol, built from the companions themselves so the logo and the app share one cast:
// Copito, Chapi and Pingu (the three who welcome you on the first screen) peeking out of a cream pod.
import { mascotSVG, pawColor } from './art.js';

const CREAM = ['#FFFBEF', '#F6E7C8'];
const TRIO = ['copito', 'chapi', 'pingu'];
const peek = (kind, x, y, size, expr, uid) => mascotSVG(kind, {
  expr, uid, still: true, arms: false, feet: false, shadow: false,
  attrs: `x="${x}" y="${y}" width="${size}" height="${size}"`,
});
const shade = (hex, f) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');
// paws resting on the rim of the pod
function paw(kind, x, y, r, id, rot = 0) {
  const c = pawColor(kind);
  return `<g transform="rotate(${rot} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.78}" fill="url(#${id}p-${kind})"/>
    <path d="M${x - r * 0.36} ${y + r * 0.18} v${r * 0.42} M${x + r * 0.36} ${y + r * 0.18} v${r * 0.42}" stroke="${shade(c, 0.78)}" stroke-width="${Math.max(1.4, r * 0.12)}" stroke-linecap="round" opacity=".7"/></g>`;
}
const pawDefs = (id) => TRIO.map((k) => { const c = pawColor(k); return `<radialGradient id="${id}p-${k}" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="${shade(c, 1.12)}"/><stop offset="1" stop-color="${shade(c, 0.9)}"/></radialGradient>`; }).join('');

/** The symbol: the three companions together in a cream pod, on Tea Green.
 *  opts.rounded → rounded-square tile (in-app); default full-bleed square (app icons are masked by the system).
 *  opts.scale → shrink the artwork inside the square (maskable icons keep a safe zone). */
export function logoSVG({ uid = 'lg', rounded = false, scale = 1, bg = true, size } = {}) {
  const id = uid;
  const s = scale, off = (512 - 512 * s) / 2;
  const tile = bg ? `<rect width="512" height="512" ${rounded ? 'rx="116"' : ''} fill="url(#${id}bg)"/>` : '';
  return `<svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" ${size ? `width="${size}" height="${size}"` : ''} role="img" aria-label="Rinde">
  <defs>
    <radialGradient id="${id}bg" cx="32%" cy="22%" r="95%"><stop offset="0" stop-color="#DDF7E8"/><stop offset=".55" stop-color="#C6EED6"/><stop offset="1" stop-color="#B2E4C5"/></radialGradient>
    <linearGradient id="${id}pod" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${CREAM[0]}"/><stop offset="1" stop-color="${CREAM[1]}"/></linearGradient>
    ${pawDefs(id)}
  </defs>
  ${bg && rounded ? `<clipPath id="${id}clip"><rect width="512" height="512" rx="116"/></clipPath>` : ''}
  <g ${bg && rounded ? `clip-path="url(#${id}clip)"` : ''}>${tile}</g>
  <g transform="translate(${off} ${off - 16 * s}) scale(${s})">
    <ellipse cx="258" cy="430" rx="168" ry="18" fill="#2E7A50" opacity=".16"/>
    ${peek('copito', 30, 124, 222, 'joy', id + 'c')}
    ${peek('pingu', 260, 120, 222, 'happy', id + 'p')}
    ${peek('chapi', 145, 112, 222, 'joy', id + 'h')}
    <path d="M76 300 C150 338 362 338 436 300 C432 370 362 424 256 424 C150 424 80 370 76 300Z" fill="url(#${id}pod)"/>
    <path d="M76 300 C150 338 362 338 436 300" fill="none" stroke="#FFFEF8" stroke-width="7" stroke-linecap="round"/>
    <path d="M104 352 C150 392 362 392 408 352" fill="none" stroke="#EAD7B0" stroke-width="5" stroke-linecap="round" opacity=".55"/>
    ${paw('copito', 160, 318, 18, id, -12)}
    ${paw('chapi', 228, 327, 18, id)}${paw('chapi', 286, 327, 18, id)}
    ${paw('pingu', 354, 318, 18, id, 12)}
  </g>
</svg>`;
}
