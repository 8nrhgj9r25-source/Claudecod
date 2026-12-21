// Rinde — PRECIOS: what went up or down since the last purchase, notices worth a look, cheaper swaps and
// supermarket comparisons. Everything comes from the user's own tickets and the prices they note: comparisons
// are made only between the same format (or the same price per kilo or litre), never with third-party prices.
import { html, useState } from '../h.js';
import { Em, EmTile, Icon, Tag, Delta, SecH } from '../kit.js';
import { push, openSheet } from '../nav.js';
import { meta } from '../../core/store.js';
import { money } from '../../core/util.js';
import { ING } from '../../data/catalog.js';
import { priceMovements, cheaperAlternatives, storeComparisons, storeSummary, priceAlerts, products, searchProducts } from '../../domain/products.js';
import { formatLabel, unitLabel } from '../../domain/units.js';
import { emojiForProduct } from './mes.js';
import { NotePriceSheet } from './product.js';
import { TraccePanel } from './tracce.js';

const num = (v) => v.toFixed(2).replace('.', ',');
/** «8,67 €/kg», or a plain price when there is no unit */
export const perUnit = (v, unit) => (unit && unit !== 'pack' && unit !== 'ud' ? `${num(v)} ${unitLabel(unit)}` : money(v));
/** «−18 %», «+3,1 %»: one decimal below 10 % so small moves don't read as zero */
export const pctText = (x) => {
  const a = Math.abs(x * 100);
  return `${x > 0 ? '+' : '−'}${a < 10 ? String(Math.round(a * 10) / 10).replace('.', ',') : Math.round(a)} %`;
};
const moveOf = (c) => (c.kind === 'unit' ? c.diffUnit : c.diffPack);
/** What changed, in the units it was compared in */
export function changeText(c) {
  if (c.kind === 'unit') return `${perUnit(c.from.unit.shelf, c.unit)} → ${perUnit(c.to.unit.shelf, c.unit)}`;
  return `${money(c.from.price)} → ${money(c.to.price)}${formatLabel(c.to.format) ? ' · ' + formatLabel(c.to.format) : ''}`;
}

/** Changes that can't be read as a rise or a drop (other pack size, or a format the ticket didn't say) */
function PriceRow({ p }) {
  const c = p.change;
  const sameUnit = c.kind === 'unit' && c.direction === 'same';
  const line = c.kind === 'different' ? `${money(c.from.price)} → ${money(c.to.price)} · formato distinto o sin confirmar`
    : sameUnit ? `Pagaste ${money(Math.abs(c.diffPack))} ${c.diffPack > 0 ? 'más' : 'menos'}, pero el precio por ${c.unit} es el mismo`
    : changeText(c);
  const v = moveOf(c);
  return html`<button class="li" onClick=${() => push('product', { id: p.id })}>
    <${EmTile} n=${emojiForProduct(p)} s=${24} />
    <div class="li-main"><div class="li-title">${p.name}</div><div class="li-sub">${line}</div></div>
    ${sameUnit ? html`<${Tag}>Igual</${Tag}>` : c.kind === 'different' ? html`<${Tag} kind="warn">Revisar</${Tag}>` : html`<span class=${'price-move ' + (v < 0 ? 'down' : 'up')}><${Icon} n=${v < 0 ? 'arrowDown' : 'arrowUp'} s=${14} w=${2.4} />${money(Math.abs(v))}</span>`}
  </button>`;
}

/**
 * Diverging bars: one row per product, centred on «same price as last time»; left is cheaper, right is
 * more expensive. Length is the % change so a 2 € product and a 10 € product compare fairly. Position, sign
 * and arrow say the direction too, so colour is never the only cue.
 */
function Movers({ ups, downs }) {
  const [all, setAll] = useState(false);
  const rows = [...ups, ...downs].map((p) => ({ p, c: p.change, pct: p.change.pct, d: moveOf(p.change) }));
  const FIRST = 8;
  const shown = (all ? rows : [...rows].sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, FIRST)).sort((a, b) => b.pct - a.pct);
  const max = Math.max(0.05, ...shown.map((r) => Math.abs(r.pct)));
  return html`<div class="pm-chart">
    <div class="pm-axis" aria-hidden="true"><span><${Icon} n="arrowLeft" s=${13} w=${2.4} />Más barato</span><span>Más caro<${Icon} n="arrowRight" s=${13} w=${2.4} /></span></div>
    <ul class="pm-rows" aria-label="Cambio de precio desde la compra anterior">${shown.map((r) => {
      const up = r.pct > 0;
      const bar = html`<i style=${`width:calc((100% - 50px) * ${(Math.abs(r.pct) / max).toFixed(3)})`}></i>`;
      const label = html`<em>${pctText(r.pct)}</em>`;
      return html`<li key=${r.p.id}><button class=${'pm-row ' + (up ? 'up' : 'down')} onClick=${() => push('product', { id: r.p.id })}
        aria-label=${`${r.p.name}: ${changeText(r.c)}, ${up ? 'sube' : 'baja'} ${pctText(r.pct).replace('−', '')}`}>
        <span class="pm-top"><b>${r.p.name}</b><small>${changeText(r.c)}</small></span>
        <span class="pm-plot" aria-hidden="true"><span class="pm-half neg">${up ? null : html`${label}${bar}`}</span><span class="pm-half pos">${up ? html`${bar}${label}` : null}</span></span>
      </button></li>`;
    })}</ul>
    ${rows.length > FIRST ? html`<button class="link pm-more" onClick=${() => setAll(!all)}>${all ? 'Ver solo los mayores cambios' : `Ver los ${rows.length} cambios`}</button>` : null}
  </div>`;
}

const ALERT = {
  rise: { em: 'grafica', cls: 'up', text: (a) => html`<b>${a.p.name}</b> ha subido ${pctText(a.c.pct).replace('+', '')} desde la última vez: ${changeText(a.c)}${a.record ? '. Es lo más caro que lo has pagado.' : '.'}` },
  high: { em: 'grafica', cls: 'up', text: (a) => html`<b>${a.p.name}</b> está al precio más alto de tus ${a.n} compras: ${perUnit(a.v, a.c.kind === 'unit' ? a.c.unit : null)}.` },
  low: { em: 'grafica-baja', cls: 'down', text: (a) => html`<b>${a.p.name}</b> está al precio más bajo de tus ${a.n} compras: ${perUnit(a.v, a.c.kind === 'unit' ? a.c.unit : null)}.` },
  elsewhere: { em: 'tienda', cls: 'store', text: (a) => html`<b>${a.p.name}</b> te sale ${money(a.diff)}${a.unit !== 'pack' ? '/' + a.unit : ''} más barato en ${a.store} que donde lo compraste la última vez.` },
};
function Alerts({ items }) {
  return html`<section class="pad pm-alerts" aria-label="Avisos de precio">
    ${items.map((a) => html`<button class=${'pm-alert ' + ALERT[a.kind].cls} onClick=${() => push('product', { id: a.p.id })}><${Em} n=${ALERT[a.kind].em} s=${30} /><span class="pm-alert-t">${ALERT[a.kind].text(a)}</span><${Icon} n="right" s=${18} className="chev" /></button>`)}
  </section>`;
}

/** Bars from zero on one scale, cheapest highlighted and named, so the gap reads at a glance */
function CmpBars({ rows }) {
  const max = Math.max(...rows.map((r) => r.v));
  const best = Math.min(...rows.map((r) => r.v));
  return html`<div class="cmp-bars">${rows.map((r) => html`<div class=${'cmp-row' + (r.v === best && rows.length > 1 ? ' best' : '')}>
    <span class="cmp-l">${r.label}${r.v === best && rows.length > 1 ? html`<small>más barato</small>` : null}</span><b class="cmp-v">${r.value}</b>
    <span class="cmp-track" aria-hidden="true"><i style=${`width:${Math.max(4, (r.v / max) * 100).toFixed(1)}%`}></i></span>
  </div>`)}</div>`;
}

function StoreCompare() {
  const cmp = storeComparisons();
  const sum = storeSummary();
  const [all, setAll] = useState(false);
  const minSaving = meta().settings.minSaving || 2;
  if (!cmp.length) return html`<div class="card flat"><div class="row-flex" style="align-items:flex-start;gap:12px"><${Em} n="tienda" s=${38} /><div><b>Necesito precios de otro súper</b><p class="muted" style="font-size:14px;margin-top:4px">Aquí se compara con tus tickets de otras tiendas y con los precios que anotes al verlos.</p>
    <button class="btn small soft mt-s" onClick=${() => openSheet(NotePriceSheet, {})}><${Icon} n="edit" s=${18} />Anotar un precio visto</button></div></div></div>`;
  return html`${sum ? html`<p class="pm-sum"><${Em} n="tienda" s=${24} /><span><b>${sum.store}</b> fue el más barato en ${sum.wins} de ${sum.of} productos que has comprado o visto en más de un súper.</span></p>` : null}
    <div class="stack" style="gap:10px">${cmp.slice(0, all ? 99 : 4).map((c) => html`<button class="card tight sc-item" onClick=${() => push('product', { id: c.product.id })}>
      <span class="sc-head"><${EmTile} n=${emojiForProduct(c.product)} s=${22} /><b>${c.product.name}</b>${c.diff >= 0.01 ? html`<${Tag} kind="sand">−${perUnit(c.diff, c.rows[0].unit)}</${Tag}>` : html`<${Tag}>Igual</${Tag}>`}</span>
      <${CmpBars} rows=${c.rows.map((r) => ({ label: html`${r.store}${r.kind === 'observed' ? html` <small>anotado</small>` : null}`, v: r.price, value: perUnit(r.price, r.unit) }))} />
    </button>`)}</div>
    ${cmp.length > 4 ? html`<button class="link mt-s" onClick=${() => setAll(!all)}>${all ? 'Ver menos' : `Ver los ${cmp.length} productos`}</button>` : null}
    <p class="faint" style="font-size:12.5px;margin-top:8px">Solo destacamos ahorros que compensen: por debajo de ${money(minSaving)} por compra no merece la pena desplazarse.</p>`;
}

export function PreciosView() {
  const mv = priceMovements();
  const alts = cheaperAlternatives();
  const alerts = priceAlerts().slice(0, 3);
  const [q, setQ] = useState('');
  const all = products().filter((p) => p.last && p.last.price != null);
  const list = q.trim() ? searchProducts(q, 30) : all.sort((a, b) => b.purchases - a.purchases || a.name.localeCompare(b.name)).slice(0, 40);
  const head = mv.ups.length === 0 && mv.downs.length ? html`Buenas noticias: <b>nada ha subido</b>`
    : mv.ups.length && !mv.downs.length ? html`<b>${mv.ups.length === 1 ? 'Un producto ha subido' : `${mv.ups.length} productos han subido`}</b>`
    : mv.ups.length > mv.downs.length ? html`Suben <b>${mv.ups.length}</b> y bajan ${mv.downs.length}`
    : mv.ups.length || mv.downs.length ? html`Bajan <b>${mv.downs.length}</b> y ${mv.ups.length === 1 ? 'sube 1' : `suben ${mv.ups.length}`}`
    : html`<b>Todo sigue igual</b>`;
  return html`<div class="precios">
    ${alerts.length ? html`<${Alerts} items=${alerts} />` : null}
    <div class="pad" style="margin-bottom:12px"><button class="card tight tint-sand row-flex press" style="width:100%;text-align:left;gap:12px" onClick=${() => push('ahorro')}><${Em} n="hucha" s=${34} /><div style="flex:1"><b>Quiero gastar menos</b><div class="muted" style="font-size:13px">Cambios que ahorran, recetas baratas y temporada</div></div><${Icon} n="right" className="chev" /></button></div>
    ${mv.compared ? html`<div class="pad"><section class="card pm-card">
      <p class="pm-eyebrow">Desde tu compra anterior</p>
      <h2 class="month-line">${head}</h2>
      <div class="move-row">
        <span class="move down"><${Icon} n="arrowDown" s=${18} w=${2.4} /><b>${mv.downs.length}</b> más ${mv.downs.length === 1 ? 'barato' : 'baratos'}</span>
        <span class="move up"><${Icon} n="arrowUp" s=${18} w=${2.4} /><b>${mv.ups.length}</b> más ${mv.ups.length === 1 ? 'caro' : 'caros'}</span>
        <span class="move same"><b>${mv.same.length + mv.formatOnly.length}</b> igual</span>
      </div>
      ${mv.ups.length || mv.downs.length ? html`<${Movers} ups=${mv.ups} downs=${mv.downs} />` : null}
      <p class="faint" style="font-size:12.5px;margin-top:12px">Cada producto, comparado con la vez anterior que lo compraste: mismo formato o mismo precio por kilo o litro. Toca uno para ver su historial.</p>
    </section></div>`
      : html`<div class="pad mt-m"><div class="card flat"><b>Aún no hay comparaciones</b><p class="muted" style="font-size:14px;margin-top:4px">Cuando compres un producto por segunda vez verás aquí si ha subido o bajado, en euros.</p></div></div>`}
    ${mv.formatOnly.length || mv.different.length ? html`<details class="more pad mt-m"><summary>Otros cambios (${mv.formatOnly.length + mv.different.length})</summary>
      ${mv.formatOnly.length ? html`<p class="muted" style="font-size:13.5px;margin:8px 0">Mismo precio por kilo: solo cambió el tamaño del paquete.</p><div class="group">${mv.formatOnly.map((p) => html`<${PriceRow} p=${p} />`)}</div>` : null}
      ${mv.different.length ? html`<p class="muted" style="font-size:13.5px;margin:12px 0 8px">No se pueden comparar del todo (formato distinto o sin confirmar).</p><div class="group">${mv.different.map((p) => html`<${PriceRow} p=${p} />`)}</div>` : null}</details>` : null}
    ${alts.length ? html`<div class="mt-m"><${SecH} title="Cambios que ahorran" sub="Con productos parecidos que ya has comprado" />
      <div class="stack pad" style="gap:10px">${alts.slice(0, 4).map((a) => html`<div class="card tight alt-card"><div class="row-flex" style="gap:12px;align-items:flex-start"><${EmTile} n=${ING[a.ingredient] ? ING[a.ingredient].emoji : 'etiqueta'} />
        <div style="flex:1;min-width:0">${a.perMonth ? html`<b>Ahorra unos ${money(a.perMonth)} al mes</b><br/>` : null}Con <b>${a.cheap.name}</b> en vez de ${a.expensive.name}.</div></div>
        <${CmpBars} rows=${[a.cheap, a.expensive].map((x) => ({ label: x.name, v: x.last.unit.shelf, value: perUnit(x.last.unit.shelf, a.unit) }))} />
        ${a.expensive.last.format && a.expensive.last.format.assumed || a.cheap.last.format && a.cheap.last.format.assumed ? html`<p class="faint" style="font-size:12px;margin-top:6px">Suponiendo formato de 1 l: el ticket no lo indicaba.</p>` : null}</div>`)}</div></div>` : null}
    <div class="mt-m"><${SecH} title="Comparar supermercados" sub="Con tus tickets y tus anotaciones" /><div class="pad"><${StoreCompare} /></div></div>
    <div class="mt-m"><${SecH} title="Precios online" sub="Opcional · con su fuente y su fecha" /><div class="pad"><${TraccePanel} /></div></div>
    <div class="mt-l"><${SecH} title="Todos tus productos" sub=${`${all.length} con historial de precio`} />
      <div class="search"><${Icon} n="search" s=${20} /><input class="input" id="price-search" type="search" placeholder="Buscar producto o marca" value=${q} onInput=${(e) => setQ(e.currentTarget.value)} /></div>
      <div class="group mt-m" style="margin:12px var(--gutter) 0">${list.map((p) => html`<button class="li" onClick=${() => push('product', { id: p.id })}><${EmTile} n=${emojiForProduct(p)} s=${24} />
        <div class="li-main"><div class="li-title">${p.name}</div><div class="li-sub">${p.purchases} ${p.purchases === 1 ? 'compra' : 'compras'} · ${p.last.store}${p.last.unit && p.last.unit.unit !== 'ud' ? ` · ${perUnit(p.last.unit.shelf, p.last.unit.unit)}` : ''}</div></div>
        <div class="li-end"><b>${money(p.last.price)}</b>${p.change && p.change.direction !== 'same' && p.change.kind !== 'different' ? html`<${Delta} v=${moveOf(p.change)} small />` : null}</div></button>`)}</div>
    </div>
  </div>`;
}
