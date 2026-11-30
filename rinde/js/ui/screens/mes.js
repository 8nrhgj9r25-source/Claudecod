// Rinde — MI MES: the month at a glance and what deserves attention today.
import { html, useState, useEffect } from '../h.js';
import { Page, Em, EmTile, Icon, Mascot, Meter, Tag, Delta, CountUp, SecH, Sheet, Ring, Notice } from '../kit.js';
import { RecipeCard, RecipeRow, typeEmoji } from '../cards.js';
import { push, go, openSheet, closeSheet, toast, setSub } from '../nav.js';
import { S, meta, setProfile, put, all } from '../../core/store.js';
import { money, monthName, dateLong, today, daysBetween, cap, greeting, shiftMonth, moneySigned, parseAmount, thisMonth } from '../../core/util.js';
import { monthStats, lastPurchase, suggestedBudget, storeLabel, importSeed, seedSummary } from '../../domain/purchases.js';
import { homeCards, dismissCard, mealNow, unreadNotices, refreshNotices } from '../../domain/insights.js';
import { getRecipe, cookableNow } from '../../domain/kitchen.js';
import { useSoonRows, freshnessText } from '../../domain/pantry.js';
import { addProducts, listTotals } from '../../domain/list.js';
import { setMealDone } from '../../actions.js';
import { SLOT_LABEL } from '../../domain/planner.js';
import { ING, CAT } from '../../data/catalog.js';
import { say, mascotOn, messagesOn } from '../../mascot/voice.js';
import { daysLeftOf } from '../../domain/game.js';

export const emojiForProduct = (p) => (p.ingredient && ING[p.ingredient] ? ING[p.ingredient].emoji : (CAT[p.cat] || CAT.otros).emoji);

function BudgetSheet() {
  const p = meta().profile;
  const sug = suggestedBudget();
  const [v, setV] = useState(p.budget ? String(p.budget).replace('.', ',') : String(sug));
  const save = () => { const n = parseAmount(v); if (n == null || n === undefined || n <= 0) return; setProfile({ budget: n }); closeSheet(); toast('Presupuesto guardado'); };
  return html`<${Sheet} title="Presupuesto mensual" foot=${html`${p.budget ? html`<button class="btn ghost" onClick=${() => { setProfile({ budget: null }); closeSheet(); }}>Quitar</button>` : null}<button class="btn" onClick=${save}>Guardar</button>`}>
    <p class="muted" style="margin-bottom:14px">Cuánto quieres gastar al mes en comida y casa. Te ayuda a ver de un vistazo cómo vas.</p>
    <label class="field"><span>Importe al mes (€)</span><input class="input" id="budget-input" inputmode="decimal" value=${v} onInput=${(e) => setV(e.currentTarget.value)} /></label>
    <div class="chips wrap" style="padding:12px 0 0">${[sug, 150, 200, 250, 300].filter((x, i, a) => a.indexOf(x) === i).map((x) => html`<button class=${'chip' + (String(x) === v ? ' on' : '')} onClick=${() => setV(String(x))}>${x} €${x === sug ? ' · sugerido' : ''}</button>`)}</div>
    <p class="faint" style="font-size:12.5px;margin-top:12px">La sugerencia sale de tus últimos meses (${money(sug)}). No es una meta: cámbialo cuando quieras.</p>
  </${Sheet}>`;
}

function BudgetHero() {
  const ms = monthStats();
  const lp = lastPurchase();
  const prevCoupon = ms.prevSpent != null ? monthStats(ms.prevMonth).coupon : 0;
  const state = ms.pct == null ? '' : ms.pct >= 1 ? 'over' : ms.pct >= 0.85 ? 'warn' : '';
  return html`<section class="hero-budget press" onClick=${() => go('compra', 'compras')} role="button" aria-label="Ver tus compras del mes">
    <div class="row-flex"><div class="label" style="flex:1">Gastado en ${monthName(ms.month)}</div>
      ${ms.budget ? html`<${Tag} kind=${state === 'over' ? 'terra' : state === 'warn' ? 'warn' : 'sage'}>${Math.round(ms.pct * 100)} %</${Tag}>` : html`<button class="link" style="font-size:13.5px;padding:0" onClick=${(e) => { e.stopPropagation(); openSheet(BudgetSheet); }}>Fijar presupuesto</button>`}</div>
    <div class="big-money num"><${CountUp} value=${ms.spent} />${ms.budget ? html`<small>de ${money(ms.budget)}</small>` : null}</div>
    ${ms.budget ? html`<div class="mt-m"><${Meter} pct=${ms.pct} state=${state} /></div>
      <div class="row-flex mt-s" style="font-size:14px"><span class="muted" style="flex:1">${ms.remaining >= 0 ? html`Te quedan <b style="color:var(--ink)">${money(ms.remaining)}</b>` : html`Te has pasado <b class="up">${money(-ms.remaining)}</b>`}</span><span class="faint">${ms.isCurrent ? (ms.daysLeft ? `${ms.daysLeft} días por delante` : 'Último día del mes') : ''}</span></div>` : null}
    <div class="row-flex mt-m" style="flex-wrap:wrap;gap:8px">
      ${ms.diff != null ? html`<${Tag}>vs ${monthName(ms.prevMonth)} <${Delta} v=${ms.diff} small /></${Tag}>` : null}
      ${ms.savings > 0 ? html`<${Tag} kind="sand"><${Em} n="etiqueta" s=${15} />Ofertas ${money(ms.savings)}</${Tag}>` : null}
      ${ms.noPrice ? html`<${Tag} kind="warn">${ms.noPrice} sin precio</${Tag}>` : null}
    </div>
    ${ms.diff != null && prevCoupon > 0 ? html`<p class="faint" style="font-size:12.5px;margin-top:10px">En ${monthName(ms.prevMonth)} un cupón de ${money(prevCoupon)} rebajó la compra: la comparación no es del todo justa.</p>` : null}
    ${!ms.purchases.length && lp ? html`<p class="muted" style="font-size:13.5px;margin-top:10px">Aún no hay compras este mes. La última fue ${daysBetween(lp.date, today())} días atrás en ${lp.store}.</p>` : null}
  </section>`;
}

function Bubble() {
  const [hidden, setHidden] = useState(false);
  if (!mascotOn() || !messagesOn() || hidden) return null;
  const m = meta();
  const t = today();
  if (((m.dismissed || {})[t] || []).includes('bubble')) return null;
  const back = m.prevOpen && daysBetween(m.prevOpen, t) >= 3;
  const ck = cookableNow(3);
  const soon = useSoonRows();
  const ms = monthStats();
  let msg;
  if (back) msg = say('back');
  else if (soon.length) msg = say('useSoon', { name: soon[0].name.toLowerCase(), n: Math.max(1, Math.min(6, ck.length || 3)) });
  else if (ck.length) msg = say('cookNow', { name: (ck[0].short || ck[0].name).toLowerCase() });
  else if (ms.budget && ms.remaining != null && ms.remaining > 0 && ms.pct > 0.7) msg = say('budget', { left: ms.remaining });
  else if (!all('purchases').length) msg = say('empty');
  else msg = say('hello');
  const close = (e) => { e.stopPropagation(); setHidden(true); dismissCard('bubble'); };
  return html`<div class="bubble-row mt-s">
    <${Mascot} expr=${msg.expr} onClick=${() => push('space')} />
    <div class="bubble" role="status" onClick=${() => push('space')}>${msg.text}
      <button class="icon-btn flat x" style="width:28px;height:28px" aria-label="Ocultar mensaje" onClick=${close}><${Icon} n="x" s=${15} /></button></div>
  </div>`;
}

function QuickActions() {
  const lt = listTotals();
  const items = [
    ['camara', 'Escanear ticket', () => push('ticket')],
    ['lapiz', 'Añadir compra', () => push('purchase-edit', {})],
    ['carrito', 'Mi lista', () => go('compra', 'lista'), lt.pending],
    ['calendario', 'Planificar', () => go('menu')],
  ];
  return html`<div class="qa">${items.map(([e, l, f, badge]) => html`<button onClick=${f}><${Em} n=${e} s=${34} />${l}${badge ? html`<span class="badge">${badge}</span>` : null}</button>`)}</div>`;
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
        <h3>Empecemos por tu compra</h3><p class="sub">Con un ticket ya puedo enseñarte en qué gastas, qué cocinar con lo que tienes y cuándo sube un precio.</p>
        <div class="btn-row mt-m"><button class="btn" onClick=${() => push('ticket')}><${Icon} n="camera" />Escanear ticket</button><button class="btn ghost" onClick=${() => push('purchase-edit', {})}>Añadir a mano</button></div>
        ${!meta().seedImported ? html`<button class="btn soft block mt-s" onClick=${() => { importSeed(); toast(`Importadas ${seed.tickets} compras de tu app anterior`); }}>Importar mis compras de Compra mensual (${seed.tickets})</button>` : null}
      </section>`;
    }
    case 'next-purchase': {
      const prods = c.products;
      return html`<${CardShell} id=${c.id} em="cesta" tint="sand" title=${`Prepara la compra de ${monthName(new Date().getDate() >= 25 ? shiftMonth(thisMonth(), 1) : thisMonth())}`}
        sub=${`${c.sinceLast != null ? `Tu última compra fue hace ${c.sinceLast} días. ` : ''}${prods.length} productos que compras a menudo y que probablemente se han acabado.`}>
        <div class="mini-chips">${prods.slice(0, 8).map((p) => html`<span class="mini-chip"><${Em} n=${emojiForProduct(p)} s=${22} />${p.name.length > 22 ? p.name.slice(0, 21) + '…' : p.name}</span>`)}${prods.length > 8 ? html`<span class="mini-chip" style="padding-left:10px">+${prods.length - 8}</span>` : null}</div>
        <div class="btn-row mt-m"><button class="btn" onClick=${() => { const r = addProducts(prods); toast(`${r.added} añadidos a tu lista${r.merged ? `, ${r.merged} ya estaban` : ''}`, { action: 'Ver lista', onAction: () => go('compra', 'lista') }); }}>Añadir ${prods.length} a la lista</button>
          <button class="btn ghost" onClick=${() => go('compra', 'despensa')}>Revisar despensa</button></div>
      </${CardShell}>`;
    }
    case 'cook-now': {
      const meal = c.meal;
      return html`<section>
        <${SecH} title=${MEAL_Q[meal] || '¿Qué cocinamos?'} sub=${c.cookable ? `${c.cookable} ${c.cookable === 1 ? 'receta' : 'recetas'} sin comprar nada` : 'Ideas con lo que tienes: te falta poco'} link="Ver todas" onLink=${() => go('recetas')} />
        <div class="hscroll">${c.ideas.map((r) => html`<${RecipeCard} r=${r} />`)}</div>
      </section>`;
    }
    case 'purchase-ideas':
      return html`<section>
        <${SecH} title="Ideas para tu última compra" sub=${`Recetas que aprovechan lo que compraste en ${c.purchase.store}`} />
        <div class="hscroll">${c.ideas.map((r) => html`<${RecipeCard} r=${r} />`)}</div>
      </section>`;
    case 'today': {
      return html`<section>
        <${SecH} title="Hoy en tu menú" link="Ver semana" onLink=${() => go('menu')} />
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
      return html`<${CardShell} id=${c.id} em="reloj-arena" tint="terra" title="Conviene usarlo pronto" sub="Para que no se tire nada. Sin prisas, solo un aviso.">
        <div class="mini-chips">${c.rows.map((r) => html`<span class="mini-chip"><${Em} n=${r.key && ING[r.key] ? ING[r.key].emoji : 'verdura'} s=${22} />${r.name} · <span class="muted">${freshnessText(r).toLowerCase()}</span></span>`)}</div>
        ${c.ideas.length ? html`<div class="hscroll" style="margin:14px calc(-1 * var(--gutter)) -6px">${c.ideas.map((r) => html`<${RecipeCard} r=${r} />`)}</div>` : null}
      </${CardShell}>`;
    case 'prices': {
      const rows = [...c.mv.downs.slice(0, 2), ...c.mv.ups.slice(0, 2), ...c.mv.formatOnly.slice(0, 1)].slice(0, 4);
      return html`<${CardShell} id=${c.id} em="etiqueta" title="Precios desde tu compra anterior" sub=${`De ${c.mv.compared} productos que repites: ${c.mv.downs.length} han bajado, ${c.mv.ups.length} han subido y ${c.mv.same.length + c.mv.formatOnly.length} siguen igual por kilo o unidad.`}>
        <div class="mt-s">${rows.map((p) => html`<button class="li noicon tap" style="padding:10px 0;background:transparent" onClick=${() => push('product', { id: p.id })}>
          <div class="li-main"><div class="li-title" style="font-size:14.5px">${p.name}</div><div class="li-sub">${p.change.kind === 'unit' && p.change.direction === 'same' ? `Mismo precio por kilo; el paquete cambió de tamaño` : `${money(p.change.from.price)} → ${money(p.change.to.price)}`}</div></div>
          ${p.change.kind === 'unit' && p.change.direction === 'same' ? html`<${Tag}>= €/${p.change.unit}</${Tag}>` : html`<${Delta} v=${p.change.kind === 'unit' ? p.change.diffUnit : p.change.diffPack} unit=${p.change.kind === 'unit' ? p.change.unit : ''} />`}</button>`)}</div>
        <button class="btn soft block mt-s" onClick=${() => go('compra', 'precios')}>Ver todos los precios</button>
      </${CardShell}>`;
    }
    case 'alternative': {
      const a = c.alt;
      return html`<${CardShell} id=${c.id} em="hucha" tint="sand" title=${`${a.cheap.name} sale más barato`}
        sub=${`${money(a.diff)}/${a.unit} menos que ${a.expensive.name}, según tus propios tickets.${a.perMonth ? ` Con lo que sueles comprar, unos ${money(a.perMonth)} al mes.` : ''}`}>
        <button class="btn soft block mt-m" onClick=${() => go('compra', 'precios')}>Comparar</button>
      </${CardShell}>`;
    }
    case 'pantry-review':
      return html`<${CardShell} id=${c.id} em="portapapeles" title="¿Sigue en tu despensa?" sub=${`${c.count} productos que compraste hace tiempo y no sé si quedan. Confirmarlo mejora las recetas que te propongo.`}>
        <button class="btn block mt-m" onClick=${() => push('pantry-review')}>Revisar en un minuto</button>
      </${CardShell}>`;
    case 'plan-week':
      return html`<${CardShell} id=${c.id} em="calendario" tint="sage" title="¿Organizamos la semana?" sub=${c.plannedDays ? `Tienes ${c.plannedDays} ${c.plannedDays === 1 ? 'día planificado' : 'días planificados'}. Te propongo el resto con lo que ya tienes.` : 'Te propongo un menú con lo que ya tienes, empezando por lo más fresco.'}>
        <button class="btn block mt-m" onClick=${() => { go('menu'); setSub('menu', { autoplan: Date.now() }); }}><${Icon} n="sparkle" />Proponer menú</button>
      </${CardShell}>`;
    case 'ahorro':
      return html`<${CardShell} id=${c.id} em="hucha" tint="sand" title=${meta().profile.saveMode ? 'Modo ahorro activado' : '¿Quieres gastar menos?'} sub="Recetas baratas y de temporada, cambios que ahorran según tus tickets e ideas para no tirar nada.">
        <button class="btn soft block mt-m" onClick=${() => push('ahorro')}>${meta().profile.saveMode ? 'Ver ideas de ahorro' : 'Ver cómo ahorrar'}</button>
      </${CardShell}>`;
    case 'budget-tight':
      return html`<${CardShell} id=${c.id} em="cerdito" tint="sand" title="Recta final del presupuesto" sub=${`Llevas el ${Math.round(c.stats.pct * 100)} % del mes. Las recetas sin compras extra te ayudan a llegar sin agobios.`}>
        <button class="btn soft block mt-m" onClick=${() => push('collection', { id: 'sin-compras' })}>Recetas sin comprar nada</button>
      </${CardShell}>`;
    default:
      if (c.kind === 'challenge') {
        const { def, s, pr } = c.ch;
        return html`<button class="card press" style="margin:0 var(--gutter);width:calc(100% - 2*var(--gutter));text-align:left" onClick=${() => push('challenge', { id: def.id })}>
          <div class="insight"><${Ring} pct=${pr.pct} size=${52}>${pr.value}/${pr.goal}</${Ring}><div class="insight-body"><span class="eyebrow">Reto en curso</span><h3 style="margin-top:2px">${def.name}</h3>
          <p class="sub">${s.status === 'paused' ? 'En pausa' : `Quedan ${daysLeftOf(s)} días · ${def.unit}`}</p></div></div></button>`;
      }
      return null;
  }
}

export function MesTab() {
  const m = meta();
  const nPurch = all('purchases').length;
  useEffect(() => { if (m.onboarded) { try { refreshNotices(); } catch (_) {} } }, [m.onboarded, nPurch]);
  const t = today();
  const cards = homeCards();
  const unread = unreadNotices();
  const storage = S.storage === 'cloud' ? 'Tus datos se guardan en tu cuenta de Claude y en este dispositivo.' : S.storage === 'memory' ? 'Este navegador no permite guardar datos: se perderán al cerrar.' : 'Tus datos se guardan en este dispositivo.';
  return html`<${Page} id="tab-mes" eyebrow=${cap(dateLong(t))} title=${greeting()} compact="Mi mes"
    right=${html`<button class="icon-btn" aria-label="Avisos" onClick=${() => push('notices')}><${Icon} n="bell" />${unread ? html`<span class="dot">${unread}</span>` : null}</button>
      <button class="icon-btn" aria-label="Ajustes" onClick=${() => push('settings')}><${Icon} n="gear" /></button>`}>
    <${Bubble} />
    <div class="mt-m"><${BudgetHero} /></div>
    <div class="mt-m"><${QuickActions} /></div>
    <div class="stack" style="gap:22px;margin-top:24px">${cards.slice(0, 7).map((c) => html`<${Insight} c=${c} />`)}</div>
    ${S.storage === 'memory' ? html`<div class="pad mt-l"><${Notice} kind="warn" icon="alert">${storage}</${Notice}></div>` : html`<p class="foot-note">${storage}</p>`}
  </${Page}>`;
}
export { BudgetSheet };
