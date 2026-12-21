// Rinde — MI MES: the date, a personal greeting with your companion, the phrase of the day, what you can cook
// today, how the month's budget is going (this month and the ones before) and four shortcuts. Nothing else.
import { html, useState, useEffect, useRef } from '../h.js';
import { Page, Icon, LiveMascot, Notice } from '../kit.js';
import { push, go, openSheet, nav } from '../nav.js';
import { S, meta, setMeta, all } from '../../core/store.js';
import { money, monthName, monthLabel, dateLong, today, cap, greetingFor, thisMonth, shiftMonth } from '../../core/util.js';
import { monthStats, monthsWithData } from '../../domain/purchases.js';
import { unreadNotices, refreshNotices } from '../../domain/insights.js';
import { cookToday } from '../../domain/kitchen.js';
import { listTotals } from '../../domain/list.js';
import { ING, CAT } from '../../data/catalog.js';
import { MASCOTS } from '../../mascot/art.js';
import { say, mascotOn, messagesOn, dailyPhrase } from '../../mascot/voice.js';
import { play } from '../../core/sound.js';
import { react, reducedMotion } from '../motion.js';
import { QuestionSheet } from './settings.js';

export const emojiForProduct = (p) => (p.ingredient && ING[p.ingredient] ? ING[p.ingredient].emoji : (CAT[p.cat] || CAT.otros).emoji);
// whole euros for the big figure; exact amounts in the tiles
const euros = (v) => `${Math.round(Math.abs(v)).toLocaleString('es-ES')} €`;
const pctText = (x) => `${Math.round(x * 100).toLocaleString('es-ES')} %`;

// re-render every minute and when the app comes back, so the greeting follows the device's clock
function useClock() {
  const [, set] = useState(0);
  useEffect(() => {
    const tick = () => set((x) => x + 1);
    const id = setInterval(tick, 60000);
    const vis = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, []);
}

// ---------------------------------------------------------------- your companion and the phrase of the day
function CompanionPhrase() {
  const m = meta();
  const k = m.mascot.kind;
  const t = today();
  const opened = m.phraseDay === t;
  const [tap, setTap] = useState(null);
  const timer = useRef(null), pet = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!mascotOn()) return null;
  const name = MASCOTS[k].name;
  const reveal = (fromPet) => {
    setMeta({ phraseDay: t });
    play('sparkle');
    if (!fromPet) {
      play('voice', { kind: k, mood: 'joy', delay: 0.15 });
      const el = pet.current && pet.current.querySelector('.lm-in');
      if (el && !reducedMotion()) react(el, 'hop');
    }
  };
  const poke = () => {
    if (!opened) return reveal(true);
    if (!messagesOn()) return;
    setTap(say('tap', { seed: Date.now() }).text);
    clearTimeout(timer.current); timer.current = setTimeout(() => setTap(null), 6500);
  };
  return html`<section class=${'cphrase' + (opened ? ' open' : ' sealed')}>
    <div class="cph-pet" ref=${pet}><${LiveMascot} onTap=${poke} label=${`Hablar con ${name}`} expr=${opened ? 'happy' : 'curious'} pose=${opened ? undefined : 'wave'} /></div>
    ${opened
      ? html`<div class="cph-bubble" role="status" aria-live="polite"><p key=${tap || 'day'} class=${'cph-text' + (tap ? ' is-tap' : '')}>${tap || dailyPhrase(k, t)}</p></div>`
      : html`<button class="cph-bubble" onClick=${() => reveal(false)}><span class="cph-open">Toca para ver tu frase de hoy</span><${Icon} n="right" s=${20} w=${2.4} /></button>`}
  </section>`;
}

// ---------------------------------------------------------------- what you can cook today
function CookTodayButton() {
  const t = cookToday();
  const n = t.ready.length, m = t.near.length;
  const sub = !t.known && !all('purchases').length ? ['Escanea un ticket y te digo qué cocinar']
    : n ? [`${n === 1 ? 'Una receta' : n + ' recetas'} con lo que tienes`, m ? `y ${m} más comprando 1 o 2 cosas` : null]
    : m ? [`${m === 1 ? 'Una receta' : m + ' recetas'} comprando 1 o 2 cosas`] : ['Mira qué te falta para cocinar hoy'];
  return html`<button class="cook-cta press" onClick=${() => push('cook-today')}>
    <span class="cc-ic" aria-hidden="true"><${Icon} n="pot" s=${26} /></span>
    <span class="cc-txt"><b>Hoy puedes cocinar</b>${sub.filter(Boolean).map((x) => html`<small>${x}</small>`)}</span>
    <span class="cc-arrows" aria-hidden="true"><${Icon} n="right" s=${18} w=${3} /><${Icon} n="right" s=${18} w=${3} /><${Icon} n="right" s=${18} w=${3} /></span>
  </button>`;
}

// ---------------------------------------------------------------- the month's budget
// The ring warms up as the month's spending grows (green → amber → orange → red at the limit), and past it a
// second red lap. Every state is also said in words and figures, never by color alone.
const MOODS = {
  good: ['leaf', 'Vas bien'], fast: ['alert', 'Vas un poco rápido'], limit: ['alert', 'Al límite'], over: ['alert', 'Presupuesto superado'],
  closedOk: ['check', 'Dentro del presupuesto'], closedOver: ['alert', 'Por encima del presupuesto'],
};
function moodOf(ms) {
  if (!ms.budget || !ms.spent) return null;
  if (!ms.isCurrent) return ms.pct > 1 ? 'closedOver' : 'closedOk';
  if (ms.pct > 1) return 'over';
  if (ms.pct >= 0.9) return 'limit';
  if (ms.pct > ms.dayOfMonth / ms.daysInMonth + 0.12) return 'fast';
  return 'good';
}
const level = (pct) => (pct > 1 ? 'over' : pct >= 0.9 ? 'limit' : pct >= 0.75 ? 'high' : pct >= 0.5 ? 'mid' : 'low');

// A ring like the activity rings: one lap is the whole budget. Past it, a second, brighter lap shows the
// overspend (capped at one more lap and marked as cut). The ring is drawn exactly: dash = pct of the circle.
function BudgetRing({ ms }) {
  const { budget, spent } = ms;
  const pct = budget ? spent / budget : 0;
  const over = pct > 1;
  const R = 52, C = 2 * Math.PI * R;
  const lap1 = Math.min(1, pct), lap2 = over ? Math.min(1, pct - 1) : 0;
  const pace = ms.isCurrent && !over ? ms.dayOfMonth / ms.daysInMonth : null;
  const said = !budget ? '' : over ? `Has gastado ${money(spent)} de ${money(budget)}: ${money(spent - budget)} por encima, el ${pctText(pct)}.` : `Has gastado ${money(spent)} de ${money(budget)}, el ${pctText(pct)}.`;
  const [shown, setShown] = useState(reducedMotion() ? 1 : 0);
  useEffect(() => { if (reducedMotion()) return; const id = requestAnimationFrame(() => setShown(1)); return () => cancelAnimationFrame(id); }, []);
  const dash = (f) => `${(f * shown * C).toFixed(2)} ${C.toFixed(2)}`;
  const pa = pace != null ? pace * 2 * Math.PI - Math.PI / 2 : 0;
  return html`<div class=${'bring lv-' + level(pct)} role="img" aria-label=${said}>
    <svg viewBox="0 0 128 128" aria-hidden="true">
      <circle class="ring-track" cx="64" cy="64" r=${R} />
      ${pct > 0 ? html`<circle class="ring-fill" cx="64" cy="64" r=${R} stroke-dasharray=${dash(lap1)} transform="rotate(-90 64 64)" />` : null}
      ${lap2 > 0 ? html`<circle class=${'ring-over' + (pct > 2 ? ' cut' : '')} cx="64" cy="64" r=${R} stroke-dasharray=${dash(lap2)} transform="rotate(-90 64 64)" />` : null}
      ${pace != null && pace > 0.02 && pace < 0.98 ? html`<circle class="ring-pace" cx=${64 + R * Math.cos(pa)} cy=${64 + R * Math.sin(pa)} r="3.2" />` : null}
    </svg>
    <div class="ring-mid"><b class="num">${budget ? pctText(pct) : '—'}</b><span>${over ? 'del límite' : 'gastado'}</span></div>
  </div>`;
}

/** counts up to the new figure (whole euros) unless motion is reduced */
function CountUp({ value }) {
  const [v, setV] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reducedMotion() || from.current === value) { setV(value); from.current = value; return; }
    const a = from.current, t0 = performance.now(), D = 700;
    let id = requestAnimationFrame(function step(t) {
      const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
      setV(a + (value - a) * e);
      if (k < 1) id = requestAnimationFrame(step); else from.current = value;
    });
    return () => cancelAnimationFrame(id);
  }, [value]);
  return euros(v);
}

function BudgetPanel() {
  const cur = thisMonth();
  const [m, setM] = useState(cur);
  const ms = monthStats(m);
  const p = meta().profile;
  const months = monthsWithData();
  const lo = months.length && months[0] < cur ? months[0] : cur;
  const { budget, spent } = ms;
  const over = budget && spent > budget;
  const mood = moodOf(ms);
  const name = monthName(m);
  const before = budget && p.budgetAt && m < p.budgetAt.slice(0, 7);
  const n = ms.purchases.length;
  let lead, of;
  if (budget) {
    if (over) { lead = ms.isCurrent ? 'Te has pasado' : 'Te pasaste'; of = `por encima de ${euros(budget)}`; }
    else { lead = ms.isCurrent ? 'Te quedan' : 'Te sobraron'; of = `de ${euros(budget)}`; }
  } else { lead = ms.isCurrent ? 'Llevas gastado' : 'Gastaste'; of = n ? `en ${n === 1 ? 'una compra' : n + ' compras'}` : ''; }
  const days = ms.isCurrent ? ms.daysLeft + 1 : 0;
  let line = null;
  if (!n) line = ms.isCurrent ? `Aún no hay compras en ${name}.` : `No hay compras en ${name}.`;
  else if (budget && ms.isCurrent && !over) {
    const daily = (budget - spent) / Math.max(1, days);
    line = `Llevas el ${pctText(ms.pct)} del presupuesto y ha pasado el ${pctText(ms.dayOfMonth / ms.daysInMonth)} del mes. ${days === 1 ? `Hoy puedes gastar ${money(budget - spent)}.` : `Puedes gastar ${daily >= 10 ? euros(daily) : money(daily)} al día durante ${days} días.`}`;
  }
  else if (budget && ms.isCurrent && over) line = `Llevas ${euros(spent)} de ${euros(budget)}: el ${pctText(ms.pct)} del presupuesto.`;
  else if (budget) line = over ? `Cerraste ${name} con ${euros(spent)}, ${euros(spent - budget)} por encima del presupuesto.` : `Cerraste ${name} con ${euros(spent)}: el ${pctText(ms.pct)} del presupuesto.`;
  // compared with the month before only once a month is closed (half a month against a whole one says nothing)
  const delta = !ms.isCurrent && ms.diff != null && ms.prevSpent > 0 && !ms.coupon && !monthStats(ms.prevMonth).coupon && Math.abs(ms.diff) >= 1 ? ms.diff : null;
  const seeMonth = () => { nav.sub.compraMonth = m; go('compra', 'compras'); };
  return html`<section class=${'bpanel' + (over ? ' is-over' : '')} aria-label="Tu presupuesto del mes">
    <div class="bp-nav">
      <button class="icon-btn flat" aria-label="Mes anterior" disabled=${m <= lo} onClick=${() => setM(shiftMonth(m, -1))}><${Icon} n="back" /></button>
      <h2 class="bp-month">${monthLabel(m)}</h2>
      <button class="icon-btn flat" aria-label="Mes siguiente" disabled=${m >= cur} onClick=${() => setM(shiftMonth(m, 1))}><${Icon} n="right" /></button>
    </div>
    ${mood ? html`<div class="bp-mood"><span class=${'mood ' + mood}><${Icon} n=${MOODS[mood][0]} s=${16} w=${2.4} />${MOODS[mood][1]}</span></div>` : null}
    <div class=${'bp-main' + (budget ? '' : ' solo')}>
      ${budget ? html`<${BudgetRing} key=${m} ms=${ms} />` : null}
      <div class="bp-hero"><span class="bp-lead">${lead}</span><b class="bp-big num"><${CountUp} value=${budget ? Math.abs(budget - spent) : spent} /></b>${of ? html`<span class="bp-of">${of}</span>` : null}</div>
    </div>
    ${budget ? html`<dl class="bp-tiles">
      <div><dt>Presupuesto</dt><dd class="num">${money(budget)}</dd></div>
      <div class=${over ? 'bad' : ''}><dt>Gastado</dt><dd class="num">${money(spent)}</dd>${delta != null ? html`<small class=${delta > 0 ? 'up' : 'down'}>${delta > 0 ? '+' : '−'}${money(Math.abs(delta))} que en ${monthName(ms.prevMonth)}</small>` : null}</div>
    </dl>` : null}
    ${line ? html`<p class="bp-line">${line}</p>` : null}
    ${before ? html`<p class="bp-note"><${Icon} n="info" s=${15} />En ${name} aún no tenías presupuesto: lo comparo con el de ahora.</p>` : null}
    <div class="bp-actions">
      ${!budget ? html`<button class="btn small" onClick=${() => openSheet(QuestionSheet, { q: 'budget' })}><${Icon} n="sparkle" s=${17} />Ponerme un presupuesto</button>` : null}
      ${n ? html`<button class="link" onClick=${seeMonth}>Ver las compras de ${name}</button>` : null}
    </div>
  </section>`;
}

// ---------------------------------------------------------------- shortcuts
function QuickActions() {
  const lt = listTotals();
  const items = [
    ['scan', 'Escanear ticket', () => push('ticket')],
    ['plus', 'Añadir compra', () => push('purchase-edit', {})],
    ['checklist', 'Mi lista', () => go('compra', 'lista'), lt.pending],
    ['calendar', 'Mi menú', () => go('menu')],
  ];
  return html`<nav class="qa" aria-label="Accesos rápidos">${items.map(([ic, l, f, badge], i) => html`<button class=${i === 0 ? 'main' : ''} onClick=${f}><span class="qa-ic"><${Icon} n=${ic} s=${26} />${badge ? html`<span class="badge">${badge}</span>` : null}</span>${l}</button>`)}</nav>`;
}

export function MesTab() {
  useClock();
  const m = meta();
  const nPurch = all('purchases').length;
  useEffect(() => { if (m.onboarded) { try { refreshNotices(); } catch (_) {} } }, [m.onboarded, nPurch]);
  const t = today();
  const unread = unreadNotices();
  const name = (m.profile.name || '').trim();
  return html`<${Page} id="tab-mes" eyebrow=${cap(dateLong(t))} title=${greetingFor(name)} compact="Mi mes"
    right=${html`<button class="icon-btn" aria-label=${unread ? `Avisos, ${unread} sin leer` : 'Avisos'} onClick=${() => push('notices')}><${Icon} n="bell" />${unread ? html`<span class="dot">${unread}</span>` : null}</button>
      <button class="icon-btn" aria-label="Ajustes" onClick=${() => push('settings')}><${Icon} n="sliders" /></button>`}>
    <${CompanionPhrase} />
    <div class="mes-cook"><${CookTodayButton} /></div>
    <${BudgetPanel} />
    <div class="qa-wrap"><${QuickActions} /></div>
    ${S.storage === 'memory' ? html`<div class="pad mt-l"><${Notice} kind="warn" icon="alert">Este navegador no permite guardar datos: se perderán al cerrar.</${Notice}></div>` : null}
  </${Page}>`;
}
