// Rinde — shared UI components.
import { html, useState, useEffect, useRef, useMemo, cx } from './h.js';
import { Icon } from './icons.js';
import { emojiBg, back, closeSheet, nav, openMenu } from './nav.js';
import { haptic } from '../core/platform.js';
import { mascotSVG, stageFor, isCompanion, extrasSVG, MASCOTS } from '../mascot/art.js';
import { artFor, markFailed, FX_OVER_ART, objectArt, cartArt } from '../mascot/assets.js';
import { reducedMotion, react } from './motion.js';
import { play } from '../core/sound.js';
import { meta } from '../core/store.js';
import { money } from '../core/util.js';
import { levelInfo } from '../domain/game.js';
import { Rama } from './botanica.js';

export { Icon };

export function Em({ n, s = 28, className = '', style = '' }) {
  return html`<span class=${'em ' + className} style=${`--s:${s}px;${emojiBg(n)};${style}`} aria-hidden="true"></span>`;
}
export function EmTile({ n, s = 26, lg, className = '' }) {
  return html`<span class=${cx('em-tile', lg && 'lg', className)}><${Em} n=${n} s=${s} /></span>`;
}

// ------------------------------------------------------------------ gestures
/** Long press (about half a second without moving) opens a context menu; a normal tap still works.
 *  Spread the result on the element: html`<button ...${longPress(() => items)}>` */
export function longPress(itemsFn) {
  let t = 0, start = null, fired = false;
  const cancel = () => { clearTimeout(t); start = null; };
  return {
    onPointerDown: (e) => {
      if (e.button > 0) return;
      fired = false; start = { x: e.clientX, y: e.clientY };
      const el = e.currentTarget;
      el.classList.add('lp-hold');
      t = setTimeout(() => { fired = true; el.classList.remove('lp-hold'); const r = el.getBoundingClientRect(); openMenu(itemsFn(), { x: r.left, y: r.top, w: r.width, h: r.height }); }, 480);
    },
    onPointerMove: (e) => { if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) { cancel(); e.currentTarget.classList.remove('lp-hold'); } },
    onPointerUp: (e) => { cancel(); e.currentTarget.classList.remove('lp-hold'); },
    onPointerCancel: (e) => { cancel(); e.currentTarget.classList.remove('lp-hold'); },
    onPointerLeave: (e) => { cancel(); e.currentTarget.classList.remove('lp-hold'); },
    onContextMenu: (e) => e.preventDefault(),
    // lifting the finger after the menu opened: no click, no iOS callout
    onTouchEnd: (e) => { if (fired && e.cancelable) e.preventDefault(); },
    // after a long press the click that follows does not open the card
    onClickCapture: (e) => { if (fired) { e.preventDefault(); e.stopPropagation(); fired = false; } },
  };
}

/** iOS-style row actions. Swipe left: reveals the trailing action (a long swipe runs it). Swipe right: runs
 *  the leading action. Vertical scrolling keeps working: the row only moves once the gesture is clearly sideways.
 *  trailing / leading: { label, icon, kind: 'danger' | 'ok', run } */
export function Swipe({ children, trailing, leading, className = '' }) {
  const fg = useRef(null), st = useRef(null), open = useRef(false);
  const W = 84;
  const set = (x, anim) => { const el = fg.current; if (!el) return; el.style.transition = anim ? 'transform .28s var(--ease-out)' : 'none'; el.style.transform = x ? `translateX(${x}px)` : ''; const root = el.parentNode; if (root) root.dataset.dir = x < 0 ? 'l' : x > 0 ? 'r' : ''; };
  const close = () => { open.current = false; set(0, true); };
  const down = (e) => { if (e.button > 0) return; st.current = { x: e.clientX, y: e.clientY, base: open.current ? -W : 0, lock: null, dx: 0, id: e.pointerId }; };
  const move = (e) => {
    const s = st.current; if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.lock) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; s.lock = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y'; if (s.lock === 'x') { try { e.currentTarget.setPointerCapture(s.id); } catch (_) {} } }
    if (s.lock !== 'x') return;
    let x = s.base + dx;
    if (x > 0 && !leading) x = 0;
    if (x < 0 && !trailing) x = 0;
    if (x > 0) x = Math.min(x, 140);
    if (x < -W) x = -W + (x + W) * 0.6; // rubber band past the button
    s.dx = x; set(x, false);
  };
  const up = (e) => {
    const s = st.current; st.current = null;
    if (!s || s.lock !== 'x') return;
    e.preventDefault();
    const x = s.dx;
    if (x > 72 && leading) { haptic('light'); close(); leading.run(); return; }
    if (x < -W * 1.9 && trailing) { haptic('medium'); close(); trailing.run(); return; }
    if (x < -W / 2 && trailing) { open.current = true; set(-W, true); return; }
    close();
  };
  const clickCap = (e) => { if (open.current && !e.target.closest('.sw-trail')) { e.preventDefault(); e.stopPropagation(); close(); } };
  return html`<div class=${cx('sw', className)} onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${() => { st.current = null; close(); }} onClickCapture=${clickCap}>
    ${leading ? html`<div class=${'sw-lead ' + (leading.kind || 'ok')} aria-hidden="true"><${Icon} n=${leading.icon} s=${20} w=${2.4} /><span>${leading.label}</span></div>` : null}
    ${trailing ? html`<button class=${'sw-trail ' + (trailing.kind || 'danger')} tabindex="-1" aria-label=${trailing.label} onClick=${() => { close(); trailing.run(); }}><${Icon} n=${trailing.icon} s=${20} w=${2.2} /><span>${trailing.label}</span></button>` : null}
    <div class="sw-fg" ref=${fg}>${children}</div>
  </div>`;
}

/** Lazy image with shimmer placeholder and a graceful fallback */
export function Img({ src, alt = '', fallback = 'plato', className = '', eager = false, children, style, vt }) {
  const [st, setSt] = useState(src ? 'loading' : 'fallback');
  const el = useRef(null), first = useRef(true);
  // a cached photo can finish loading before this effect runs: only reset when the source really changes,
  // and trust the element when it is already complete
  useEffect(() => {
    if (first.current) first.current = false; else setSt(src ? 'loading' : 'fallback');
    if (el.current && el.current.complete && el.current.naturalWidth) setSt('loaded');
  }, [src]);
  return html`<div class=${cx('ph', className, st === 'loaded' && 'loaded', st === 'fallback' && 'fallback')} style=${style} data-vt=${vt ? '' : undefined}>
    ${st !== 'fallback' && src && html`<img ref=${el} src=${src} alt=${alt} loading=${eager ? 'eager' : 'lazy'} decoding="async" class=${st === 'loaded' ? 'ok' : ''}
      onLoad=${() => setSt('loaded')} onError=${() => setSt('fallback')} />`}
    ${st === 'fallback' && html`<${Em} n=${fallback} s=${56} />`}
    ${children}
  </div>`;
}

export const chosenKind = () => { const k = meta().mascot.kind; return isCompanion(k) ? k : null; };
/**
 * A companion. Uses its felt illustration when there is one for this mood (see mascot/assets.js) and the drawn
 * SVG otherwise: with accessories, with drawn props, with `drawn`, with the illustrations turned off, or as soon
 * as a picture fails to load. `act` asks for one of the nine action pictures (ticket, cesta, caja, hucha,
 * corazon, campana, olla, trofeo, calendario) and falls back to `expr`.
 */
export function Mascot({ kind, expr = 'happy', pose, wear, stage, prop, act, still, className = '', size, onClick, arms, shadow, drawn }) {
  const m = meta().mascot;
  const k = isCompanion(kind) ? kind : chosenKind() || 'copito';
  const w = wear || m.wear || [];
  const anim = m.animations !== false && !still;
  const [, setFails] = useState(0);
  const art = drawn || arms === false ? null : artFor(k, { expr, pose, prop, wear: w, act });
  if (art) return html`<${MascotArt} k=${k} art=${art} expr=${expr} anim=${anim} className=${className} size=${size} onClick=${onClick} shadow=${shadow} onFail=${() => setFails((n) => n + 1)} />`;
  return html`<${MascotDrawn} k=${k} expr=${expr} pose=${pose} w=${w} stage=${stage} prop=${prop} anim=${anim} className=${className} size=${size} onClick=${onClick} arms=${arms} shadow=${shadow} />`;
}
function MascotDrawn({ k, expr, pose, w, stage, prop, anim, className, size, onClick, arms, shadow }) {
  const st = stage || stageFor(levelInfo().level);
  const svg = useMemo(() => mascotSVG(k, { expr, pose, wear: w, stage: st, prop, still: !anim, arms, shadow }), [k, expr, pose, w.join(','), st, prop, anim, arms, shadow]);
  return html`<div class=${'mbox ' + className} style=${size ? `width:${size}px;height:${size}px` : ''} onClick=${onClick} dangerouslySetInnerHTML=${{ __html: svg }}></div>`;
}
// the picture is 512 px with a 256 px copy: the browser picks by the slot it fills (sizes="auto" where supported)
function MascotArt({ k, art, expr, anim, className, size, onClick, shadow, onFail }) {
  const [blinkOk, setBlinkOk] = useState(true);
  const sizes = size ? `${size}px` : 'auto, 150px';
  const set = (src) => `${src.replace(/\.webp$/, '-s.webp')} 256w, ${src} 512w`;
  const fx = FX_OVER_ART.includes(expr) ? extrasSVG(expr) : '';
  const fail = () => { markFailed(art.src); onFail(); };
  return html`<div class=${'mbox ' + className} style=${size ? `width:${size}px;height:${size}px` : ''} onClick=${onClick}>
    <div class=${`mascot mart m-${k} e-${expr} a-${art.name}${anim ? '' : ' still'}`} role="img" aria-label=${MASCOTS[k].name}>
      ${shadow !== false ? html`<span class="m-shadow" aria-hidden="true"></span>` : null}
      <span class="m-body">
        <img class="ma-img" src=${art.src} srcset=${set(art.src)} sizes=${sizes} alt="" decoding="async" loading="lazy" draggable="false" onError=${fail} />
        ${art.blink && anim && blinkOk ? html`<img class="ma-blink" src=${art.blink} srcset=${set(art.blink)} sizes=${sizes} alt="" decoding="async" loading="lazy" draggable="false" onError=${() => setBlinkOk(false)} />` : null}
      </span>
      ${fx ? html`<svg class="ma-fx" viewBox="0 0 200 200" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: fx }}></svg>` : null}
    </div>
  </div>`;
}

// what each companion does now and then when left alone: [expression, pose, movement, ms]
const MOMENTS = {
  copito: [['joy', 'cheer', 'hop', 1300], ['happy', 'wave', 'wiggle', 1600], ['wink', null, 'hop', 1100]],
  pocholo: [['love', null, 'squish', 1600], ['sleep', null, null, 2200], ['calm', null, 'nod', 1400]],
  robin: [['wink', null, 'nod', 1300], ['curious', 'think', null, 1800], ['proud', null, 'wiggle', 1300]],
  chapi: [['calm', null, 'nod', 1800], ['happy', null, null, 1500], ['love', null, 'squish', 1500]],
  chipas: [['joy', 'cheer', 'spin', 1300], ['curious', null, 'wiggle', 1300], ['wink', 'wave', 'hop', 1300]],
  pingu: [['proud', null, 'nod', 1400], ['happy', 'wave', null, 1600], ['wink', null, 'squish', 1100]],
};
const inView = (el) => { if (!el || document.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
/**
 * A companion that feels alive: idles with its own animation, does something of its own every few seconds
 * (only while visible) and answers a tap with its voice and a hop. onTap runs after the reaction starts.
 */
export function LiveMascot({ kind, expr = 'happy', pose, size, className = '', still, onTap, idle = true, every = [6500, 12000], label }) {
  const ref = useRef();
  const [st, setSt] = useState(null);
  const k = isCompanion(kind) ? kind : chosenKind() || 'copito';
  const timer = useRef(0), back = useRef(0);
  const doMoment = (m) => {
    const [e, p, move, ms] = m;
    setSt({ e, p });
    if (move && ref.current) react(ref.current.firstElementChild, move);
    clearTimeout(back.current); back.current = setTimeout(() => setSt(null), ms);
  };
  useEffect(() => {
    if (!idle || still || reducedMotion()) return;
    const loop = () => { timer.current = setTimeout(() => { if (inView(ref.current)) { const list = MOMENTS[k] || MOMENTS.copito; doMoment(list[(Math.random() * list.length) | 0]); } loop(); }, every[0] + Math.random() * (every[1] - every[0])); };
    loop();
    return () => { clearTimeout(timer.current); clearTimeout(back.current); };
  }, [k, idle, still]);
  const tap = (ev) => {
    play('voice', { kind: k, mood: 'joy' });
    doMoment(['joy', 'cheer', 'hop', 1200]);
    onTap && onTap(ev);
  };
  return html`<button class=${'live-mascot ' + className} ref=${ref} style=${size ? `width:${size}px;height:${size}px` : ''} aria-label=${label || 'Tu compañero'} onClick=${tap}>
    <span class="lm-in"><${Mascot} kind=${k} expr=${(st && st.e) || expr} pose=${(st && st.p) || pose} still=${still} /></span>
  </button>`;
}

/** Tab page: large title that hands over to a compact bar when scrolled */
// each tab keeps its own branch peeking from the top-right corner, behind the header
const DECO = { 'tab-mes': 'citricos', 'tab-compra': 'tomates', 'tab-menu': 'tomates', 'tab-recetas': 'citricos', 'tab-retos': 'citricos' };
export function Page({ title, eyebrow, right, sub, children, id, compact, className = '', scrollRef, deco }) {
  const branch = deco === false ? null : deco || DECO[id];
  const [on, setOn] = useState(false);
  const ref = useRef();
  useEffect(() => { if (scrollRef) scrollRef.current = ref.current; });
  return html`<div class="tab-page" id=${id}>
    <div class=${cx('compact-bar', on && 'on')} aria-hidden=${!on}>${compact || title}</div>
    <div class=${'scroll ' + className} ref=${ref} onScroll=${(e) => { const o = e.currentTarget.scrollTop > 58; if (o !== on) setOn(o); }}>
      <header class="top">
        ${branch ? html`<${Rama} kind=${branch} mirror className="deco-tr" />` : null}
        <div class="top-row">${eyebrow ? html`<div class="eyebrow" style="flex:1">${eyebrow}</div>` : html`<div style="flex:1"></div>`}${right}</div>
        <h1 class="lt">${title}${sub && html`<small>${sub}</small>`}</h1>
      </header>
      ${children}
    </div>
  </div>`;
}

/** Pushed screen chrome */
export function Screen({ title, right, children, className = '', bar, noScroll, head = true, plain }) {
  return html`<div class=${'screen ' + className} style="display:flex;flex-direction:column;height:100%">
    ${noScroll ? html`${head && html`<${Head} title=${title} right=${right} plain=${plain} />`}${children}` : html`<div class=${cx('scroll', bar ? 'with-bar' : 'no-tabbar')} style="flex:1">
      ${head && html`<${Head} title=${title} right=${right} plain=${plain} />`}
      ${children}
    </div>`}
    ${bar && html`<div class="bar">${bar}</div>`}
  </div>`;
}
export function Head({ title, right, plain, onBack }) {
  return html`<div class=${cx('screen-head', plain && 'plain')}>
    <button class="icon-btn" aria-label="Volver" onClick=${onBack || back}><${Icon} n="back" /></button>
    <h1>${title}</h1>
    ${right || html`<span style="width:40px"></span>`}
  </div>`;
}

export function SecH({ title, sub, link, onLink }) {
  return html`<div class="sec-h"><div style="flex:1;min-width:0"><h2>${title}</h2>${sub && html`<p>${sub}</p>`}</div>${link && html`<button class="link" onClick=${onLink}>${link}</button>`}</div>`;
}

export function Seg({ options, value, onChange, className = '' }) {
  const ref = useRef();
  const [thumb, setThumb] = useState(null);
  useEffect(() => {
    const el = ref.current && ref.current.querySelector('button.on');
    if (el) setThumb({ left: el.offsetLeft, width: el.offsetWidth });
  }, [value, options.length]);
  return html`<div class=${'seg ' + className} ref=${ref} role="tablist">
    ${thumb && html`<span class="thumb" style=${`left:${thumb.left}px;width:${thumb.width}px`}></span>`}
    ${options.map(([v, label]) => html`<button role="tab" aria-selected=${v === value} class=${v === value ? 'on' : ''} onClick=${() => onChange(v)}>${label}</button>`)}
  </div>`;
}

export function Stepper({ value, onChange, min = 1, max = 99, step = 1, label }) {
  return html`<div class="stepper">
    <button aria-label="Menos" disabled=${value <= min} onClick=${() => onChange(Math.max(min, value - step))}><${Icon} n="minus" s=${18} /></button>
    <span>${label ? label(value) : value}</span>
    <button aria-label="Más" disabled=${value >= max} onClick=${() => onChange(Math.min(max, value + step))}><${Icon} n="plus" s=${18} /></button>
  </div>`;
}

export function Switch({ on, onChange, label }) {
  return html`<button class=${cx('switch', on && 'on')} role="switch" aria-checked=${!!on} aria-label=${label} onClick=${() => onChange(!on)}></button>`;
}

export function Meter({ pct, state, thin }) {
  const p = Math.max(0, Math.min(1, pct || 0));
  const [w, setW] = useState(0);
  useEffect(() => { const t = requestAnimationFrame(() => setW(p)); return () => cancelAnimationFrame(t); }, [p]);
  return html`<div class=${cx('meter', state, thin && 'thin')} role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(p * 100)}><i style=${`width:${w * 100}%`}></i></div>`;
}

export function Ring({ pct = 0, size = 56, stroke = 6, children }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const [p, setP] = useState(0);
  useEffect(() => { const t = requestAnimationFrame(() => setP(Math.max(0, Math.min(1, pct)))); return () => cancelAnimationFrame(t); }, [pct]);
  return html`<div style=${`position:relative;width:${size}px;height:${size}px;flex:none`}>
    <svg class="ring" width=${size} height=${size}><circle class="bgc" cx=${size / 2} cy=${size / 2} r=${r} style=${`stroke-width:${stroke}`} /><circle class="fgc" cx=${size / 2} cy=${size / 2} r=${r} style=${`stroke-width:${stroke}`} stroke-dasharray=${c} stroke-dashoffset=${c * (1 - p)} /></svg>
    <div style="position:absolute;inset:0;display:grid;place-items:center;font-weight:700;font-size:13px">${children}</div>
  </div>`;
}

/** Number that counts up when it first appears */
export function CountUp({ value, format = money, ms = 700 }) {
  const [v, setV] = useState(value);
  const prev = useRef(null);
  useEffect(() => {
    const from = prev.current == null ? 0 : prev.current;
    prev.current = value;
    if (from === value || matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(value); return; }
    const t0 = performance.now();
    let raf;
    const tick = (t) => { const k = Math.min(1, (t - t0) / ms); const e = 1 - Math.pow(1 - k, 3); setV(from + (value - from) * e); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return html`<span>${format(Math.round(v * 100) / 100)}</span>`;
}

export function Empty({ kind, expr = 'calm', act, obj = 'cesta', title, text, children, emoji }) {
  const m = meta().mascot;
  const showMascot = isCompanion(m.kind) && m.visible !== false;
  const felt = !emoji && objectArt(obj);
  return html`<div class="empty">
    ${showMascot && !emoji ? html`<${Mascot} kind=${kind} expr=${expr} act=${act} />` : felt ? html`<${Obj} name=${obj} size=${96} />` : html`<${Em} n=${emoji || 'cesta'} s=${84} />`}
    <h3>${title}</h3>${text && html`<p>${text}</p>`}
    ${children && html`<div class="btn-row" style="justify-content:center;margin-top:6px;width:100%">${children}</div>`}
  </div>`;
}

/** The companion with its felt cart ('saludo': sitting in it and waving · 'carrera': running with it);
 *  the drawn companion with `expr` if the picture is off or fails */
export function CartPic({ kind, which = 'saludo', height = 180, expr = 'celebrate', className = '' }) {
  const [bad, setBad] = useState(false);
  const k = isCompanion(kind) ? kind : chosenKind() || 'copito';
  const c = !bad && cartArt(k, which);
  if (!c) return html`<${Mascot} kind=${k} expr=${expr} size=${Math.round(height * 0.8)} className=${className} />`;
  return html`<img class=${'cart-pic ' + className} src=${c.src} srcset=${`${c.small} 330w, ${c.src} 660w`} sizes=${`${Math.round(height * 0.92)}px`} style=${`height:${height}px`} alt=${`${MASCOTS[k].name} con el carro`} decoding="async" draggable="false" onError=${() => { markFailed(c.src); setBad(true); }} />`;
}

/** A felt object (img/objetos), with an emoji as fallback */
export function Obj({ name, size = 64, emoji, className = '' }) {
  const [bad, setBad] = useState(false);
  const src = !bad && objectArt(name);
  if (!src) return html`<${Em} n=${emoji || name} s=${size * 0.86} className=${className} />`;
  return html`<img class=${'obj ' + className} src=${src} width=${size} height=${size} alt="" aria-hidden="true" decoding="async" loading="lazy" draggable="false" onError=${() => { markFailed(src); setBad(true); }} />`;
}

export function Notice({ kind = '', icon = 'info', children }) {
  return html`<div class=${'notice ' + kind}><${Icon} n=${icon} s=${18} /><div>${children}</div></div>`;
}

/** Bottom sheet wrapper used by sheet components */
export function Sheet({ title, children, foot, onClose, icon }) {
  const ref = useRef();
  const drag = useRef(null);
  // two heights, like iOS sheets: drag the top up to make it tall, down to bring it back or to close it
  const sheetEl = () => ref.current && ref.current.closest('.sheet');
  const onDown = (e) => { drag.current = { y: e.clientY, dy: 0, raw: 0 }; e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); };
  const onMove = (e) => { if (!drag.current) return; const raw = e.clientY - drag.current.y; drag.current.raw = raw; const dy = Math.max(0, raw); drag.current.dy = dy; const el = sheetEl(); if (el) { el.style.transition = 'none'; el.style.transform = raw < 0 ? `translateY(${raw / 4}px)` : `translateY(${dy}px)`; } };
  const onUp = () => {
    if (!drag.current) return;
    const el = sheetEl(); const { dy, raw } = drag.current; drag.current = null;
    if (el) { el.style.transition = ''; el.style.transform = ''; }
    if (el && raw < -40 && !el.classList.contains('tall')) { el.classList.add('tall'); haptic('light'); return; }
    if (el && dy > 70 && el.classList.contains('tall')) { el.classList.remove('tall'); return; }
    if (dy > 90) (onClose || closeSheet)();
  };
  return html`<div ref=${ref} style="display:contents">
    <div style="touch-action:none;padding-bottom:2px" onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp} onPointerCancel=${onUp}><div class="grab"></div>
    ${title && html`<div class="sheet-head">${icon}<h2>${title}</h2><button class="icon-btn flat" aria-label="Cerrar" onClick=${() => (onClose || closeSheet)()}><${Icon} n="x" /></button></div>`}</div>
    <div class="sheet-body">${children}</div>
    ${foot && html`<div class="sheet-foot">${foot}</div>`}
  </div>`;
}

/** Confirmation (window.confirm does not exist inside the Claude viewer) */
export function Confirm({ title, text, confirm = 'Confirmar', danger, onConfirm }) {
  return html`<${Sheet} title=${title} foot=${html`<button class="btn ghost" onClick=${() => closeSheet()}>Cancelar</button><button class=${'btn ' + (danger ? 'danger' : '')} onClick=${() => { closeSheet(); onConfirm && onConfirm(); }}>${confirm}</button>`}>
    ${text && html`<p class="muted" style="font-size:15px">${text}</p>`}
  </${Sheet}>`;
}

export function Actions({ items }) {
  return html`<div class="actions">${items.filter(Boolean).map((a) => html`<button class=${cx('action', a.danger && 'danger')} onClick=${() => { if (a.keep !== true) closeSheet(); a.run && a.run(); }}>
    ${a.em ? html`<${EmTile} n=${a.em} s=${24} />` : html`<span class="em-tile"><${Icon} n=${a.icon || 'right'} /></span>`}
    <span style="flex:1">${a.label}${a.sub && html`<span class="sub">${a.sub}</span>`}</span></button>`)}</div>`;
}

export function Tag({ kind = '', children }) { return html`<span class=${'tag ' + kind}>${children}</span>`; }

export function Delta({ v, unit = '', inverse = false, small }) {
  if (v == null) return null;
  if (Math.abs(v) < 0.005) return html`<span class="delta muted">= igual</span>`;
  const up = v > 0;
  const cls = (inverse ? !up : up) ? 'up' : 'down';
  return html`<span class=${'delta ' + cls} style=${small ? 'font-size:12px' : ''}><${Icon} n=${up ? 'arrowUp' : 'arrowDown'} s=${small ? 12 : 14} w=${2.4} />${Math.abs(v).toFixed(2).replace('.', ',')} €${unit ? '/' + unit : ''}</span>`;
}

export function StoreBadge({ name, color }) {
  const initials = String(name || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return html`<span class="store-badge" style=${`background:${color}`}>${initials}</span>`;
}
export const fmtQty = (q) => String(q).replace('.', ',');
