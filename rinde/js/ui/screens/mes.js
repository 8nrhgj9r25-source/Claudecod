// Rinde — MI MES: a personal greeting, your companion's phrase of the day, how the month is going in one
// sentence, and only the few things worth doing today.
import { html, useState, useEffect, useRef } from '../h.js';
import { Page, Em, Icon, Mascot, SecH, Sheet, Ring, Notice } from '../kit.js';
import { RecipeCard, RecipeRow } from '../cards.js';
import { push, go, openSheet, closeSheet, toast, setSub } from '../nav.js';
import { S, meta, setProfile, setMeta, all } from '../../core/store.js';
import { money, monthName, dateLong, today, daysBetween, cap, greetingFor, parseAmount } from '../../core/util.js';
import { monthStats, lastPurchase, suggestedBudget, importSeed, seedSummary, hasSeed } from '../../domain/purchases.js';
import { homeCards, dismissCard, unreadNotices, refreshNotices } from '../../domain/insights.js';
import { getRecipe, cookableNow } from '../../domain/kitchen.js';
import { useSoonRows, freshnessText } from '../../domain/pantry.js';
import { addProducts, listTotals } from '../../domain/list.js';
import { setMealDone } from '../../actions.js';
import { SLOT_LABEL } from '../../domain/planner.js';
import { ING, CAT } from '../../data/catalog.js';
import { MASCOTS } from '../../mascot/art.js';
import { say, mascotOn, messagesOn, dailyPhrase } from '../../mascot/voice.js';
import { daysLeftOf } from '../../domain/game.js';

export const emojiForProduct = (p) => (p.ingredient && ING[p.ingredient] ? ING[p.ingredient].emoji : (CAT[p.cat] || CAT.otros).emoji);
// whole euros for plain sentences ("Te quedan 69 €"); exact amounts live in Compra
const euros = (v) => `${Math.round(Math.abs(v)).toLocaleString('es-ES')} €`;

function BudgetSheet() {
  const p = meta().profile;
  const sug = suggestedBudget();
  const [v, setV] = useState(p.budget ? String(p.budget).replace('.', ',') : String(sug));
  const save = () => { const n = parseAmount(v); if (n == null || n === undefined || n <= 0) return; setProfile({ budget: n }); closeSheet(); toast('Presupuesto guardado'); };
  return html`<${Sheet} title="¿Cuánto quieres gastar al mes?" foot=${html`${p.budget ? html`<button class="btn ghost" onClick=${() => { setProfile({ budget: null }); closeSheet(); }}>Quitar</button>` : null}<button class="btn" onClick=${save}>Guardar</button>`}>
    <p class="muted" style="margin-bottom:14px">En comida y casa. Con esta cifra te digo cada día si vas bien.</p>
    <label class="field"><span>Euros al mes</span><input class="input" id="budget-input" inputmode="decimal" value=${v} onInput=${(e) => setV(e.currentTarget.value)} /></label>
    <div class="chips wrap" style="padding:12px 0 0">${[sug, 150, 200, 250, 300].filter((x, i, a) => a.indexOf(x) === i).map((x) => html`<button class=${'chip' + (String(x) === v ? ' on' : '')} onClick=${() => setV(String(x))}>${x} €${x === sug ? ' · lo habitual' : ''}</button>`)}</div>
    <p class="faint" style="font-size:12.5px;margin-top:12px">«Lo habitual» sale de lo que has gastado los últimos meses.</p>
  </${Sheet}>`;
}

export function NameSheet() {
  const [v, setV] = useState(meta().profile.name || '');
  const save = () => { setProfile({ name: v.trim().slice(0, 30) }); closeSheet(); toast(v.trim() ? `¡Hola, ${v.trim()}!` : 'Nombre quitado'); };
  return html`<${Sheet} title="¿Cómo te llamas?" foot=${html`<button class="btn block" onClick=${save}>Guardar</button>`}>
    <p class="muted" style="margin-bottom:14px">Así te saludamos cada día. Solo se guarda en tu dispositivo.</p>
    <label class="field"><span>Tu nombre</span><input class="input" id="name-input" autocomplete="given-name" maxlength="30" value=${v} placeholder="Tu nombre" onInput=${(e) => setV(e.currentTarget.value)} onKeyDown=${(e) => { if (e.key === 'Enter') save(); }} /></label>
  </${Sheet}>`;
}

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

// ---------------------------------------------------------------- the companion
/** What the day suggests, in one short line with an action (or nothing) */
function nudge() {
  const ms = monthStats();
  const soon = useSoonRows();
  const ck = cookableNow(30);
  if (soon.length) return { em: 'reloj-arena', text: `Usa pronto: ${soon[0].name.toLowerCase()}`, run: () => go('compra', 'despensa') };
  if (ck.length) return { em: 'olla', text: `Hoy puedes cocinar ${ck.length === 1 ? 'una receta' : ck.length + ' recetas'} sin comprar nada`, run: () => push('collection', { id: 'sin-compras' }) };
  if (!all('purchases').length) return { em: 'camara', text: 'Escanea tu primer ticket y empezamos', run: () => push('ticket') };
  if (ms.budget && ms.remaining > 0 && ms.isCurrent) return { em: 'hucha', text: `Te quedan ${euros(ms.remaining)} este mes`, run: () => go('compra', 'compras') };
  return null;
}

function Companion() {
  const m = meta();
  const k = m.mascot.kind;
  const t = today();
  const opened = m.phraseDay === t;
  const [tap, setTap] = useState(null);
  const [expr, setExpr] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!mascotOn()) return null;
  const name = MASCOTS[k].name;
  const later = (ms, fn) => { clearTimeout(timer.current); timer.current = setTimeout(fn, ms); };
  const reveal = () => { setMeta({ phraseDay: t }); setExpr('celebrate'); later(1800, () => setExpr(null)); };
  const poke = () => {
    if (!opened) return reveal();
    const s = say('tap', { seed: Date.now() });
    setTap(s.text); setExpr(s.expr);
    later(6500, () => { setTap(null); setExpr(null); });
  };
  const n = messagesOn() ? nudge() : null;
  const back = m.prevOpen && daysBetween(m.prevOpen, t) >= 3;
  return html`<section class="companion-wrap"><div class=${'companion' + (opened ? '' : ' is-sealed')}>
    ${!opened ? html`<button class="comp-bubble sealed" onClick=${reveal}>
        <span class="comp-label">${back ? `${name} te echaba de menos` : `${name} tiene algo para ti`}</span>
        <span class="comp-open">Toca para ver tu frase de hoy</span><${Icon} n="right" s=${20} w=${2.4} className="comp-chev" /></button>`
      : html`<div class="comp-bubble" role="status" aria-live="polite">
        <span class="comp-label">${tap ? name : `${name} · tu frase de hoy`}</span>
        <p class=${'comp-phrase' + (tap ? ' is-tap' : '')} key=${tap || 'day'}>${tap || dailyPhrase(k, t)}</p>
      </div>`}
    <button class="comp-pet" aria-label=${`Hablar con ${name}`} onClick=${poke}><${Mascot} expr=${expr || (opened ? 'happy' : 'curious')} pose=${expr === 'celebrate' ? 'cheer' : opened ? 'idle' : 'wave'} /></button>
  </div>
  ${opened && n ? html`<button class="comp-nudge" onClick=${n.run}><${Em} n=${n.em} s=${26} /><span>${n.text}</span><${Icon} n="right" s=${17} /></button>` : null}
  </section>`;
}

// ---------------------------------------------------------------- the month, in one sentence
function MonthHero() {
  const ms = monthStats();
  const lp = lastPurchase();
  const prevCoupon = ms.prevSpent != null ? monthStats(ms.prevMonth).coupon : 0;
  const pace = ms.isCurrent ? ms.dayOfMonth / ms.daysInMonth : 1;
  let mood = null, headline, detail = null, foot = null;
  if (ms.budget) {
    const days = ms.isCurrent ? ms.daysLeft + 1 : 0; // today counts
    if (ms.remaining < 0) { mood = 'over'; headline = html`<span class="hl-lead">Te has pasado </span><b>${euros(-ms.remaining)}</b> <span class="hl-of">de ${euros(ms.budget)} este mes</span>`; }
    else { mood = ms.pct > pace + 0.12 ? 'tight' : 'good'; headline = html`<span class="hl-lead">Te quedan </span><b>${euros(ms.remaining)}</b> <span class="hl-of">de ${euros(ms.budget)} este mes</span>`; }
    foot = [`Gastado ${euros(ms.spent)}`, ms.remaining > 0 && days ? `≈ ${euros(ms.remaining / days)} al día · ${days === 1 ? 'último día' : days + ' días'}` : null];
  } else {
    headline = ms.spent ? html`<span class="hl-lead">Este mes llevas </span><b>${euros(ms.spent)}</b> <span class="hl-of">en ${ms.purchases.length === 1 ? 'una compra' : ms.purchases.length + ' compras'}</span>` : html`<span class="hl-none">Aún no hay compras este mes</span>`;
    detail = !ms.spent && lp ? `La última fue hace ${daysBetween(lp.date, today())} días, en ${lp.store}.` : 'Ponte un presupuesto y te digo cada día si vas bien.';
  }
  const MOOD = { good: ['leaf', 'Vas por buen camino'], tight: ['alert', 'Vas un poco justo'], over: ['alert', 'Por encima del presupuesto'] };
  const compare = ms.diff != null && !prevCoupon && ms.prevSpent > 0 && Math.abs(ms.diff) >= 5
    ? (ms.diff > 0 ? `${euros(ms.diff)} más que en ${monthName(ms.prevMonth)}` : `${euros(-ms.diff)} menos que en ${monthName(ms.prevMonth)}`) : null;
  return html`<section class=${'hero-budget press' + (mood ? ' m-' + mood : '')} onClick=${() => go('compra', 'compras')} role="button" aria-label="Ver tus compras del mes">
    <div class="hb-top"><span class="hb-month">${cap(monthName(ms.month))}</span>${mood ? html`<span class=${'mood ' + mood}><${Icon} n=${MOOD[mood][0]} s=${16} w=${2.4} />${MOOD[mood][1]}</span>` : null}</div>
    <h2 class="hero-line">${headline}</h2>
    ${ms.budget ? html`<div class="pace" aria-hidden="true"><i style=${`width:${Math.min(100, Math.round((ms.pct || 0) * 100))}%`}></i>${ms.isCurrent ? html`<span class="today-mark" style=${`left:${Math.round(pace * 100)}%`}><em>hoy</em></span>` : null}</div>` : null}
    ${foot ? html`<p class="hb-foot">${foot.filter(Boolean).map((x) => html`<span>${x}</span>`)}</p>` : null}
    ${detail ? html`<p class="hero-detail">${detail}</p>` : null}
    ${ms.savings > 0 || compare ? html`<div class="hero-chips">${ms.savings > 0 ? html`<span class="tag sand"><${Em} n="etiqueta" s=${15} />Has ahorrado ${money(ms.savings)} en ofertas</span>` : null}${compare ? html`<span class="tag">${compare}</span>` : null}</div>` : null}
    ${!ms.budget ? html`<button class="btn small dark mt-m" onClick=${(e) => { e.stopPropagation(); openSheet(BudgetSheet); }}><${Icon} n="sparkle" s=${17} />Ponerme un presupuesto</button>` : null}
  </section>`;
}

function QuickActions() {
  const lt = listTotals();
  const items = [
    ['scan', 'Escanear ticket', () => push('ticket')],
    ['plus', 'Añadir compra', () => push('purchase-edit', {})],
    ['checklist', 'Mi lista', () => go('compra', 'lista'), lt.pending],
    ['calendar', 'Mi menú', () => go('menu')],
  ];
  return html`<nav class="qa" aria-label="Acciones rápidas">${items.map(([ic, l, f, badge], i) => html`<button class=${i === 0 ? 'main' : ''} onClick=${f}><span class="qa-ic"><${Icon} n=${ic} s=${26} />${badge ? html`<span class="badge">${badge}</span>` : null}</span>${l}</button>`)}</nav>`;
}

const MEAL_Q = { desayuno: '¿Qué desayunamos?', comida: '¿Qué comemos hoy?', merienda: 'Algo para merendar', cena: '¿Qué cenamos hoy?', manana: 'Ideas para mañana' };

function CardShell({ id, em, title, sub, children, tint, dismiss = true }) {
  return html`<section class=${'card' + (tint ? ' tint-' + tint : '')} style="margin:0 var(--gutter)">
    <div class="insight">${em && html`<span class="em-wrap"><${Em} n=${em} s=${32} /></span>`}<div class="insight-body"><h3>${title}</h3>${sub && html`<p class="sub">${sub}</p>`}</div>
    ${dismiss ? html`<button class="icon-btn flat" style="width:32px;height:32px;margin:-6px -6px 0 0" aria-label="Ocultar hoy" onClick=${() => dismissCard(id)}><${Icon} n="x" s=${16} /></button>` : null}</div>
    ${children}
  </section>`;
}

function Insight({ c }) {
  switch (c.id) {
    case 'start': {
      const seed = seedSummary();
      return html`<section class="card tint-sage" style="margin:0 var(--gutter)">
        <h3>Empieza con un ticket</h3><p class="sub">Con una compra ya sé qué puedes cocinar, qué conviene usar pronto y cuándo sube un precio.</p>
        <div class="btn-row mt-m"><button class="btn" onClick=${() => push('ticket')}><${Icon} n="camera" />Escanear ticket</button><button class="btn ghost" onClick=${() => push('purchase-edit', {})}>Añadir a mano</button></div>
        ${hasSeed() && !meta().seedImported ? html`<button class="btn soft block mt-s" onClick=${() => { importSeed(); toast(`Importadas ${seed.tickets} compras de tu app anterior`); }}>Traer mis compras de Compra mensual (${seed.tickets})</button>` : null}
      </section>`;
    }
    case 'next-purchase': {
      const prods = c.products;
      return html`<${CardShell} id=${c.id} em="cesta" tint="sand" title=${`Prepara la compra de ${monthName(c.month)}`}
        sub=${`${prods.length} cosas que sueles comprar y que seguramente se han acabado.`}>
        <div class="mini-chips">${prods.slice(0, 4).map((p) => html`<span class="mini-chip"><${Em} n=${emojiForProduct(p)} s=${22} />${p.name.length > 20 ? p.name.slice(0, 19) + '…' : p.name}</span>`)}${prods.length > 4 ? html`<span class="mini-chip" style="padding-left:10px">+${prods.length - 4}</span>` : null}</div>
        <div class="btn-row mt-m"><button class="btn" onClick=${() => { const r = addProducts(prods); toast(`${r.added} añadidos a tu lista${r.merged ? `, ${r.merged} ya estaban` : ''}`, { action: 'Ver lista', onAction: () => go('compra', 'lista') }); }}>Añadir a mi lista</button>
          <button class="btn ghost" onClick=${() => go('compra', 'despensa')}>Ver despensa</button></div>
      </${CardShell}>`;
    }
    case 'cook-now': {
      const meal = c.meal;
      return html`<section>
        <${SecH} title=${MEAL_Q[meal] || '¿Qué cocinamos?'} sub=${c.cookable ? `${c.cookable === 1 ? 'Una receta' : c.cookable + ' recetas'} sin comprar nada` : 'Con lo que tienes, te falta poco'} link="Ver más" onLink=${() => go('recetas')} />
        <div class="hscroll">${c.ideas.map((r) => html`<${RecipeCard} r=${r} />`)}</div>
      </section>`;
    }
    case 'purchase-ideas':
      return html`<section>
        <${SecH} title="Ideas con tu última compra" sub=${`Para aprovechar lo que trajiste de ${c.purchase.store}`} />
        <div class="hscroll">${c.ideas.map((r) => html`<${RecipeCard} r=${r} />`)}</div>
      </section>`;
    case 'today': {
      return html`<section>
        <${SecH} title="Hoy comes…" link="Ver semana" onLink=${() => go('menu')} />
        <div class="stack pad">${c.entries.map((e) => {
          const r = e.recipeId && getRecipe(e.recipeId);
          if (!r) return html`<div class="card tight"><b>${SLOT_LABEL[e.slot]}</b> · ${e.text}</div>`;
          return html`<${RecipeRow} r=${r} done=${e.done} servings=${e.servings} sub=${html`<span>${SLOT_LABEL[e.slot]}</span>`}
            onOpen=${() => push('recipe', { id: r.id, servings: e.servings, planned: { date: e.date, slot: e.slot, id: e.id } })}
            right=${html`<span class=${'check' + (e.done ? ' on' : '')} role="checkbox" aria-checked=${e.done} aria-label="Hecho" onClick=${(ev) => { ev.stopPropagation(); setMealDone(e.date, e.slot, e, !e.done); }}><${Icon} n="check" s=${17} w=${3} /></span>`} />`;
        })}</div>
      </section>`;
    }
    case 'use-soon':
      return html`<${CardShell} id=${c.id} em="reloj-arena" tint="terra" title="Úsalo pronto" sub="Para que no se tire nada.">
        <div class="mini-chips">${c.rows.map((r) => html`<span class="mini-chip"><${Em} n=${r.key && ING[r.key] ? ING[r.key].emoji : 'verdura'} s=${22} />${r.name} · <span class="muted">${freshnessText(r).toLowerCase()}</span></span>`)}</div>
        ${c.ideas.length ? html`<div class="hscroll" style="margin:14px calc(-1 * var(--gutter)) -6px">${c.ideas.map((r) => html`<${RecipeCard} r=${r} />`)}</div>` : null}
      </${CardShell}>`;
    case 'prices': {
      const downs = c.mv.downs, ups = c.mv.ups;
      const rows = [...downs.slice(0, 2), ...ups.slice(0, 2)].slice(0, 3);
      const title = downs.length && !ups.length ? `${downs.length === 1 ? 'Un producto' : downs.length + ' productos'} más baratos` : ups.length && !downs.length ? `${ups.length === 1 ? 'Un producto ha subido' : ups.length + ' productos han subido'}` : 'Cambios de precio';
      return html`<${CardShell} id=${c.id} em="etiqueta" title=${title} sub="Comparado con tu compra anterior.">
        <div class="mt-s">${rows.map((p) => {
          const v = p.change.kind === 'unit' ? p.change.diffUnit : p.change.diffPack;
          return html`<button class="li noicon tap" style="padding:10px 0;background:transparent" onClick=${() => push('product', { id: p.id })}>
            <div class="li-main"><div class="li-title" style="font-size:15px">${p.name}</div></div>
            <span class=${'price-move ' + (v < 0 ? 'down' : 'up')}><${Icon} n=${v < 0 ? 'arrowDown' : 'arrowUp'} s=${15} w=${2.4} />${money(Math.abs(v))}${p.change.kind === 'unit' && p.change.unit !== 'ud' ? '/' + p.change.unit : ''} ${v < 0 ? 'menos' : 'más'}</span></button>`;
        })}</div>
        <button class="btn soft block mt-s" onClick=${() => go('compra', 'precios')}>Ver mis precios</button>
      </${CardShell}>`;
    }
    case 'alternative': {
      const a = c.alt;
      return html`<${CardShell} id=${c.id} em="hucha" tint="sand" title=${a.perMonth ? `Puedes ahorrar unos ${money(a.perMonth)} al mes` : `${a.cheap.name} sale más barato`}
        sub=${`Con ${a.cheap.name.toLowerCase()} en vez de ${a.expensive.name.toLowerCase()}. Sale de tus propios tickets.`}>
        <button class="btn soft block mt-m" onClick=${() => go('compra', 'precios')}>Ver la comparación</button>
      </${CardShell}>`;
    }
    case 'pantry-review':
      return html`<${CardShell} id=${c.id} em="portapapeles" title="¿Sigue en tu despensa?" sub=${`${c.count} cosas por confirmar. Te lleva un minuto.`}>
        <button class="btn block mt-m" onClick=${() => push('pantry-review')}>Revisar ahora</button>
      </${CardShell}>`;
    case 'plan-week':
      return html`<${CardShell} id=${c.id} em="calendario" tint="sage" title="¿Organizamos la semana?" sub="Te propongo el menú con lo que ya tienes.">
        <button class="btn block mt-m" onClick=${() => { go('menu'); setSub('menu', { autoplan: Date.now() }); }}><${Icon} n="sparkle" />Proponer menú</button>
      </${CardShell}>`;
    case 'ahorro':
      return html`<${CardShell} id=${c.id} em="hucha" tint="sand" title=${meta().profile.saveMode ? 'Modo ahorro activado' : '¿Quieres gastar menos?'} sub="Recetas baratas, cambios que ahorran e ideas para no tirar nada.">
        <button class="btn soft block mt-m" onClick=${() => push('ahorro')}>${meta().profile.saveMode ? 'Ver mis ideas' : 'Ver cómo ahorrar'}</button>
      </${CardShell}>`;
    case 'budget-tight':
      return html`<${CardShell} id=${c.id} em="cerdito" tint="sand" title="Recta final del mes" sub=${c.stats.remaining > 0 ? `Te quedan ${euros(c.stats.remaining)}. Cocina con lo que tienes y llegas.` : 'Cocina con lo que tienes en casa estos días.'}>
        <button class="btn soft block mt-m" onClick=${() => push('collection', { id: 'sin-compras' })}>Recetas sin comprar nada</button>
      </${CardShell}>`;
    default:
      if (c.kind === 'challenge') {
        const { def, s, pr } = c.ch;
        return html`<button class="card press" style="margin:0 var(--gutter);width:calc(100% - 2*var(--gutter));text-align:left" onClick=${() => push('challenge', { id: def.id })}>
          <div class="insight"><${Ring} pct=${pr.pct} size=${52}>${def.budget ? '' : `${pr.value}/${pr.goal}`}</${Ring}><div class="insight-body"><span class="eyebrow" style="display:inline-flex;align-items:center;gap:4px"><${Icon} n="flameFill" s=${14} />Reto en curso</span><h3 style="margin-top:2px">${def.name}</h3>
          <p class="sub">${s.status === 'paused' ? 'En pausa' : `Quedan ${daysLeftOf(s)} días`}</p></div></div></button>`;
      }
      return null;
  }
}

export function MesTab() {
  useClock();
  const m = meta();
  const nPurch = all('purchases').length;
  useEffect(() => { if (m.onboarded) { try { refreshNotices(); } catch (_) {} } }, [m.onboarded, nPurch]);
  const t = today();
  const cards = homeCards();
  const unread = unreadNotices();
  const name = (m.profile.name || '').trim();
  const storage = S.storage === 'cloud' ? 'Tus datos se guardan en tu cuenta de Claude y en este dispositivo.' : S.storage === 'memory' ? 'Este navegador no permite guardar datos: se perderán al cerrar.' : 'Tus datos se guardan en este dispositivo.';
  return html`<${Page} id="tab-mes" eyebrow=${cap(dateLong(t))} title=${greetingFor(name)} compact="Mi mes"
    sub=${!name ? html`<button class="name-ask" onClick=${() => openSheet(NameSheet)}><${Icon} n="edit" s=${15} />Dime tu nombre</button>` : null}
    right=${html`<button class="icon-btn" aria-label="Avisos" onClick=${() => push('notices')}><${Icon} n="bell" />${unread ? html`<span class="dot">${unread}</span>` : null}</button>
      <button class="icon-btn" aria-label="Ajustes" onClick=${() => push('settings')}><${Icon} n="sliders" /></button>`}>
    <${Companion} />
    <div class="mt-m"><${MonthHero} /></div>
    <div class="qa-wrap"><${QuickActions} /></div>
    <div class="stack" style="gap:22px;margin-top:24px">${cards.slice(0, 6).map((c) => html`<${Insight} c=${c} />`)}</div>
    ${S.storage === 'memory' ? html`<div class="pad mt-l"><${Notice} kind="warn" icon="alert">${storage}</${Notice}></div>` : html`<p class="foot-note">${storage}</p>`}
  </${Page}>`;
}
export { BudgetSheet };
