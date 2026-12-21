// Rinde — the glass doors.
//  smash (once, in the welcome): the chosen companion runs toward us pushing its cart, hits the glass doors of
//         the shop — crack — backs off, tries again — crack — and on the third run the glass bursts into
//         pieces that fly at the camera while the companion rolls through and on to the next screen.
//  enter (every new session, ~3 s): the automatic doors slide open, the companion rolls in and says hello.
// Seen from inside the shop, so the front-facing companions run *toward* the camera. Everything is drawn
// live (SVG + canvas) and timed in one loop, so movement, cracks, shards and sounds stay in sync.
// With reduced motion: a still picture of the companion at the open doors and a greeting, then a fade.
// Felt version: the shop picture (inside looking out to the street) gives the doorway and the horizon, and the
// companion sits in its felt cart. Both pictures are loaded before the scene starts; if either is missing or slow
// the drawn shop and cart are used instead, so the timing never changes.
import { html, useState, useEffect, useRef } from '../h.js';
import { Mascot } from '../kit.js';
import { reducedMotion, afterSplash } from '../motion.js';
import { play } from '../../core/sound.js';
import { cartBack, cartFront } from '../../mascot/cart.js';
import { pawColor, extrasSVG } from '../../mascot/art.js';
import { shopArt, cartArt, preload } from '../../mascot/assets.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeIn = (k) => k * k;
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
let rnd = Math.random;
function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** The shop geometry for a W × H screen; with `shop` (a picture and where its doorway is), the doorway, threshold
 *  and horizon come from the picture as it covers the screen */
function geometry(W, H, shop) {
  const g = { W, H, L: W * 0.08, R: W * 0.92, T: H * 0.17, B: H * 0.82, hz: H * 0.53 };
  if (shop) {
    const k = Math.max(W / shop.w, H / shop.h), iw = shop.w * k, ih = shop.h * k, ox = (W - iw) / 2, oy = (H - ih) / 2;
    Object.assign(g, { L: Math.max(0, ox + shop.L * iw), R: Math.min(W, ox + shop.R * iw), T: oy + shop.T * ih, B: oy + shop.B * ih, hz: oy + shop.hz * ih });
    g.img = { src: shop.src, x: ox, y: oy, w: iw, h: ih };
  }
  g.mid = (g.L + g.R) / 2;
  g.cartW = Math.min(W * 0.62, H * 0.36);
  g.P = { x: g.mid + W * 0.01, y: g.B - g.cartW * 0.42 };
  return g;
}
// perspective: the bottom of the runner sits on the floor line for its depth (scale)
const footY = (g, s) => g.hz + (g.B - g.hz) * s;

// ------------------------------------------------------------------ cracks and shards
function crackSet(g, level) {
  const r = seeded(level * 97 + 13);
  const rays = level === 1 ? 7 : 12;
  const reach = level === 1 ? g.W * 0.26 : g.W * 0.75;
  const paths = [];
  const angles = [];
  for (let i = 0; i < rays; i++) angles.push((i / rays) * Math.PI * 2 + r() * 0.4);
  for (const a of angles) {
    let x = g.P.x, y = g.P.y, d = 0, ang = a;
    let dpath = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const len = reach * (0.55 + r() * 0.45);
    while (d < len) { const st = 10 + r() * 22; ang += (r() - 0.5) * 0.5; x += Math.cos(ang) * st; y += Math.sin(ang) * st; d += st; dpath += `L${x.toFixed(1)} ${y.toFixed(1)}`; }
    paths.push(dpath);
  }
  const rings = level === 1 ? [g.W * 0.05] : [g.W * 0.05, g.W * 0.13, g.W * 0.24];
  for (const rad of rings) {
    let dpath = '';
    angles.forEach((a, i) => { const rr = rad * (0.85 + r() * 0.3); const x = g.P.x + Math.cos(a) * rr, y = g.P.y + Math.sin(a) * rr; dpath += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; });
    paths.push(dpath + 'Z');
  }
  return paths;
}
function clipPoly(poly, x0, y0, x1, y1) {
  const edges = [[(p) => p[0] >= x0, (a, b) => { const t = (x0 - a[0]) / (b[0] - a[0]); return [x0, a[1] + t * (b[1] - a[1])]; }],
    [(p) => p[0] <= x1, (a, b) => { const t = (x1 - a[0]) / (b[0] - a[0]); return [x1, a[1] + t * (b[1] - a[1])]; }],
    [(p) => p[1] >= y0, (a, b) => { const t = (y0 - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), y0]; }],
    [(p) => p[1] <= y1, (a, b) => { const t = (y1 - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), y1]; }]];
  let out = poly;
  for (const [inside, cut] of edges) {
    const inp = out; out = [];
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i], b = inp[(i + 1) % inp.length];
      if (inside(b)) { if (!inside(a)) out.push(cut(a, b)); out.push(b); } else if (inside(a)) out.push(cut(a, b));
    }
    if (!out.length) return [];
  }
  return out;
}
function makeShards(g) {
  const r = seeded(7);
  const n = 13, rings = [0, g.W * 0.045, g.W * 0.11, g.W * 0.2, g.W * 0.34, g.W * 0.55, g.W * 1.4];
  const ang = []; for (let i = 0; i < n; i++) ang.push((i / n) * Math.PI * 2 + r() * 0.35);
  const pt = (a, rad) => [g.P.x + Math.cos(a) * rad, g.P.y + Math.sin(a) * rad];
  const out = [];
  for (let i = 0; i < n; i++) {
    const a0 = ang[i], a1 = ang[(i + 1) % n] + (i === n - 1 ? Math.PI * 2 : 0);
    for (let j = 0; j < rings.length - 1; j++) {
      const j0 = rings[j] * (j ? 0.9 + r() * 0.2 : 1), j1 = rings[j + 1] * (0.9 + r() * 0.2);
      const poly = j === 0 ? [pt(a0, 0), pt(a0, j1), pt(a1, j1)] : [pt(a0, j0), pt(a0, j1), pt((a0 + a1) / 2, j1 * (0.95 + r() * 0.1)), pt(a1, j1), pt(a1, j0)];
      for (const [x0, x1] of [[g.L, g.mid - 3], [g.mid + 3, g.R]]) {
        const c = clipPoly(poly, x0, g.T, x1, g.B);
        if (c.length < 3) continue;
        const cx = c.reduce((s, p) => s + p[0], 0) / c.length, cy = c.reduce((s, p) => s + p[1], 0) / c.length;
        const dx = cx - g.P.x, dy = cy - g.P.y, dist = Math.hypot(dx, dy) || 1;
        const sp = (380 + r() * 520) * (1.25 - Math.min(1, dist / g.W));
        out.push({ pts: c.map(([x, y]) => [x - cx, y - cy]), cx, cy, vx: (dx / dist) * sp, vy: (dy / dist) * sp - 160 * r(), z: 0.9 + r() * 2.6, rot: (r() - 0.5) * 9, flip: 2 + r() * 8, delay: (dist / g.W) * 0.12 });
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ static pictures (outside, glass, shop)
function outsideSVG(g) {
  const { W, H, hz } = g;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs><linearGradient id="gdsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE8D2"/><stop offset=".75" stop-color="#F3FBEA"/></linearGradient>
    <linearGradient id="gdgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9DDB9"/><stop offset="1" stop-color="#7CC799"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#gdsky)"/>
    <circle cx="${W * 0.74}" cy="${hz - H * 0.18}" r="${W * 0.07}" fill="#FFE27A"/><circle cx="${W * 0.74}" cy="${hz - H * 0.18}" r="${W * 0.11}" fill="#FFF9C8" opacity=".5"/>
    <g fill="#fff" opacity=".85"><rect x="${W * 0.18}" y="${hz - H * 0.24}" width="${W * 0.18}" height="${H * 0.022}" rx="${H * 0.011}"/><rect x="${W * 0.22}" y="${hz - H * 0.255}" width="${W * 0.08}" height="${H * 0.03}" rx="${H * 0.015}"/></g>
    <rect y="${hz}" width="${W}" height="${H - hz}" fill="url(#gdgr)"/>
    <g fill="#5FB06B">${[0.04, 0.17, 0.31, 0.62, 0.78, 0.93].map((x, i) => `<ellipse cx="${W * x}" cy="${hz + 2}" rx="${W * (0.08 + (i % 2) * 0.03)}" ry="${H * (0.03 + (i % 3) * 0.008)}"/>`).join('')}</g>
    <path d="M${W * 0.47} ${hz}L${W * 0.53} ${hz}L${W * 0.95} ${H}L${W * 0.05} ${H}Z" fill="#F4EBD6"/>
    <path d="M${W * 0.5} ${hz + 6}L${W * 0.5} ${H}" stroke="#E8DCC0" stroke-width="${W * 0.012}" stroke-dasharray="${H * 0.03} ${H * 0.03}"/>
  </svg>`;
}
function glassSVG(g) {
  const { L, R, T, B, mid } = g, w = mid - L;
  const panel = (x, side) => `<g class="gd-panel gd-${side}">
    <rect x="${x}" y="${T}" width="${w}" height="${B - T}" fill="#D7EEF8" opacity=".34"/>
    <path d="M${x + w * 0.12} ${B}L${x + w * 0.62} ${T}L${x + w * 0.74} ${T}L${x + w * 0.24} ${B}Z" fill="#fff" opacity=".28"/>
    <path d="M${x + w * 0.34} ${B}L${x + w * 0.84} ${T}L${x + w * 0.88} ${T}L${x + w * 0.38} ${B}Z" fill="#fff" opacity=".22"/>
    <rect x="${side === 'l' ? mid - 7 : mid}" y="${T}" width="7" height="${B - T}" fill="#1F4D38"/>
    <rect x="${side === 'l' ? mid - 22 : mid + 14}" y="${T + (B - T) * 0.36}" width="8" height="${(B - T) * 0.3}" rx="4" fill="#C9D6CF" stroke="#1F4D38" stroke-width="2"/>
    <circle cx="${x + w / 2}" cy="${T + (B - T) * 0.22}" r="${w * 0.1}" fill="#fff" opacity=".5"/><path d="M${x + w / 2 - w * 0.05} ${T + (B - T) * 0.22 + w * 0.05}C${x + w / 2 - w * 0.05} ${T + (B - T) * 0.22 - w * 0.02} ${x + w / 2} ${T + (B - T) * 0.22 - w * 0.05} ${x + w / 2 + w * 0.06} ${T + (B - T) * 0.22 - w * 0.055}C${x + w / 2 + w * 0.055} ${T + (B - T) * 0.22 + w * 0.01} ${x + w / 2} ${T + (B - T) * 0.22 + w * 0.05} ${x + w / 2 - w * 0.05} ${T + (B - T) * 0.22 + w * 0.05}Z" fill="#2A7F51" opacity=".55"/>
  </g>`;
  return panel(L, 'l') + panel(mid, 'r');
}
function shopSVG(g) {
  const { W, H, L, R, T, B } = g;
  const tiles = [];
  for (let i = 1; i < 6; i++) { const y = B + (H - B) * (i / 6) ** 1.6; tiles.push(`<path d="M0 ${y}H${W}" />`); }
  for (let i = -4; i <= 4; i++) tiles.push(`<path d="M${W / 2 + i * W * 0.08} ${B}L${W / 2 + i * W * 0.3} ${H}" />`);
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs><linearGradient id="gdwall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF9EC"/><stop offset="1" stop-color="#F6EBD3"/></linearGradient></defs>
    <path d="M0 0H${W}V${H}H0Z M${L} ${T}V${B}H${R}V${T}Z" fill="url(#gdwall)" fill-rule="evenodd"/>
    <rect x="0" y="${B}" width="${W}" height="${H - B}" fill="#EFE3C8"/>
    <g stroke="#E2D3B1" stroke-width="1.5">${tiles.join('')}</g>
    <rect x="${L - 9}" y="${T - 9}" width="${R - L + 18}" height="${B - T + 9}" fill="none" stroke="#1F4D38" stroke-width="12" rx="4"/>
    <rect x="${W * 0.2}" y="${T * 0.28}" width="${W * 0.6}" height="${T * 0.48}" rx="${T * 0.12}" fill="#13382B"/>
    <text x="${W / 2}" y="${T * 0.28 + T * 0.34}" text-anchor="middle" font-family="Gabarito, Figtree, system-ui, sans-serif" font-weight="800" font-size="${T * 0.3}" fill="#FFF9C8">Rinde</text>
    <path d="M${L - 3} ${B}H${R + 3}" stroke="#1F4D38" stroke-width="5"/>
  </svg>`;
}

// felt version: the same picture twice, behind the runner (the street through the doorway) and in front of it
// with the doorway cut out (the shop's wall and floor), plus the shop's sign on the lintel
const FX_DOORS = ['surprised', 'celebrate', 'cheer'];
const picStyle = (g) => `position:absolute;left:${g.img.x.toFixed(1)}px;top:${g.img.y.toFixed(1)}px;width:${g.img.w.toFixed(1)}px;height:${g.img.h.toFixed(1)}px;max-width:none`;
function wallClip(g) {
  const p = (x, y) => `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  // outer edge clockwise, then the doorway the other way round: the doorway becomes a hole
  return `polygon(${[p(0, 0), p(g.W, 0), p(g.W, g.H), p(0, g.H), p(0, 0), p(g.L, g.T), p(g.L, g.B), p(g.R, g.B), p(g.R, g.T), p(g.L, g.T), p(0, 0)].join(',')})`;
}
function signSVG(g) {
  const { W, T } = g, w = Math.min(W * 0.46, 220), h = Math.max(30, T * 0.3), y = Math.max(8, T * 0.5 - h / 2);
  return `<svg width="${W}" height="${g.H}" viewBox="0 0 ${W} ${g.H}" aria-hidden="true" style="position:absolute;left:0;top:0">
    <rect x="${(W - w) / 2}" y="${y}" width="${w}" height="${h}" rx="${h * 0.28}" fill="#13382B"/>
    <text x="${W / 2}" y="${y + h * 0.7}" text-anchor="middle" font-family="Gabarito, Figtree, system-ui, sans-serif" font-weight="800" font-size="${h * 0.62}" fill="#FFF9C8">Rinde</text>
  </svg>`;
}

// ------------------------------------------------------------------ the scene
export function GlassDoors({ kind, mode = 'smash', line, onDone }) {
  const box = useRef(), world = useRef(), runner = useRef(), glass = useRef(), cracks = useRef(), canvas = useRef(), flash = useRef(), shop = useRef(), panels = useRef();
  const [g, setG] = useState(null);
  const [expr, setExpr] = useState('joy');
  const [say, setSay] = useState(null);
  const [running, setRunning] = useState(true);
  const [cart, setCart] = useState(null);
  const ended = useRef(false), raf = useRef(0), timers = useRef([]);
  const end = () => { if (ended.current) return; ended.current = true; cancelAnimationFrame(raf.current); timers.current.forEach(clearTimeout); onDone && onDone(); };
  useEffect(() => {
    const r = box.current.getBoundingClientRect();
    const shop = shopArt(r.width, r.height), c = cartArt(kind, 'saludo');
    if (!shop || !c) setG(geometry(r.width, r.height));
    else Promise.all([preload(shop.src, 1400), preload(c.src, 1400)]).then(([a, b]) => {
      if (ended.current) return;
      if (a && b) { setCart(c); setG(geometry(r.width, r.height, shop)); } else setG(geometry(r.width, r.height));
    });
    return () => { ended.current = true; cancelAnimationFrame(raf.current); timers.current.forEach(clearTimeout); };
  }, []);
  useEffect(() => { if (g) afterSplash().then(() => { if (!ended.current) (reducedMotion() ? still() : mode === 'smash' ? smash() : enter()); }); }, [g]);
  const at = (ms, fn) => timers.current.push(setTimeout(() => { if (!ended.current) fn(); }, ms));
  const rig = () => (runner.current && runner.current.firstElementChild) || { animate: () => {} };

  function place(s, extra = {}) {
    const el = runner.current; if (!el) return;
    const y = footY(g, s) + (extra.dy || 0);
    el.style.transform = `translate(${(g.mid - g.cartW / 2 + (extra.dx || 0)).toFixed(1)}px, ${(y - g.cartW * 190 / 220).toFixed(1)}px) scale(${(s * (extra.sx || 1)).toFixed(4)}, ${(s * (extra.sy || 1)).toFixed(4)})`;
  }
  function shake(px, ms) {
    if (!world.current) return;
    const k = []; for (let i = 0; i <= 8; i++) { const f = 1 - i / 8; k.push({ transform: `translate(${((Math.random() - 0.5) * 2 * px * f).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * px * f).toFixed(1)}px)` }); }
    k[k.length - 1] = { transform: 'none' };
    world.current.animate(k, { duration: ms, easing: 'linear' });
  }
  function showCracks(level) {
    const svg = cracks.current; if (!svg) return;
    const paths = crackSet(g, level);
    const grp = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    grp.innerHTML = paths.map((d) => `<path d="${d}" fill="none" stroke="#5A7A8C" stroke-opacity=".35" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" class="gd-crack"/>`).join('') + `<circle cx="${g.P.x}" cy="${g.P.y}" r="${level === 1 ? 6 : 11}" fill="#fff" opacity=".7"/>`;
    svg.appendChild(grp);
    grp.querySelectorAll('.gd-crack').forEach((p, i) => p.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 140 + (i % 4) * 40, easing: 'ease-out', fill: 'forwards' }));
  }
  function burst() {
    const cv = canvas.current; if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = g.W * dpr; cv.height = g.H * dpr;
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const shards = makeShards(g);
    const glints = Array.from({ length: 26 }, () => ({ x: g.P.x + (rnd() - 0.5) * g.W * 0.5, y: g.P.y + (rnd() - 0.5) * g.W * 0.4, vx: (rnd() - 0.5) * 900, vy: -rnd() * 700, s: 1.5 + rnd() * 2.5 }));
    const t0 = performance.now();
    const step = (now) => {
      const t = (now - t0) / 1000;
      c.clearRect(0, 0, g.W, g.H);
      let alive = false;
      for (const s of shards) {
        const tt = t - s.delay; if (tt < 0) { alive = true; draw(s, 0); continue; }
        const life = 1.15; if (tt > life) continue; alive = true;
        draw(s, tt, life);
      }
      for (const p of glints) { if (t > 0.7) break; const x = p.x + p.vx * t, y = p.y + p.vy * t + 900 * t * t; c.globalAlpha = Math.max(0, 1 - t / 0.7); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, p.s, 0, 7); c.fill(); alive = true; }
      c.globalAlpha = 1;
      if (alive && !ended.current) raf.current = requestAnimationFrame(step); else c.clearRect(0, 0, g.W, g.H);
    };
    function draw(s, tt, life = 1) {
      const zs = 1 + s.z * tt * 1.3;
      const x = s.cx + s.vx * tt * zs * 0.6, y = s.cy + s.vy * tt * zs * 0.6 + 1500 * tt * tt;
      c.save(); c.translate(x, y); c.rotate(s.rot * tt); c.scale(zs * Math.cos(s.flip * tt), zs);
      c.globalAlpha = Math.max(0, Math.min(1, (life - tt) / 0.45));
      c.beginPath(); s.pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath();
      c.fillStyle = 'rgba(214, 238, 250, .55)'; c.fill();
      c.lineWidth = 1.4 / zs; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke();
      c.beginPath(); c.moveTo(s.pts[0][0] * 0.6, s.pts[0][1] * 0.6); c.lineTo(s.pts[1 % s.pts.length][0] * 0.6, s.pts[1 % s.pts.length][1] * 0.6); c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke();
      c.restore();
    }
    raf.current = requestAnimationFrame(step);
  }
  /** animate the runner's depth from s0 to s1 over ms with an easing; bob while moving */
  function run(s0, s1, ms, ease = easeInOut, { bob = true, sound = true } = {}) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      if (sound) play('rattle', { dur: ms / 1000 });
      const step = (now) => {
        if (ended.current) return resolve();
        const k = clamp((now - t0) / ms, 0, 1);
        const s = lerp(s0, s1, ease(k));
        place(s, { dy: bob ? -Math.abs(Math.sin(k * ms / 95)) * g.cartW * 0.03 * s : 0 });
        if (k < 1) raf.current = requestAnimationFrame(step); else resolve();
      };
      raf.current = requestAnimationFrame(step);
    });
  }
  function impact(s, level) {
    play('crack', { power: level === 1 ? 0.65 : 1 }); play('bump');
    shake(level === 1 ? 6 : 9, 260);
    showCracks(level);
    setExpr('surprised'); setRunning(false);
    rig().animate([{ transform: 'none' }, { transform: 'scale(1.07, .88)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
  }
  async function smash() {
    place(0.24);
    at(80, () => world.current && world.current.classList.add('in'));
    await new Promise((r) => at(250, r));
    await run(0.24, 0.96, 1050, easeIn);
    impact(0.96, 1);
    await run(0.96, 0.86, 260, easeOut, { bob: false, sound: false });
    at(150, () => { setExpr('wink'); play('voice', { kind, mood: 'happy' }); });
    await new Promise((r) => at(330, r));
    setRunning(true);
    await run(0.86, 0.98, 380, easeIn);
    impact(0.98, 2);
    at(160, () => play('dizzy'));
    await run(0.98, 0.83, 300, easeOut, { bob: false, sound: false });
    at(120, () => { setExpr('proud'); });
    await new Promise((r) => at(420, r));
    setRunning(true); setExpr('cheer');
    await run(0.83, 1, 330, easeIn);
    // the third time: it all comes down
    play('shatter');
    if (glass.current) glass.current.style.visibility = 'hidden';
    if (cracks.current) cracks.current.style.visibility = 'hidden';
    burst();
    shake(14, 380);
    if (flash.current) flash.current.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
    runner.current && runner.current.classList.add('through');
    setExpr('celebrate');
    at(250, () => play('voice', { kind, mood: 'joy' }));
    await run(1, 2.9, 820, easeIn, { sound: false });
    at(180, end);
  }
  async function enter() {
    place(0.24);
    at(60, () => world.current && world.current.classList.add('in'));
    at(560, () => { play('doors'); panels.current && panels.current.classList.add('open'); });
    await run(0.24, 0.84, 1050, easeInOut);
    runner.current && runner.current.classList.add('through');
    await run(0.84, 1.3, 480, easeOut, { sound: false });
    setRunning(false); setExpr('joy');
    rig().animate([{ transform: 'none' }, { transform: 'translateY(-9%) scale(.97, 1.04)' }, { transform: 'scale(1.04, .95)', offset: 0.8 }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)' });
    if (line) { setSay(line); play('voice', { kind, mood: 'joy', delay: 0.05 }); }
    at(1150, () => { box.current && box.current.classList.add('out'); });
    at(1450, end);
  }
  function still() {
    place(1.15); setRunning(false); setExpr('happy');
    panels.current && panels.current.classList.add('open', 'instant');
    runner.current && runner.current.classList.add('through');
    world.current && world.current.classList.add('in');
    if (mode === 'enter' && line) setSay(line);
    at(mode === 'enter' ? 1600 : 1400, () => box.current && box.current.classList.add('out'));
    at(mode === 'enter' ? 1900 : 1700, end);
  }
  const front = cartFront({ uid: 'gdf', paws: pawColor(kind) });
  return html`<div class=${'gd-screen ' + mode} ref=${box} onClick=${() => { if (mode === 'enter') end(); }} role="img" aria-label=${mode === 'smash' ? 'Tu compañero entra en la tienda atravesando las puertas de cristal' : 'Tu compañero entra en la tienda'}>
    ${g ? html`<div class="gd-world" ref=${world}>
      ${g.img ? html`<div class="gd-layer gd-pic" style=${`width:${g.W}px;height:${g.H}px`}><img src=${g.img.src} alt="" style=${picStyle(g)} /></div>` : html`<div class="gd-layer" dangerouslySetInnerHTML=${{ __html: outsideSVG(g) }}></div>`}
      <div class=${'gd-runner' + (running ? ' running' : '')} ref=${runner} style=${`width:${g.cartW}px;height:${g.cartW * 190 / 220}px`}>
        <div class="gd-rig">${cart ? html`
          <img class="gd-cartimg" src=${cart.src} alt="" draggable="false" />
          ${FX_DOORS.includes(expr) ? html`<svg class="gd-fx mascot" viewBox="0 0 200 200" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: extrasSVG(expr) }}></svg>` : null}` : html`
          <div class="gd-pet"><${Mascot} kind=${kind} expr=${expr} pose="idle" arms=${false} shadow=${false} /></div>
          <div class="cart-layer" dangerouslySetInnerHTML=${{ __html: cartBack({ uid: 'gdb' }) }}></div>
          <div class="cart-layer front" dangerouslySetInnerHTML=${{ __html: front }}></div>`}
        </div>
      </div>
      <svg class="gd-layer gd-glass" ref=${glass} width=${g.W} height=${g.H} viewBox=${`0 0 ${g.W} ${g.H}`} aria-hidden="true"><g class="gd-panels" ref=${panels} style=${`--slide:${g.mid - g.L + 12}px`} dangerouslySetInnerHTML=${{ __html: glassSVG(g) }}></g></svg>
      <svg class="gd-layer gd-cracks" ref=${cracks} width=${g.W} height=${g.H} viewBox=${`0 0 ${g.W} ${g.H}`} aria-hidden="true"></svg>
      ${g.img ? html`<div class="gd-layer gd-shop" ref=${shop} style=${`width:${g.W}px;height:${g.H}px`}>
        <div class="gd-pic" style=${`width:${g.W}px;height:${g.H}px;clip-path:${wallClip(g)};-webkit-clip-path:${wallClip(g)}`}><img src=${g.img.src} alt="" style=${picStyle(g)} /></div>
        <div dangerouslySetInnerHTML=${{ __html: signSVG(g) }}></div>
      </div>` : html`<div class="gd-layer gd-shop" ref=${shop} dangerouslySetInnerHTML=${{ __html: shopSVG(g) }}></div>`}
      <canvas class="gd-layer gd-shards" ref=${canvas} style=${`width:${g.W}px;height:${g.H}px`}></canvas>
      <div class="gd-flash" ref=${flash}></div>
    </div>` : null}
    ${say ? html`<div class="gd-say" role="status">${say}</div>` : null}
  </div>`;
}
