// Rinde — app shell.
import { html, render, useState, useEffect, useRef, cx } from './ui/h.js';
import { S, init, subscribe, meta, getVersion } from './core/store.js';
import { nav, useNav, TABS, go, initialTab, back, closeSheet, dismissToast, endCelebration, leafFly, celebrate, emit, nextTab, closeMenu } from './ui/nav.js';
import { Icon, Mascot, Em, LiveMascot } from './ui/kit.js';
import { onGame, gameOn } from './domain/game.js';
import { say, mascotOn, companionName } from './mascot/voice.js';
import { dismissPop, monthClosedCheck } from './mascot/react.js';
import { play } from './core/sound.js';
import { react } from './ui/motion.js';
import { monthStats } from './domain/purchases.js';
import { shiftMonth, thisMonth } from './core/util.js';
import { refreshNotices } from './domain/insights.js';
import { listTotals } from './domain/list.js';
import { MesTab } from './ui/screens/mes.js';
import { CompraTab } from './ui/screens/compra.js';
import { MenuTab } from './ui/screens/menu.js';
import { RecetasTab } from './ui/screens/recetas.js';
import { RetosTab } from './ui/screens/retos.js';
import { SCREENS } from './ui/screens/registry.js';
import { Onboarding, Entrance, Repick, wantsEntrance } from './ui/onboarding/flow.js';
import { statusBar, haptic } from './core/platform.js';

const TAB_VIEW = { mes: MesTab, compra: CompraTab, menu: MenuTab, recetas: RecetasTab, retos: RetosTab };

function useStore() {
  const [, set] = useState(0);
  const seen = useRef(getVersion());
  seen.current = getVersion();
  useEffect(() => {
    const un = subscribe((v) => set(v));
    if (getVersion() !== seen.current) set(getVersion()); // a change happened before we subscribed
    return un;
  }, []);
}

function applyTheme() {
  const t = meta().settings.theme;
  const root = document.documentElement;
  // only touch data-theme when the person chose a theme inside Rinde; otherwise respect the host's
  if (t === 'light' || t === 'dark') { root.setAttribute('data-theme', t); root.dataset.rindeSet = '1'; }
  else if (root.dataset.rindeSet) { root.removeAttribute('data-theme'); delete root.dataset.rindeSet; }
  // iPhone app: the status bar text follows the theme in use
  statusBar(t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches));
}

function TabBar() {
  const lt = listTotals();
  const idx = Math.max(0, TABS.findIndex((t) => t.id === nav.tab));
  return html`<nav class="tabbar" aria-label="Secciones" style=${`--i:${idx}`}>
    <span class="tab-glass" aria-hidden="true"></span>
    <span class="tab-ind" aria-hidden="true"></span>
    ${TABS.map((t) => {
      const on = nav.tab === t.id;
      return html`<button class=${on ? 'on' : ''} aria-current=${on ? 'page' : undefined} onClick=${() => { if (on) { const el = document.querySelector(`#tab-${t.id} .scroll`); el && el.scrollTo({ top: 0, behavior: 'smooth' }); } else { haptic('light'); go(t.id); } }}>
        <${Icon} n=${on ? t.icon + 'Fill' : t.icon} s=${25} w=${on ? 2 : 1.8} className="ic" />${t.label}
        ${t.id === 'compra' && lt.pending ? html`<span class="badge" key=${lt.pending}>${lt.pending}</span>` : null}
      </button>`;
    })}
  </nav>`;
}

function Layers() {
  return nav.stack.map((s, i) => {
    const View = SCREENS[s.name];
    const top = i === nav.stack.length - 1;
    const up = ['ticket', 'cook', 'shopping', 'pantry-review'].includes(s.name);
    return html`<div key=${s.key} class=${cx('layer', up && 'rise', s.closing && 'out', s.name === 'cook' && 'cook', s.params && s.params.expand && 'vt')} aria-hidden=${!top}>
      ${View ? html`<${View} ...${s.params} />` : html`<div class="pad" style="padding-top:80px">Pantalla no encontrada</div>`}
    </div>`;
  });
}
function Sheets() {
  return nav.sheets.map((s) => html`<div key=${s.id}>
    <div class=${cx('backdrop', s.closing && 'out')} onClick=${() => closeSheet(s.id)}></div>
    <div class=${cx('sheet', s.closing && 'out')} role="dialog" aria-modal="true"><${s.Comp} ...${s.props} /></div>
  </div>`);
}
function Toasts() {
  const high = nav.stack.length > 0;
  return html`<div class=${cx('toasts', high && 'high')} aria-live="polite">${nav.toasts.map((t) => html`<div key=${t.id} class=${cx('toast', t.closing && 'out', t.ok && 'ok')}>
    ${t.ok ? html`<svg class="t-ok" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M7.5 12.5l3 3 6-6.5" /></svg>` : null}<span class="t-text">${t.text}</span>${t.action ? html`<button onClick=${() => { dismissToast(t.id); t.onAction && t.onAction(); }}>${t.action}</button>` : null}</div>`)}</div>`;
}
function Confetti() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || meta().mascot.animations === false) return;
    const cv = document.querySelector('.confetti');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const r = cv.getBoundingClientRect(); cv.width = r.width * 2; cv.height = r.height * 2; ctx.scale(2, 2);
    const colors = ['#C6EED6', '#FFF9C8', '#F2A08C', '#45B07A', '#F4E585', '#8FD7AE'];
    const parts = Array.from({ length: 70 }, () => ({ x: r.width / 2 + (Math.random() - 0.5) * 80, y: r.height * 0.42, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 9 - 4, s: 4 + Math.random() * 5, c: colors[(Math.random() * colors.length) | 0], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3 }));
    let raf, t = 0;
    const tick = () => { t++; ctx.clearRect(0, 0, r.width, r.height); for (const p of parts) { p.vy += 0.28; p.x += p.vx; p.y += p.vy; p.a += p.va; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); } if (t < 110) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return html`<canvas class="confetti"></canvas>`;
}
/** The companion in a celebration: a jump of joy with its voice and a sparkle (sound respects the switch) */
function CelebratePet({ expr }) {
  const ref = useRef();
  useEffect(() => {
    play('sparkle', { delay: 0.05 });
    play('voice', { kind: meta().mascot.kind, mood: 'joy', delay: 0.25 });
    const el = ref.current && ref.current.querySelector('.lm-in');
    if (el) setTimeout(() => react(el, 'jump'), 120);
  }, []);
  return html`<div ref=${ref} class="cel-pet"><${LiveMascot} expr=${expr} pose=${expr === 'celebrate' || expr === 'cheer' ? 'cheer' : undefined} idle=${false} /></div>`;
}
function Celebration() {
  const c = nav.celebration;
  if (!c) return null;
  return html`<div class="celebrate" onClick=${endCelebration} key=${c.id}><${Confetti} />
    <div class="box" onClick=${(e) => e.stopPropagation()}>
      ${mascotOn() ? html`<${CelebratePet} expr=${c.expr || 'celebrate'} />` : null}
      <h2>${c.title}</h2>${c.text && html`<p class="muted">${c.text}</p>`}
      ${c.pts && gameOn() ? html`<span class="leaves"><${Em} n="hoja" s=${22} />+${c.pts} hojas</span>` : null}
      <div class="btn-row" style="width:100%;margin-top:6px">${c.secondary ? html`<button class="btn ghost" onClick=${() => { endCelebration(); c.secondary.run(); }}>${c.secondary.label}</button>` : null}
        <button class="btn" onClick=${() => { endCelebration(); c.primary && c.primary.run && c.primary.run(); }}>${c.primary ? c.primary.label : 'Genial'}</button></div>
    </div></div>`;
}

/** The companion reacting to something that just happened: pops in above the tab bar for a few seconds */
function CompanionPop() {
  const p = nav.pop;
  if (!p || !mascotOn()) return null;
  const where = nav.sheets.length ? 'top' : nav.stack.length ? 'high' : '';
  return html`<div class=${cx('cpop', where, p.closing && 'out')} key=${p.id} role="status" aria-live="polite">
    <div class="cp-pet"><${LiveMascot} kind=${p.kind} expr=${p.expr} idle=${false} label=${companionName(p.kind)} onTap=${() => setTimeout(() => dismissPop(p.id), 900)} /></div>
    <button class="cp-say" onClick=${() => dismissPop(p.id)}>${p.text}</button>
  </div>`;
}

/** long-press menu: a glass panel next to the pressed element; the page behind blurs a little */
function ContextMenu() {
  const m = nav.menu;
  if (!m) return null;
  const app = document.querySelector('.app');
  const A = app ? app.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
  const W = Math.min(260, A.width - 32), H = m.items.length * 50 + 12;
  const r = m.rect || { x: A.left + 16, y: A.top + 100, w: W, h: 0 };
  const left = Math.max(16, Math.min(A.width - W - 16, r.x - A.left));
  const below = r.y - A.top + r.h + 10;
  const top = below + H < A.height - 90 ? below : Math.max(60, r.y - A.top - H - 10);
  return html`<div class=${cx('cmenu-wrap', m.closing && 'out')} onClick=${closeMenu} onContextMenu=${(e) => e.preventDefault()}>
    <div class="cmenu" role="menu" style=${`left:${left}px;top:${top}px;width:${W}px;transform-origin:${r.x - A.left + r.w / 2 - left}px ${top > r.y - A.top ? 0 : H}px`} onClick=${(e) => e.stopPropagation()}>
      ${m.items.map((it) => html`<button role="menuitem" class=${cx('cm-item', it.danger && 'danger')} onClick=${() => { if (Date.now() - m.at < 450) return; closeMenu(); setTimeout(() => it.run(), 60); }}><span>${it.label}</span><${Icon} n=${it.icon} s=${19} /></button>`)}
    </div>
  </div>`;
}

// the short entrance through the shop doors plays once per session (decided when the data is loaded)
let entrance = false;

function App() {
  useStore(); useNav();
  useEffect(() => { if (S.ready) { applyTheme(); } });
  if (!S.ready) return html`<div class="app" style="display:grid;place-items:center"><div class="skeleton" style="width:60%;height:18px"></div></div>`;
  const m = meta();
  return html`<div class=${cx('app', m.mascot.animations === false && 'no-anim')}>
    ${TABS.filter((t) => nav.visited.has(t.id)).map((t) => {
      const View = TAB_VIEW[t.id];
      const tin = nav.tabIn && nav.tabIn.id === t.id ? (nav.tabIn.dir > 0 ? 'in-r' : 'in-l') : null;
      return html`<div key=${t.id} class=${cx('tab-page', nav.tab !== t.id && 'off', tin)} aria-hidden=${nav.tab !== t.id}><${View} /></div>`;
    })}
    <${TabBar} />
    <${Layers} />
    <${Sheets} />
    <${ContextMenu} />
    <${CompanionPop} />
    <${Celebration} />
    <${Toasts} />
    ${!m.onboarded ? html`<${Onboarding} />`
      : m.mascot.repick ? html`<${Repick} onDone=${() => emit()} />`
      : entrance ? html`<${Entrance} onDone=${() => { entrance = false; emit(); }} />` : null}
  </div>`;
}

// gamification feedback: floating leaves, level-ups and finished challenges
onGame((res) => {
  if (!gameOn()) return;
  if (res.type === 'challenge') {
    const msg = say('challenge', { name: (res.info && res.info.name) || 'reto' });
    setTimeout(() => celebrate({ title: '¡Reto completado!', text: msg.text, pts: res.pts, expr: 'celebrate' }), 350);
    return;
  }
  if (res.levelUp) {
    const msg = say('level', { level: res.levelUp });
    setTimeout(() => celebrate({ title: `¡Nivel ${res.levelUp}!`, text: msg.text + ' Hay algo nuevo en tu rincón.', expr: 'celebrate', primary: { label: 'Ver mi rincón', run: () => import('./ui/nav.js').then((n) => n.push('space')) }, secondary: { label: 'Luego', run: () => {} } }), 350);
    return;
  }
  if (res.pts > 0 && res.type !== 'discover') leafFly(res.pts);
});

// ---------------------------------------------------------------- gestures
// From the left edge on a pushed screen: the screen follows the finger and goes back past a third of the
// width (or with a quick flick). Anywhere else on a tab: a clear sideways swipe moves to the next tab, unless
// it starts on something that scrolls sideways, a row with swipe actions, a field or a slider.
let g = null;
const sideScroller = (el) => { for (let n = el; n && n !== document.body; n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 4) { const ox = getComputedStyle(n).overflowX; if (ox === 'auto' || ox === 'scroll') return true; } } return false; };
const topLayer = () => { const ls = document.querySelectorAll('.layer:not(.out)'); return ls[ls.length - 1] || null; };
window.addEventListener('touchstart', (e) => {
  g = null;
  if (e.touches.length !== 1 || nav.sheets.length || nav.menu || nav.celebration) return;
  const t = e.touches[0];
  const app = document.querySelector('.app'); if (!app) return;
  const A = app.getBoundingClientRect();
  const x = t.clientX - A.left;
  if (nav.stack.length) { if (x < 24) g = { kind: 'back', x0: t.clientX, y0: t.clientY, t0: Date.now(), el: topLayer(), w: A.width, dx: 0 }; return; }
  if (!meta().onboarded || x < 24 || x > A.width - 24) return;
  const tg = e.target;
  if (tg.closest && tg.closest('.sw, input, textarea, select, [role="slider"], .seg, .tabbar, .no-swipe, .bm, canvas')) return;
  if (sideScroller(tg)) return;
  g = { kind: 'tab', x0: t.clientX, y0: t.clientY, t0: Date.now() };
}, { passive: true });
window.addEventListener('touchmove', (e) => {
  if (!g) return;
  const t = e.touches[0];
  const dx = t.clientX - g.x0, dy = t.clientY - g.y0;
  if (g.kind === 'back' && g.el) {
    if (!g.lock) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { g = null; return; } if (dx > 8) g.lock = true; else return; }
    g.dx = Math.max(0, dx);
    g.el.style.animation = 'none'; g.el.style.transition = 'none'; g.el.style.transform = `translateX(${g.dx}px)`;
  } else if (g.kind === 'tab' && Math.abs(dy) > 30 && Math.abs(dy) > Math.abs(dx)) g = null;
}, { passive: true });
window.addEventListener('touchend', (e) => {
  if (!g) return;
  const t = e.changedTouches[0], cur = g; g = null;
  const dx = t.clientX - cur.x0, dy = t.clientY - cur.y0, ms = Math.max(1, Date.now() - cur.t0);
  if (cur.kind === 'back') {
    const el = cur.el; if (!el || !cur.lock) return;
    const leave = cur.dx > cur.w / 3 || (cur.dx > 40 && cur.dx / ms > 0.5);
    el.style.transition = 'transform .24s cubic-bezier(.2, .8, .2, 1)';
    el.style.transform = leave ? 'translateX(100%)' : '';
    if (leave) { haptic('light'); setTimeout(() => back(), 200); }
    else setTimeout(() => { el.style.transition = ''; el.style.animation = ''; }, 260);
    return;
  }
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2 && ms < 700) {
    const next = nextTab(dx < 0 ? 1 : -1);
    if (next) { haptic('light'); go(next); }
  }
}, { passive: true });
window.addEventListener('touchcancel', () => { if (g && g.kind === 'back' && g.el) { g.el.style.transition = 'transform .24s'; g.el.style.transform = ''; } g = null; }, { passive: true });

async function boot() {
  nav.tab = initialTab(); nav.visited.add(nav.tab);
  render(html`<${App} />`, document.getElementById('app'));
  await init();
  entrance = wantsEntrance();
  render(html`<${App} />`, document.getElementById('app'));
  applyTheme();
  // the opening screen (inline in index.html) finishes its ride once the app is ready
  try { window.__rindeSplash && window.__rindeSplash.ready(); } catch (_) {}
  try { refreshNotices(); } catch (e) { console.warn(e); }
  // first open of a new month: did the month before close within the budget? (celebrated once)
  if (meta().onboarded) setTimeout(() => { try { monthClosedCheck(monthStats(shiftMonth(thisMonth(), -1))); } catch (e) { console.warn(e); } }, entrance ? 4200 : 1500);
  emit();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.claude && window.top === window.self) {
    // a new version takes over as soon as it is installed: reload once so the open app shows it
    try {
      const had = !!navigator.serviceWorker.controller;
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      }).catch(() => {});
    } catch (_) {}
  }
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => emit());
boot();
