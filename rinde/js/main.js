// Rinde — app shell.
import { html, render, useState, useEffect, useRef, cx } from './ui/h.js';
import { S, init, subscribe, meta, getVersion } from './core/store.js';
import { nav, useNav, TABS, go, initialTab, back, closeSheet, dismissToast, endCelebration, leafFly, celebrate, emit } from './ui/nav.js';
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
    return html`<div key=${s.key} class=${cx('layer', up && 'rise', s.closing && 'out', s.name === 'cook' && 'cook')} aria-hidden=${!top}>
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
  return html`<div class=${cx('toasts', high && 'high')} aria-live="polite">${nav.toasts.map((t) => html`<div key=${t.id} class=${cx('toast', t.closing && 'out')}>
    <span class="t-text">${t.text}</span>${t.action ? html`<button onClick=${() => { dismissToast(t.id); t.onAction && t.onAction(); }}>${t.action}</button>` : null}</div>`)}</div>`;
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
      return html`<div key=${t.id} class=${cx('tab-page', nav.tab !== t.id && 'off')} aria-hidden=${nav.tab !== t.id}><${View} /></div>`;
    })}
    <${TabBar} />
    <${Layers} />
    <${Sheets} />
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

// swipe from the left edge to go back on pushed screens (iOS-like)
let sx = null;
window.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = nav.stack.length && t.clientX < 24 ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
window.addEventListener('touchend', (e) => { if (!sx) return; const t = e.changedTouches[0]; if (t.clientX - sx.x > 80 && Math.abs(t.clientY - sx.y) < 60) back(); sx = null; }, { passive: true });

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
