// Rinde — motion helpers for the companions: jumps along a real arc, squash and stretch, little reactions.
// Built on the Web Animations API so position, timing, scale and rotation stay under control and every
// animation can be awaited (sounds are scheduled at the exact moments of take-off and landing).
import { meta } from '../core/store.js';

export const reducedMotion = () => {
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (_) {}
  try { return meta().mascot.animations === false; } catch (_) { return false; }
};
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
/** Resolves when the opening plate (inline in index.html) starts to fade, so a scene never plays hidden behind it */
export function afterSplash() {
  return new Promise((res) => {
    const sp = window.__rindeSplash;
    if (!document.getElementById('splash') || !sp || sp.leaving) return res();
    window.addEventListener('rinde:splash-out', () => res(), { once: true });
    setTimeout(res, 10000);
  });
}

const ease = {
  out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
};

/**
 * Jump an element along a parabola from its current place by (dx, dy) px.
 *  height    — apex above the higher of the two ends (px)
 *  duration  — flight time (ms); anticipation and landing squash are added around it
 *  spin      — degrees of rotation during the flight
 *  scaleTo   — scale at landing (to jump "into" something smaller or farther away)
 *  from      — starting offset {x, y, s} when the element is already displaced
 * Resolves when the element has landed (after the squash).
 */
export function arcJump(el, { dx = 0, dy = 0, height = 80, duration = 620, spin = 0, scaleTo = 1, from = { x: 0, y: 0, s: 1 }, squash = true, fill = 'forwards', onTakeoff, onLand } = {}) {
  if (!el || !el.animate) return Promise.resolve();
  const steps = 28;
  const pre = squash ? 110 : 0, post = squash ? 170 : 0;
  const total = pre + duration + post;
  const kf = [];
  const s0 = from.s || 1;
  const T = (x, y, s, sx = 1, sy = 1, r = 0) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(1)}deg) scale(${(s * sx).toFixed(4)}, ${(s * sy).toFixed(4)})`;
  // anticipation: crouch
  kf.push({ offset: 0, transform: T(from.x, from.y, s0) });
  if (pre) kf.push({ offset: pre / total * 0.7, transform: T(from.x, from.y, s0, 1.12, 0.84) });
  // flight: x linear, y parabola (apex 'height' above the higher end)
  const y0 = from.y, y1 = from.y + dy;
  const apex = Math.min(y0, y1) - height;
  // solve y(k) = a k^2 + b k + c with y(0)=y0, y(1)=y1 and min value apex
  const c = y0;
  // vertex at k* where 2ak* + b = 0 → choose a so that min equals apex
  const A = y0 + y1 - 2 * apex, D = Math.sqrt(Math.max(0, (y0 - apex) * (y1 - apex)));
  const a = A + 2 * D, b = y1 - y0 - a;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const x = from.x + dx * k;
    const y = a * k * k + b * k + c;
    const s = s0 + (scaleTo - s0) * k;
    // stretch on take-off and fall, round at the apex
    const v = Math.abs(2 * a * k + b) / Math.max(1, Math.abs(b));
    const st = squash ? 1 + Math.min(0.14, v * 0.12) : 1;
    kf.push({ offset: (pre + duration * k) / total, transform: T(x, y, s, 1 / Math.sqrt(st), st, spin * ease.inOut(k)) });
  }
  if (post) {
    const x = from.x + dx, y = y1;
    kf.push({ offset: (pre + duration + post * 0.35) / total, transform: T(x, y, scaleTo, 1.16, 0.8, spin) });
    kf.push({ offset: (pre + duration + post * 0.7) / total, transform: T(x, y, scaleTo, 0.96, 1.05, spin) });
  }
  kf.push({ offset: 1, transform: T(from.x + dx, y1, scaleTo, 1, 1, spin) });
  const anim = el.animate(kf, { duration: total, easing: 'linear', fill });
  if (onTakeoff) setTimeout(onTakeoff, pre);
  if (onLand) setTimeout(onLand, pre + duration);
  return anim.finished.then(() => anim).catch(() => anim);
}

/** Small reactions on an element: 'hop' | 'jump' | 'spin' | 'nod' | 'shake' | 'wiggle' | 'pop' | 'flip' | 'squish' */
export function react(el, kind = 'hop', { scale = 1 } = {}) {
  if (!el || !el.animate) return Promise.resolve();
  if (reducedMotion()) return Promise.resolve();
  const S = (v) => `scale(${(v * scale).toFixed(3)})`;
  const K = {
    hop: [[0, 'translateY(0) ' + S(1)], [0.18, 'translateY(0) scale(1.08, .9)'], [0.45, 'translateY(-22px) scale(.95, 1.06)'], [0.75, 'translateY(0) scale(1.08, .92)'], [1, 'translateY(0) ' + S(1)]],
    jump: [[0, 'translateY(0)'], [0.15, 'translateY(0) scale(1.12, .86)'], [0.45, 'translateY(-44px) scale(.94, 1.08) rotate(-4deg)'], [0.62, 'translateY(-38px) rotate(3deg)'], [0.82, 'translateY(0) scale(1.12, .88)'], [1, 'translateY(0)']],
    spin: [[0, 'rotate(0) translateY(0)'], [0.5, 'rotate(180deg) translateY(-26px)'], [1, 'rotate(360deg) translateY(0)']],
    flip: [[0, 'translateY(0) rotate(0)'], [0.2, 'translateY(0) scale(1.1, .88)'], [0.6, 'translateY(-60px) rotate(-200deg)'], [0.9, 'translateY(0) rotate(-360deg) scale(1.1, .9)'], [1, 'translateY(0) rotate(-360deg)']],
    nod: [[0, 'rotate(0)'], [0.25, 'rotate(6deg) translateY(3px)'], [0.5, 'rotate(0)'], [0.75, 'rotate(6deg) translateY(3px)'], [1, 'rotate(0)']],
    shake: [[0, 'translateX(0)'], [0.2, 'translateX(-7px) rotate(-3deg)'], [0.4, 'translateX(6px) rotate(3deg)'], [0.6, 'translateX(-5px) rotate(-2deg)'], [0.8, 'translateX(3px)'], [1, 'translateX(0)']],
    wiggle: [[0, 'rotate(0)'], [0.15, 'rotate(-8deg)'], [0.35, 'rotate(7deg)'], [0.55, 'rotate(-5deg)'], [0.75, 'rotate(3deg)'], [1, 'rotate(0)']],
    pop: [[0, 'scale(.6)'], [0.55, 'scale(1.12)'], [0.8, 'scale(.96)'], [1, 'scale(1)']],
    squish: [[0, 'scale(1, 1)'], [0.3, 'scale(1.18, .8)'], [0.6, 'scale(.92, 1.1)'], [1, 'scale(1, 1)']],
  }[kind] || [];
  const dur = { hop: 520, jump: 760, spin: 700, flip: 900, nod: 620, shake: 480, wiggle: 620, pop: 420, squish: 420 }[kind] || 500;
  const a = el.animate(K.map(([offset, transform]) => ({ offset, transform })), { duration: dur, easing: 'cubic-bezier(.3,.7,.3,1)' });
  return a.finished.catch(() => {});
}

/** Rect of an element relative to a container (px), for computing jumps between two places on screen */
export function relRect(el, box) {
  const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, cx: a.left - b.left + a.width / 2, cy: a.top - b.top + a.height / 2 };
}
export { ease };
