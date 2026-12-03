// Rinde — brand compositions built from the companions themselves, so the logo, the opening screen and the
// app share one cast: Brote, Monchi and Oli peeking out of a cream pod (logo) or riding a shopping cart (splash).
import { mascotSVG } from './art.js';

const CREAM = ['#FFFBEF', '#F6E7C8'];
const peek = (kind, x, y, size, expr, uid) => mascotSVG(kind, {
  expr, uid, still: true, arms: false, feet: false, shadow: false,
  attrs: `x="${x}" y="${y}" width="${size}" height="${size}"`,
});
// paws resting on a rim
const PAW = { brote: ['#8DD08F', '#5DAF64'], mochi: ['#FFFFFF', '#F1E5D5'], oli: ['#F59A55', '#E07A2E'] };
function paw(kind, x, y, r, id, rot = 0) {
  const [a, b] = PAW[kind];
  return `<g transform="rotate(${rot} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.78}" fill="url(#${id}p-${kind})"/>
    <path d="M${x - r * 0.36} ${y + r * 0.18} v${r * 0.42} M${x + r * 0.36} ${y + r * 0.18} v${r * 0.42}" stroke="${b}" stroke-width="${Math.max(1.4, r * 0.12)}" stroke-linecap="round" opacity=".7"/></g>`;
}
const pawDefs = (id) => Object.entries(PAW).map(([k, [a, b]]) => `<radialGradient id="${id}p-${k}" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('');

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
    ${peek('brote', 34, 122, 222, 'joy', id + 'b')}
    ${peek('oli', 256, 116, 222, 'happy', id + 'o')}
    ${peek('mochi', 145, 128, 222, 'joy', id + 'm')}
    <path d="M76 300 C150 338 362 338 436 300 C432 370 362 424 256 424 C150 424 80 370 76 300Z" fill="url(#${id}pod)"/>
    <path d="M76 300 C150 338 362 338 436 300" fill="none" stroke="#FFFEF8" stroke-width="7" stroke-linecap="round"/>
    <path d="M104 352 C150 392 362 392 408 352" fill="none" stroke="#EAD7B0" stroke-width="5" stroke-linecap="round" opacity=".55"/>
    ${paw('brote', 162, 318, 18, id, -12)}
    ${paw('mochi', 228, 327, 18, id)}${paw('mochi', 286, 327, 18, id)}
    ${paw('oli', 352, 318, 18, id, 12)}
  </g>
</svg>`;
}

/** The opening scene: the three companions riding a shopping cart (heading left), wheels and bodies
 *  carry classes so the splash can animate them. viewBox 0 0 400 320. */
export function cartSVG({ uid = 'ct' } = {}) {
  const id = uid;
  return `<svg viewBox="0 0 400 320" xmlns="http://www.w3.org/2000/svg" class="sp-cart-svg" aria-hidden="true">
  <defs>
    <linearGradient id="${id}body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFCF1"/><stop offset="1" stop-color="#F4E3C1"/></linearGradient>
    <linearGradient id="${id}rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFEF7"/><stop offset="1" stop-color="#F1E2C4"/></linearGradient>
    <radialGradient id="${id}wheel" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#FFFDF4"/><stop offset="1" stop-color="#EAD8B4"/></radialGradient>
    ${pawDefs(id)}
  </defs>
  <ellipse cx="222" cy="306" rx="134" ry="9" fill="#2E7A50" opacity=".18" class="sp-shadow"/>
  <g class="sp-lines" stroke="#FFF9C8" stroke-width="9" stroke-linecap="round"><path d="M354 46 L366 20"/><path d="M372 70 L394 52"/></g>
  <g class="sp-ride">
    <g class="sp-bob sp-b1">${peek('brote', 56, 22, 160, 'joy', id + 'b')}</g>
    <g class="sp-bob sp-b2">${peek('mochi', 142, 20, 160, 'joy', id + 'm')}</g>
    <g class="sp-bob sp-b3">${peek('oli', 224, 18, 160, 'happy', id + 'o')}</g>
    <path d="M98 160 C80 160 70 150 58 128" fill="none" stroke="#EAD8B4" stroke-width="19" stroke-linecap="round"/>
    <path d="M98 157 C82 157 73 148 62 128" fill="none" stroke="url(#${id}rim)" stroke-width="15" stroke-linecap="round"/>
    <path d="M104 160 H344 Q360 160 356 176 L330 262 Q326 276 312 276 H142 Q128 276 124 262 L98 176 Q94 160 104 160Z" fill="url(#${id}body)"/>
    <path d="M128 184 H326 L312 246 Q310 254 302 254 H152 Q144 254 142 246Z" fill="#FFFFFF" opacity=".42"/>
    <rect x="88" y="148" width="280" height="24" rx="12" fill="url(#${id}rim)"/>
    <path d="M100 152 H356" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    ${paw('brote', 128, 150, 13, id, -10)}${paw('brote', 172, 152, 13, id, 6)}
    ${paw('mochi', 214, 152, 13, id)}${paw('mochi', 256, 152, 13, id)}
    ${paw('oli', 300, 151, 13, id, 8)}
  </g>
  <g class="sp-wheel sp-w1" style="transform-origin:160px 286px"><circle cx="160" cy="286" r="22" fill="url(#${id}wheel)"/><circle cx="160" cy="286" r="22" fill="none" stroke="#E2CFA8" stroke-width="2"/><path d="M160 270 V302 M144 286 H176" stroke="#E2CFA8" stroke-width="3" stroke-linecap="round"/><circle cx="160" cy="286" r="6" fill="#E9D7B2"/></g>
  <g class="sp-wheel sp-w2" style="transform-origin:300px 286px"><circle cx="300" cy="286" r="22" fill="url(#${id}wheel)"/><circle cx="300" cy="286" r="22" fill="none" stroke="#E2CFA8" stroke-width="2"/><path d="M300 270 V302 M284 286 H316" stroke="#E2CFA8" stroke-width="3" stroke-linecap="round"/><circle cx="300" cy="286" r="6" fill="#E9D7B2"/></g>
</svg>`;
}
