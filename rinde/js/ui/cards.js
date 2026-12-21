// Rinde — recipe and challenge cards, plus small charts.
import { html, useState, useRef, cx } from './h.js';
import { Img, Em, Icon, Tag, Ring, longPress } from './kit.js';
import { push, pushExpand, openSheet, toast } from './nav.js';
import { addRecipeMissing } from '../domain/list.js';
import { listReady } from '../actions.js';
import { analyze, imgOf, totalTime, recipeState, whyLine } from '../domain/kitchen.js';
import { TYPE_LABEL } from '../data/recipes.js';
import { countryOf, flagSrc, cuisineName } from '../data/cuisines.js';
import { toggleFav } from '../actions.js';
import { money, monthName, dateShort } from '../core/util.js';
import { leafFly } from './nav.js';

const TYPE_EMOJI = { pasta: 'pasta', legumbres: 'legumbres', carne: 'carne', arroz: 'arroz', huevos: 'huevo', verdura: 'brocoli', sopa: 'olla', guiso: 'olla', ensalada: 'ensalada', 'cena-rapida': 'sandwich', postre: 'tarta', desayuno: 'cafe', snack: 'cuenco', pescado: 'pescado' };
export const typeEmoji = (r) => TYPE_EMOJI[r.type] || 'plato';

export function HaveLine({ a }) {
  if (a.canCook) return html`<span class="have all">Tienes todo</span>`;
  return html`<span class="have some">Tienes ${a.have}/${a.needed}</span>`;
}

/** what a long press on a recipe offers (the same things the recipe screen does) */
export const recipeMenu = (r, servings) => () => {
  const fav = recipeState(r.id).fav;
  return [
    { icon: 'chef', label: 'Ver receta', run: () => push('recipe', { id: r.id, servings }) },
    { icon: fav ? 'heartFill' : 'heart', label: fav ? 'Quitar de favoritas' : 'Guardar en favoritas', run: () => { const f = toggleFav(r.id); if (f) leafFly(1); toast(f ? 'Guardada en favoritas' : 'Quitada de favoritas', { ok: f }); } },
    { icon: 'calendar', label: 'Añadir al menú', run: () => import('./screens/recipe.js').then((m) => openSheet(m.PlanRecipeSheet, { id: r.id, servings })) },
    analyze(r, servings).canCook ? null : { icon: 'basket', label: 'Añadir lo que falta a la lista', run: () => { const res = addRecipeMissing(r.id, servings); listReady(); toast(`${res.added + res.merged} en tu lista de la compra`, { ok: true }); } },
  ];
};
const openRecipe = (r, servings) => (e) => pushExpand('recipe', { id: r.id, servings }, e.currentTarget);

export function RecipeCard({ r, wide, servings, onOpen, flag }) {
  const a = analyze(r, servings);
  const why = whyLine(r, a);
  const fav = recipeState(r.id).fav;
  const c = flag ? countryOf(r) : null;
  return html`<button class=${cx('rcard press', wide && 'wide')} onClick=${onOpen || openRecipe(r, servings)} ...${longPress(recipeMenu(r, servings))}>
    <${Img} src=${imgOf(r)} alt="" fallback=${typeEmoji(r)} vt>
      <span class="icon-btn glass fav" role="button" aria-label=${fav ? 'Quitar de favoritas' : 'Guardar en favoritas'} onClick=${(e) => { e.stopPropagation(); if (toggleFav(r.id)) leafFly(1); }}>
        <${Icon} n=${fav ? 'heartFill' : 'heart'} s=${18} className=${fav ? 'up' : ''} />
      </span>
      ${c ? html`<span class="rc-flag"><img src=${flagSrc(c)} alt="" />${cuisineName(c)}</span>` : null}
    </${Img}>
    <h4>${r.short || r.name}</h4>
    <div class="meta"><span><${Icon} n="clock" s=${14} />${totalTime(r)} min</span><span>${money(a.perServing)}/ración</span></div>
    <span class=${'why ' + why.kind}>${why.kind === 'have' ? html`<${Icon} n="check" s=${14} w=${2.8} />` : null}${why.text}</span>
  </button>`;
}

export function RecipeRow({ r, sub, right, onOpen, done, servings }) {
  const a = analyze(r, servings);
  return html`<button class=${cx('rrow press', done && 'done')} onClick=${onOpen || openRecipe(r, servings)} ...${longPress(recipeMenu(r, servings))}>
    <${Img} src=${imgOf(r)} fallback=${typeEmoji(r)} vt />
    <div style="flex:1;min-width:0"><h4>${r.short || r.name}</h4>
      <div class="meta" style="margin-top:4px">${sub || html`<span>${totalTime(r)} min</span><${HaveLine} a=${a} />`}</div></div>
    ${right}
  </button>`;
}

/** Challenge art: three 3D emoji composed on a tinted card */
export function ChallengeArt({ emoji, size = 1 }) {
  const [a, b, c] = emoji;
  return html`<div class="art" style=${`height:${64 * size}px`}>
    <${Em} n=${a} s=${54 * size} style=${`left:0;top:${6 * size}px;transform:rotate(-8deg)`} />
    <${Em} n=${b} s=${40 * size} style=${`left:${44 * size}px;top:0;transform:rotate(6deg)`} />
    <${Em} n=${c} s=${34 * size} style=${`left:${80 * size}px;top:${26 * size}px;transform:rotate(-4deg)`} />
  </div>`;
}
export function ChallengeCard({ def, state, pr, onOpen }) {
  const active = state && (state.status === 'active' || state.status === 'paused');
  const done = state && state.status === 'completed';
  return html`<button class=${'ch-card press' + (done ? ' done' : '')} onClick=${onOpen}>
    <span class="ch-top"><span class=${'ch-ic tint-' + def.tint}><${Em} n=${def.emoji[0]} s=${22} /></span>${done ? html`<span class="ch-done"><${Icon} n="check" s=${14} w=${2.6} />Conseguido</span>` : html`<span class="ch-pts">+${def.pts} hojas</span>`}</span>
    <h4>${def.name}</h4>
    <p class="ch-goal">${def.goalText}</p>
    ${active ? html`<div class="ch-prog"><div class="meter thin"><i style=${`width:${Math.round(pr.pct * 100)}%`}></i></div><span>${def.budget ? (state.status === 'paused' ? 'En pausa' : 'En curso') : `${pr.value}/${pr.goal}`}</span></div>`
      : html`<span class="ch-days">${def.days} días</span>`}
  </button>`;
}

// ---------------------------------------------------------------- charts
/** Monthly spend columns: one series; current month emphasised; tap shows the value. */
export function MonthBars({ series, selected, onPick, budget }) {
  const [hover, setHover] = useState(null);
  const W = 320, H = 132, pad = { l: 4, r: 4, t: 22, b: 22 };
  const max = Math.max(...series.map((s) => s.spent), budget || 0, 1);
  const n = series.length;
  const slot = (W - pad.l - pad.r) / n;
  const bw = Math.min(24, slot * 0.56);
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const base = H - pad.b;
  const barPath = (x, top) => { const h = base - top; if (h <= 0.5) return ''; const r = Math.min(4, h); return `M${x} ${base} V${top + r} Q${x} ${top} ${x + r} ${top} H${x + bw - r} Q${x + bw} ${top} ${x + bw} ${top + r} V${base} Z`; };
  const show = hover != null ? hover : series.findIndex((s) => s.month === selected);
  return html`<div style="position:relative">
    <svg class="chart" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label="Gasto de los últimos meses">
      <line class="grid" x1="0" x2=${W} y1=${base} y2=${base} />
      ${budget ? html`<line class="ref" x1="0" x2=${W} y1=${y(budget)} y2=${y(budget)} /><text class="reflabel" x=${W - 2} y=${y(budget) - 5} text-anchor="end">Presupuesto ${money(budget)}</text>` : null}
      ${series.map((s, i) => {
        const x = pad.l + slot * i + (slot - bw) / 2;
        const top = y(s.spent);
        const isSel = s.month === selected;
        return html`<g>
          <path d=${barPath(x, top)} class=${cx('bar-mark', isSel && 'sel', !isSel && i === n - 1 && 'cur')} />
          ${i === show && s.spent > 0 ? html`<text class="val" x=${x + bw / 2} y=${top - 6} text-anchor="middle">${money(s.spent).replace(',00', '')}</text>` : null}
          <text class="axis" x=${x + bw / 2} y=${H - 6} text-anchor="middle">${monthName(s.month).slice(0, 3)}</text>
          <rect x=${pad.l + slot * i} y="0" width=${slot} height=${H} fill="transparent" style="cursor:pointer"
            onPointerEnter=${() => setHover(i)} onPointerLeave=${() => setHover(null)} onClick=${() => onPick && onPick(s.month)}>
            <title>${monthName(s.month)}: ${s.has ? money(s.spent) : 'sin compras'}</title></rect>
        </g>`;
      })}
    </svg>
  </div>`;
}

/** Price history of a product: one line (shelf price), end value labelled, tap a point for details */
export function PriceChart({ records, unit }) {
  const pts = records.filter((r) => r.price != null).map((r) => ({ ...r, v: unit && r.unit && r.unit.unit === unit ? r.unit.shelf : r.price }));
  const [sel, setSel] = useState(pts.length - 1);
  if (pts.length < 2) return null;
  const W = 320, H = 150, pad = { l: 8, r: 54, t: 18, b: 24 };
  const vals = pts.map((p) => p.v);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 0.1) { lo -= 0.1; hi += 0.1; }
  const span = hi - lo; lo -= span * 0.25; hi += span * 0.2;
  const t0 = new Date(pts[0].date).getTime(), t1 = new Date(pts[pts.length - 1].date).getTime();
  const x = (d) => pad.l + (W - pad.l - pad.r) * (t1 === t0 ? 0.5 : (new Date(d).getTime() - t0) / (t1 - t0));
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - (v - lo) / (hi - lo));
  let d = '';
  pts.forEach((p, i) => { const px = x(p.date), py = y(p.v); d += i ? ` H${px} V${py}` : `M${px} ${py}`; });
  const area = `${d} V${H - pad.b} H${x(pts[0].date)} Z`;
  const last = pts[pts.length - 1];
  const s = pts[sel] || last;
  const fmt = (v) => money(v) + (unit && unit !== 'ud' ? '/' + unit : '');
  return html`<div style="position:relative">
    <svg class="chart" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label="Evolución del precio">
      <line class="grid" x1=${pad.l} x2=${W - pad.r} y1=${H - pad.b} y2=${H - pad.b} />
      <path class="area" d=${area} /><path class="line" d=${d} />
      ${pts.map((p, i) => html`<circle class="dotm" cx=${x(p.date)} cy=${y(p.v)} r=${i === sel ? 6 : 4.5} />`)}
      <text class="val" x=${x(last.date) + 10} y=${y(last.v) + 4}>${money(last.v)}</text>
      <text class="axis" x=${pad.l} y=${H - 6}>${dateShort(pts[0].date)}</text>
      <text class="axis" x=${W - pad.r} y=${H - 6} text-anchor="end">${dateShort(last.date)}</text>
      ${pts.map((p, i) => html`<rect x=${x(p.date) - 18} y="0" width="36" height=${H} fill="transparent" style="cursor:pointer" onClick=${() => setSel(i)} onPointerEnter=${() => setSel(i)}><title>${dateShort(p.date)} · ${p.store}: ${fmt(p.v)}</title></rect>`)}
    </svg>
    <div class="muted" style="font-size:13px;text-align:center;margin-top:2px"><b style="color:var(--ink)">${fmt(s.v)}</b> · ${dateShort(s.date)} · ${s.store}${s.kind === 'observed' ? ' · anotado por ti' : ''}</div>
  </div>`;
}
export { Ring };
