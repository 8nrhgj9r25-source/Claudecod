// Rinde — navigation: tabs, a stack of pushed screens (with browser history so swipe/back works),
// bottom sheets, toasts with undo, and gentle celebrations.
import { useState, useEffect } from './h.js';
import { haptic } from '../core/platform.js';

export const TABS = [
  { id: 'mes', label: 'Mi mes', icon: 'home' },
  { id: 'compra', label: 'Compra', icon: 'basket' },
  { id: 'menu', label: 'Menú', icon: 'calendar' },
  { id: 'recetas', label: 'Recetas', icon: 'chef' },
  { id: 'retos', label: 'Retos', icon: 'flame' },
];
export const nav = { tab: 'mes', visited: new Set(['mes']), stack: [], sheets: [], toasts: [], celebration: null, sub: {}, tabIn: null, menu: null };
let v = 0;
const subs = new Set();
export function emit() { v++; subs.forEach((f) => f(v)); }
export function useNav() {
  const [, set] = useState(0);
  const seen = v;
  useEffect(() => { const f = (x) => set(x); subs.add(f); if (v !== seen) set(v); return () => subs.delete(f); }, []);
  return nav;
}

let key = 0;
let historyOk = true;
try { history.replaceState({ rinde: 0 }, ''); } catch (_) { historyOk = false; }

let tabInTimer = 0;
export function go(tab, sub) {
  // switching tabs closes pushed screens
  while (nav.stack.length) nav.stack.pop();
  // the new tab slides in from the side it sits on (tab bar order)
  const from = TABS.findIndex((t) => t.id === nav.tab), to = TABS.findIndex((t) => t.id === tab);
  if (from >= 0 && to >= 0 && from !== to) {
    nav.tabIn = { id: tab, dir: to > from ? 1 : -1 };
    clearTimeout(tabInTimer);
    tabInTimer = setTimeout(() => { nav.tabIn = null; emit(); }, 420);
  }
  nav.tab = tab;
  nav.visited.add(tab);
  if (sub) nav.sub[tab] = sub;
  emit();
  try { if (location.hash !== '#' + tab) history.replaceState({ rinde: 0 }, '', '#' + tab); } catch (_) {}
}
export function setSub(tab, sub) { nav.sub[tab] = sub; emit(); }
/** the tab next to the current one (swipe between tabs), or null at the ends */
export function nextTab(dir) { const i = TABS.findIndex((t) => t.id === nav.tab) + dir; return i >= 0 && i < TABS.length ? TABS[i].id : null; }

/** push with the tapped card growing into the new screen (View Transitions where the WebView has them):
 *  the element marked data-vt in the card and the one in the new screen share view-transition-name "hero" */
export function pushExpand(name, params, fromEl) {
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const src = fromEl && fromEl.querySelector ? fromEl.querySelector('[data-vt]') : null;
  if (reduce || !src || typeof document === 'undefined' || !document.startViewTransition) { push(name, params); return; }
  src.style.viewTransitionName = 'hero';
  const vt = document.startViewTransition(() => new Promise((done) => {
    src.style.viewTransitionName = '';
    push(name, { ...params, expand: true });
    // Preact re-renders in a microtask; frames are paused during this callback, so wait with a timer, not rAF
    setTimeout(done, 40);
  }));
  vt.ready.catch(() => {});
  vt.finished.catch(() => {}).then(() => { const top = nav.stack[nav.stack.length - 1]; if (top && top.params && top.params.expand) { delete top.params.expand; emit(); } });
}

// ---------------------------------------------------------------- context menu (long press)
export function openMenu(items, rect) { nav.menu = { id: ++key, items: items.filter(Boolean), rect, closing: false, at: Date.now() }; haptic('medium'); emit(); }
export function closeMenu() {
  const m = nav.menu;
  if (!m || m.closing) return;
  // the click that follows lifting the finger from a long press must not close or pick anything
  if (Date.now() - m.at < 450) return;
  m.closing = true; emit();
  setTimeout(() => { if (nav.menu === m) { nav.menu = null; emit(); } }, 160);
}
export function push(name, params = {}) {
  nav.stack.push({ key: ++key, name, params, closing: false });
  if (historyOk) { try { history.pushState({ rinde: nav.stack.length }, ''); } catch (_) {} }
  emit();
}
function popInternal() {
  const top = [...nav.stack].reverse().find((s) => !s.closing);
  if (!top) return;
  top.closing = true;
  emit();
  setTimeout(() => { const i = nav.stack.indexOf(top); if (i >= 0) nav.stack.splice(i, 1); emit(); }, 260);
}
export function back() {
  if (nav.sheets.some((x) => !x.closing)) return closeSheet();
  if (historyOk && history.state && history.state.rinde > 0) { history.back(); return; }
  popInternal();
}
export function replaceTop(name, params = {}) {
  const top = nav.stack[nav.stack.length - 1];
  if (top) { top.name = name; top.params = params; top.key = ++key; emit(); } else push(name, params);
}
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (nav.sheets.some((x) => !x.closing)) { closeSheet(); return; }
    popInternal();
  });
}

// ---------------------------------------------------------------- sheets
export function openSheet(Comp, props = {}) {
  const s = { id: ++key, Comp, props, closing: false };
  nav.sheets.push(s);
  emit();
  return s.id;
}
export function closeSheet(id) {
  const s = id ? nav.sheets.find((x) => x.id === id) : [...nav.sheets].reverse().find((x) => !x.closing);
  if (!s || s.closing) return;
  s.closing = true;
  emit();
  setTimeout(() => { const i = nav.sheets.indexOf(s); if (i >= 0) nav.sheets.splice(i, 1); emit(); if (s.props && s.props.onClosed) s.props.onClosed(); }, 240);
}
export const closeAllSheets = () => nav.sheets.forEach((s) => closeSheet(s.id));

// ---------------------------------------------------------------- toasts
export function toast(text, opts = {}) {
  const t = { id: ++key, text, action: opts.action, onAction: opts.onAction, ok: !!opts.ok, closing: false };
  if (opts.ok) haptic('success');
  nav.toasts = [...nav.toasts.slice(-1), t];
  emit();
  setTimeout(() => dismissToast(t.id), opts.duration || (opts.action ? 5200 : 2600));
  return t.id;
}
export function dismissToast(id) {
  const t = nav.toasts.find((x) => x.id === id);
  if (!t || t.closing) return;
  t.closing = true; emit();
  setTimeout(() => { nav.toasts = nav.toasts.filter((x) => x.id !== id); emit(); }, 240);
}

// ---------------------------------------------------------------- celebration
export function celebrate(c) { nav.celebration = { ...c, id: ++key }; emit(); haptic('success'); }
export function endCelebration() { nav.celebration = null; emit(); }

/** "+10" leaf chip that floats up from where the user tapped */
let lastPoint = { x: 0, y: 0 };
if (typeof window !== 'undefined') window.addEventListener('pointerdown', (e) => { lastPoint = { x: e.clientX, y: e.clientY }; }, { capture: true, passive: true });
export function leafFly(pts) {
  if (!pts) return;
  haptic('light');
  const app = document.querySelector('.app');
  if (!app) return;
  const r = app.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'leafchip';
  el.innerHTML = `<span class="em" style="--s:20px;${emojiBg('hoja')}"></span>+${pts}`;
  el.style.left = Math.min(r.width - 40, Math.max(40, lastPoint.x - r.left)) + 'px';
  el.style.top = Math.max(60, lastPoint.y - r.top - 30) + 'px';
  app.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}
// local copy to avoid a circular import with kit.js
import { EMOJI, SPRITE } from '../data/emoji.js';
export function emojiBg(name) {
  const i = EMOJI[name] ?? EMOJI.chispas;
  const col = i % SPRITE.cols, row = Math.floor(i / SPRITE.cols);
  return `background-size:${SPRITE.cols * 100}% ${SPRITE.rows * 100}%;background-position:${(col / (SPRITE.cols - 1)) * 100}% ${(row / (SPRITE.rows - 1)) * 100}%`;
}
export const initialTab = () => { try { const h = location.hash.slice(1); return TABS.some((t) => t.id === h) ? h : 'mes'; } catch (_) { return 'mes'; } };
