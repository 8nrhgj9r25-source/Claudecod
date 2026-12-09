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
// The bar heats up as the month's spending grows: pastel yellow → yellow-orange → intense orange → red at the
// limit, and past it a bright red extension. Every state is also said in words and figures, never by color alone.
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

function BudgetBar({ ms }) {
  const { budget, spent } = ms;
  const pct = spent / budget;
  const over = pct > 1;
  // where the budget ends, in % of the bar; past 4× the budget the extension is cut (and marked as cut)
  const cut = over && 100 / pct < 25;
  const limitAt = over ? Math.max(25, 100 / pct) : 100;
  const fill = Math.min(1, pct); // of the budget part
  const pace = ms.isCurrent ? ms.dayOfMonth / ms.daysInMonth : null;
  const labelAt = over ? 100 : fill * 100;
  const align = labelAt < 9 ? 'start' : labelAt > 91 ? 'end' : 'mid';
  const label = over ? `+${euros(spent - budget)} · ${pctText(pct)}` : pctText(pct);
  const said = over ? `Has gastado ${money(spent)} de ${money(budget)}: ${money(spent - budget)} por encima, el ${pctText(pct)}.` : `Has gastado ${money(spent)} de ${money(budget)}, el ${pctText(pct)}.`;
  return html`<div class=${'bm lv-' + level(pct)} role="img" aria-label=${said}>
    <div class="bm-labels above" aria-hidden="true"><span class=${'bm-now ' + align} style=${`left:${labelAt}%`}>${label}</span></div>
    <div class="bm-track">
      <div class="bm-main" style=${`width:${limitAt}%`}>
        ${pct > 0 ? html`<i class="bm-fill" style=${`width:${fill * 100}%;background-size:${100 / Math.max(fill, 0.01)}% 100%`}></i>` : null}
        ${pace != null && !over ? html`<span class="bm-pace" style=${`left:${pace * 100}%`}></span>` : null}
      </div>
      ${over ? html`<i class=${'bm-over' + (cut ? ' cut' : '')} style=${`left:calc(${limitAt}% + 3px)`}></i><span class="bm-limit" style=${`left:${limitAt}%`}></span>` : null}
    </div>
    <div class="bm-labels" aria-hidden="true">
      <span style="left:0" class="start">0 €</span>
      ${!over ? html`<span style="left:100%" class="end">${euros(budget)}</span>` : limitAt <= 80 ? html`<span style=${`left:${limitAt}%`} class="mid">${euros(budget)}</span>` : null}
      ${pace != null && !over && pace >= 0.14 && pace <= 0.8 ? html`<span style=${`left:${pace * 100}%`} class="mid pace">hoy</span>` : null}
    </div>
  </div>`;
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
  let lead, big, of;
  if (budget) {
    if (over) { lead = ms.isCurrent ? 'Te has pasado' : 'Te pasaste'; big = euros(spent - budget); of = `por encima de ${euros(budget)}`; }
    else { lead = ms.isCurrent ? 'Te quedan' : 'Te sobraron'; big = euros(budget - spent); of = `de ${euros(budget)}`; }
  } else { lead = ms.isCurrent ? 'Llevas gastado' : 'Gastaste'; big = euros(spent); of = n ? `en ${n === 1 ? 'una compra' : n + ' compras'}` : ''; }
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
    <div class="bp-hero"><span class="bp-lead">${lead}</span><b class="bp-big">${big}</b>${of ? html`<span class="bp-of">${of}</span>` : null}</div>
    ${budget && spent > 0 ? html`<${BudgetBar} ms=${ms} />` : budget ? html`<div class="bm lv-low" aria-hidden="true"><div class="bm-track"><div class="bm-main" style="width:100%"></div></div></div>` : null}
    ${budget ? html`<dl class="bp-tiles">
      <div><dt>Presupuesto</dt><dd>${money(budget)}</dd></div>
      <div><dt>Gastado</dt><dd>${money(spent)}</dd>${delta != null ? html`<small class=${delta > 0 ? 'up' : 'down'}>${delta > 0 ? '+' : '−'}${money(Math.abs(delta))} que en ${monthName(ms.prevMonth)}</small>` : null}</div>
      ${over ? html`<div class="bad"><dt>Exceso</dt><dd>+${money(spent - budget)}</dd></div>` : html`<div><dt>${ms.isCurrent ? 'Te quedan' : 'Sobró'}</dt><dd>${money(budget - spent)}</dd></div>`}
      <div><dt>Consumido</dt><dd>${pctText(ms.pct)}</dd></div>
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
