// Rinde — COMPRA: shopping list, pantry, purchase history and prices.
import { html, useState, useRef, useMemo, useEffect } from '../h.js';
import { Page, Em, EmTile, Icon, Seg, Tag, Delta, SecH, Sheet, Actions, Empty, Notice, Stepper, StoreBadge, Confirm, Meter, CountUp } from '../kit.js';
import { MonthBars } from '../cards.js';
import { push, go, openSheet, closeSheet, toast, nav, setSub } from '../nav.js';
import { S, meta, setSettings, all } from '../../core/store.js';
import { money, monthLabel, monthName, shiftMonth, thisMonth, dateShort, dateMed, relDays, norm, today, startOfWeek, addDays, plural, round2 } from '../../core/util.js';
import { CAT, CATEGORIES, ING, INGREDIENTS, guessCategory, storeColor } from '../../data/catalog.js';
import { listRows, listTotals, addToList, toggle, updateItem, removeItem, clearChecked, uncheckAll, restore, addFree, addMenuMissing, addProducts, SOURCE_LABEL, inList } from '../../domain/list.js';
import { pantryRows, confirmHave, markLow, markOut, toggleFrozen, removeItem as removePantry, addManual, freshnessText, STATE_LABEL, STORAGE_OF } from '../../domain/pantry.js';
import { monthStats, spendSeries, drafts, storeLabel, sourceLabel } from '../../domain/purchases.js';
import { priceMovements, cheaperAlternatives, storeComparisons, products, searchProducts } from '../../domain/products.js';
import { missingFor } from '../../domain/planner.js';
import { likelyOut } from '../../domain/insights.js';
import { qtyLabel, formatLabel, unitLabel } from '../../domain/units.js';
import { listReady } from '../../actions.js';
import { haptic } from '../../core/platform.js';
import { emojiForProduct } from './mes.js';
import { NotePriceSheet } from './product.js';

const emojiOfItem = (it) => (it.key && ING[it.key] ? ING[it.key].emoji : (CAT[it.cat] || CAT.otros).emoji);

// ================================================================== LISTA
function AddBar() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const sugg = useMemo(() => {
    if (!q.trim()) return [];
    const nq = norm(q);
    const prods = searchProducts(q, 5).map((p) => ({ kind: 'p', p }));
    const ings = INGREDIENTS.filter((i) => norm(i.name).includes(nq) && !prods.some((x) => x.p.ingredient === i.key)).slice(0, 3).map((i) => ({ kind: 'i', i }));
    return [...prods, ...ings].slice(0, 6);
  }, [q]);
  const done = (r) => { setQ(''); setOpen(false); if (r) toast(r.merged ? 'Ya estaba en la lista: cantidad actualizada' : 'Añadido a la lista'); listReady(); ref.current && ref.current.focus(); };
  const pickP = (p) => done(addProducts([p], 'manual'));
  const pickI = (i) => done(addToList([{ name: i.name, key: i.key, source: { type: 'manual', label: 'Añadido por ti' } }]));
  const free = () => { const v = q.trim(); if (!v) return; done(addFree(v)); };
  return html`<div class="add-row">
    <input class="input" id="list-add" ref=${ref} placeholder="Añadir a la lista…" value=${q} autocomplete="off" enterkeyhint="done"
      onInput=${(e) => { setQ(e.currentTarget.value); setOpen(true); }} onFocus=${() => setOpen(true)} onBlur=${() => setTimeout(() => setOpen(false), 180)}
      onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); sugg[0] && norm(sugg[0].kind === 'p' ? sugg[0].p.name : sugg[0].i.name) === norm(q) ? (sugg[0].kind === 'p' ? pickP(sugg[0].p) : pickI(sugg[0].i)) : free(); } }} />
    <button class="btn" style="width:50px;padding:0" aria-label="Añadir" onClick=${free}><${Icon} n="plus" /></button>
    ${open && q.trim() ? html`<div class="suggest">
      ${sugg.map((s) => s.kind === 'p' ? html`<button onMouseDown=${(e) => e.preventDefault()} onClick=${() => pickP(s.p)}><${Em} n=${emojiForProduct(s.p)} s=${26} /><span style="flex:1"><b>${s.p.name}</b><br/><small class="muted">${s.p.last && s.p.last.price != null ? `Último: ${money(s.p.last.price)} en ${s.p.last.store}` : 'Comprado antes'}</small></span></button>`
        : html`<button onMouseDown=${(e) => e.preventDefault()} onClick=${() => pickI(s.i)}><${Em} n=${s.i.emoji} s=${26} /><span style="flex:1"><b>${s.i.name}</b><br/><small class="muted">${CAT[s.i.cat].short}</small></span></button>`)}
      <button onMouseDown=${(e) => e.preventDefault()} onClick=${free}><span class="em-tile" style="width:26px;height:26px"><${Icon} n="plus" s=${16} /></span><span>Añadir «${q.trim()}»</span></button>
    </div>` : null}
  </div>`;
}

function ListItemSheet({ id }) {
  const it = S.list[id];
  const [qty, setQty] = useState(it && it.qty != null ? it.qty : 1);
  const [unit, setUnit] = useState(it && it.unit ? it.unit : 'ud');
  const [note, setNote] = useState(it ? it.note || '' : '');
  const [cat, setCat] = useState(it ? it.cat : 'otros');
  if (!it) return null;
  const save = () => { updateItem(id, { qty: unit ? Number(qty) || null : null, unit, note, cat }); closeSheet(); };
  return html`<${Sheet} title=${it.name} icon=${html`<${EmTile} n=${emojiOfItem(it)} />`} foot=${html`<button class="btn danger" onClick=${() => { const old = removeItem(id); closeSheet(); toast('Quitado de la lista', { action: 'Deshacer', onAction: () => restore([old]) }); }}><${Icon} n="trash" s=${18} /></button><button class="btn" onClick=${save}>Guardar</button>`}>
    <div class="stack">
      <div class="row-flex"><b style="flex:1">Cantidad</b><${Stepper} value=${Number(qty) || 1} min=${unit === 'g' || unit === 'ml' ? 50 : 1} max=${unit === 'g' || unit === 'ml' ? 5000 : 99} step=${unit === 'g' || unit === 'ml' ? 50 : 1} onChange=${setQty} label=${(v) => qtyLabel(v, unit) || String(v)} /></div>
      <div class="chips wrap" style="padding:0">${[['ud', 'Unidades'], ['g', 'Gramos'], ['ml', 'Mililitros']].map(([u, l]) => html`<button class=${'chip' + (unit === u ? ' on' : '')} onClick=${() => { setUnit(u); setQty(u === 'ud' ? 1 : 500); }}>${l}</button>`)}</div>
      <label class="field"><span>Nota</span><input class="input" id="li-note" value=${note} placeholder="Marca, tamaño, «el de oferta»…" onInput=${(e) => setNote(e.currentTarget.value)} /></label>
      <label class="field"><span>Sección</span><select class="select" id="li-cat" value=${cat} onChange=${(e) => setCat(e.currentTarget.value)}>${CATEGORIES.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select></label>
      ${it.sources && it.sources.length ? html`<div><p class="faint" style="font-size:13px;margin-bottom:6px">Por qué está en la lista</p><div class="tags">${it.sources.map((s) => html`<${Tag} kind="sage">${SOURCE_LABEL[s.type] || s.type}${s.label && s.type !== 'manual' ? ': ' + s.label : ''}</${Tag}>`)}</div></div>` : null}
      ${it.est ? null : null}
    </div>
  </${Sheet}>`;
}

function AisleSheet() {
  const [order, setOrder] = useState(meta().settings.aisles.slice());
  const move = (i, d) => { const o = order.slice(); const j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; setOrder(o); };
  return html`<${Sheet} title="Orden de los pasillos" foot=${html`<button class="btn" onClick=${() => { setSettings({ aisles: order }); closeSheet(); toast('Orden guardado'); }}>Guardar orden</button>`}>
    <p class="muted" style="margin-bottom:10px;font-size:14px">Ordena las secciones como recorres tu supermercado. La lista y el modo compra seguirán este orden.</p>
    <div class="group">${order.map((c, i) => html`<div class="li"><${EmTile} n=${CAT[c].emoji} s=${24} /><div class="li-main li-title">${CAT[c].name}</div>
      <button class="icon-btn flat" aria-label="Subir" disabled=${i === 0} onClick=${() => move(i, -1)}><${Icon} n="up" /></button><button class="icon-btn flat" aria-label="Bajar" disabled=${i === order.length - 1} onClick=${() => move(i, 1)}><${Icon} n="down" /></button></div>`)}</div>
  </${Sheet}>`;
}

function ListRow({ it }) {
  const [pop, setPop] = useState(false);
  const srcs = (it.sources || []).filter((s) => s.type !== 'manual');
  return html`<div class=${'list-row' + (it.checked ? ' done' : '')}>
    <button class=${'check' + (it.checked ? ' on' : '') + (pop ? ' pop' : '')} role="checkbox" aria-checked=${it.checked} aria-label=${'Marcar ' + it.name}
      onClick=${() => { setPop(true); setTimeout(() => setPop(false), 400); if (!it.checked) haptic(); toggle(it.id); }}><${Icon} n="check" s=${17} w=${3} /></button>
    <${EmTile} n=${emojiOfItem(it)} s=${24} />
    <button class="li-main" style="text-align:left" onClick=${() => openSheet(ListItemSheet, { id: it.id })}>
      <div class="li-title">${it.name}${it.qty != null ? html` <span class="muted" style="font-weight:500">· ${qtyLabel(it.qty, it.unit === 'ud' ? 'ud' : it.unit) || it.qty}</span>` : null}</div>
      ${it.note || srcs.length ? html`<div class="li-sub">${it.note}${it.note && srcs.length ? ' · ' : ''}${srcs.slice(0, 2).map((s) => (s.type === 'recipe' || s.type === 'menu' ? s.label : SOURCE_LABEL[s.type])).join(', ')}</div>` : null}
    </button>
    ${it.est ? html`<div class="li-end"><b style="font-size:14px">${money(it.est.price)}</b><small>${it.est.kind === 'historical' ? 'tu precio' : 'aprox.'}</small></div>` : null}
  </div>`;
}

function ListaView() {
  const rows = listRows();
  const lt = listTotals();
  const out = likelyOut().filter((p) => !inList(p.id));
  const ws = startOfWeek(today());
  const menuMissing = missingFor(today(), addDays(ws, 6)).filter((m) => !inList(m.key));
  const [showDone, setShowDone] = useState(false);
  const pending = rows.filter((r) => !r.checked);
  const checked = rows.filter((r) => r.checked);
  const groups = [];
  for (const r of pending) { const g = groups[groups.length - 1]; if (g && g.cat === r.cat) g.items.push(r); else groups.push({ cat: r.cat, items: [r] }); }
  return html`<div>
    <${AddBar} />
    ${lt.count ? html`<div class="pad mt-m"><div class="card tight row-flex" style="gap:12px">
      <div style="flex:1;padding-left:4px"><b style="font-size:16px">${plural(lt.pending, 'producto', 'productos')}</b><div class="muted" style="font-size:13px">${lt.estN ? `Unos ${money(lt.est)} estimados · ${lt.estN} de ${lt.count} con precio` : 'Sin precios conocidos todavía'}</div></div>
      <button class="btn small" onClick=${() => push('shopping')} disabled=${!lt.pending}><${Icon} n="cart" s=${18} />Ir a comprar</button>
    </div></div>` : null}
    ${menuMissing.length ? html`<div class="pad mt-m"><div class="card tight tint-sage row-flex" style="gap:12px"><${Em} n="calendario" s=${34} />
      <div style="flex:1"><b>Faltan ${menuMissing.length} cosas para tu menú</b><div class="muted" style="font-size:13px">${menuMissing.slice(0, 3).map((m) => m.name.toLowerCase()).join(', ')}${menuMissing.length > 3 ? '…' : ''}</div></div>
      <button class="btn tiny" onClick=${() => { const r = addMenuMissing(menuMissing); toast(`${r.added + r.merged} ingredientes del menú en la lista`); listReady(); }}>Añadir</button></div></div>` : null}
    ${out.length ? html`<div class="mt-m"><div class="g-title" style="padding-top:4px">Se te pueden haber acabado</div>
      <div class="chips">${out.slice(0, 14).map((p) => html`<button class="chip" onClick=${() => { addProducts([p]); toast(`${p.name} añadido`); listReady(); }}><${Em} n=${emojiForProduct(p)} s=${22} />${p.name.length > 24 ? p.name.slice(0, 23) + '…' : p.name}<${Icon} n="plus" s=${15} /></button>`)}</div>
      ${out.length > 3 ? html`<div class="pad" style="margin-top:4px"><button class="link" onClick=${() => { const r = addProducts(out); toast(`${r.added} añadidos a la lista`); listReady(); }}>Añadir los ${out.length}</button></div>` : null}</div>` : null}
    ${!lt.count ? html`<${Empty} expr="curious" title="Tu lista está vacía" text="Añade lo que necesitas, o deja que la lista se llene sola con tus habituales y lo que falta del menú.">
        ${out.length ? html`<button class="btn" onClick=${() => { addProducts(out); listReady(); }}>Añadir habituales (${out.length})</button>` : null}
        <button class="btn ghost" onClick=${() => go('menu')}>Planificar menú</button></${Empty}>` : null}
    ${groups.map((g) => html`<div><div class="g-title"><${Em} n=${CAT[g.cat] ? CAT[g.cat].emoji : 'bolsas'} s=${20} />${(CAT[g.cat] || CAT.otros).name}<span class="count">${g.items.length}</span></div>
      <div class="group" style="margin:0 var(--gutter)">${g.items.map((it) => html`<${ListRow} key=${it.id} it=${it} />`)}</div></div>`)}
    ${checked.length ? html`<div class="mt-m"><div class="g-title"><button class="row-flex" style="gap:6px;font:inherit;color:inherit;letter-spacing:inherit;text-transform:inherit" onClick=${() => setShowDone(!showDone)}><${Icon} n=${showDone ? 'down' : 'right'} s=${16} />En el carro · ${checked.length}</button>
      <button class="link count" style="font-size:13px;padding:0" onClick=${() => { const gone = clearChecked(); toast(`${gone.length} quitados de la lista`, { action: 'Deshacer', onAction: () => restore(gone) }); }}>Quitar comprados</button></div>
      ${showDone ? html`<div class="group" style="margin:0 var(--gutter)">${checked.map((it) => html`<${ListRow} key=${it.id} it=${it} />`)}</div>` : null}</div>` : null}
    ${lt.count ? html`<div class="pad mt-l row-flex" style="justify-content:center;gap:16px">
      <button class="link" onClick=${() => openSheet(AisleSheet)}>Orden de pasillos</button>
      ${checked.length ? html`<button class="link" onClick=${uncheckAll}>Desmarcar todo</button>` : null}
      <button class="link up" onClick=${() => openSheet(Confirm, { title: '¿Vaciar la lista?', text: 'Se quitarán todos los productos. Puedes deshacerlo justo después.', confirm: 'Vaciar', danger: true, onConfirm: () => { const old = all('list'); old.forEach((i) => removeItem(i.id)); toast('Lista vaciada', { action: 'Deshacer', onAction: () => restore(old) }); } })}>Vaciar</button>
    </div>` : null}
    ${lt.estN ? html`<p class="foot-note">Los precios son estimaciones: «tu precio» viene de tus tickets y «aprox.» de precios orientativos de supermercado.</p>` : null}
  </div>`;
}

// ================================================================== DESPENSA
function PantryItemSheet({ id }) {
  const r = pantryRows().find((x) => x.id === id);
  if (!r) return null;
  const emoji = r.key && ING[r.key] ? ING[r.key].emoji : (CAT[r.cat] || CAT.otros).emoji;
  return html`<${Sheet} title=${r.name} icon=${html`<${EmTile} n=${emoji} />`}>
    <p class="muted" style="margin:-4px 0 12px;font-size:14px">${freshnessText(r)}${r.boughtAt ? ` · comprado el ${dateMed(r.boughtAt)}` : ''}${r.confidence === 'estimated' ? '. Lo deduzco de tu compra: confírmalo si quieres.' : ''}</p>
    <${Actions} items=${[
      { em: 'check', label: 'Lo tengo', sub: 'Confirmar que sigue en casa', run: () => { confirmHave(id); toast('Confirmado'); } },
      { em: 'reloj-arena', label: 'Queda poco', sub: 'Lo tendré en cuenta para la próxima compra', run: () => markLow(id) },
      { em: 'reciclar', label: 'Se acabó', sub: 'Lo quito de tu despensa', run: () => { markOut(id); toast(`${r.name}: se acabó`, { action: 'Añadir a la lista', onAction: () => { addToList([{ name: r.name, productId: r.productId, key: r.key, cat: r.cat, source: { type: 'pantry', label: 'Se acabó' } }]); toast('Añadido a la lista'); } }); } },
      { em: 'copo', label: r.frozen ? 'Sacado del congelador' : 'Lo he congelado', sub: r.frozen ? 'Vuelve a contar como fresco' : 'Aguanta mucho más', run: () => toggleFrozen(id) },
      r.key ? { em: 'libro', label: 'Recetas con esto', run: () => push('collection', { id: 'ing:' + r.key }) } : null,
      { icon: 'trash', label: 'Eliminar de la despensa', danger: true, run: () => removePantry(id) },
    ]} />
  </${Sheet}>`;
}
function AddPantrySheet() {
  const [name, setName] = useState('');
  const [frozen, setFrozen] = useState(false);
  const cat = guessCategory(name);
  const save = () => { if (!name.trim()) return; addManual({ name: name.trim(), cat, frozen }); closeSheet(); toast('Añadido a tu despensa'); };
  return html`<${Sheet} title="Añadir a la despensa" foot=${html`<button class="btn" onClick=${save} disabled=${!name.trim()}>Añadir</button>`}>
    <div class="stack"><label class="field"><span>Producto</span><input class="input" id="pa-name" value=${name} placeholder="Por ejemplo: calabacín" onInput=${(e) => setName(e.currentTarget.value)} /></label>
      ${name.trim() ? html`<p class="muted" style="font-size:13.5px">Sección: ${CAT[cat].name}</p>` : null}
      <label class="row-flex"><span style="flex:1;font-weight:600">Está en el congelador</span><button class=${'switch' + (frozen ? ' on' : '')} role="switch" aria-checked=${frozen} onClick=${() => setFrozen(!frozen)}></button></label></div>
  </${Sheet}>`;
}
const PANTRY_FILTERS = [['all', 'Todo'], ['soon', 'Usar pronto'], ['nevera', 'Nevera'], ['congelador', 'Congelador'], ['despensa', 'Despensa'], ['check', 'Por confirmar']];
const LOC_LABEL = { nevera: ['Nevera', 'fridge'], congelador: ['Congelador', 'snow'], despensa: ['Despensa', 'box'] };
function DespensaView() {
  const [f, setF] = useState('all');
  const rows = pantryRows().filter((r) => r.state !== 'out');
  const outRows = pantryRows().filter((r) => r.state === 'out');
  const counts = { ok: 0, soon: 0, 'maybe-out': 0, low: 0 };
  rows.forEach((r) => counts[r.state]++);
  let view = rows;
  if (f === 'soon') view = rows.filter((r) => r.state === 'soon' || r.state === 'low');
  else if (f === 'check') view = rows.filter((r) => r.state === 'maybe-out');
  else if (f !== 'all') view = rows.filter((r) => STORAGE_OF(r) === f);
  const soon = view.filter((r) => r.state === 'soon');
  const rest = view.filter((r) => r.state !== 'soon');
  const byLoc = ['nevera', 'congelador', 'despensa'].map((loc) => ({ loc, items: rest.filter((r) => STORAGE_OF(r) === loc) })).filter((g) => g.items.length);
  const Row = ({ r }) => html`<button class="li" onClick=${() => openSheet(PantryItemSheet, { id: r.id })}>
    <${EmTile} n=${r.key && ING[r.key] ? ING[r.key].emoji : (CAT[r.cat] || CAT.otros).emoji} s=${24} />
    <div class="li-main"><div class="li-title">${r.name}</div><div class="li-sub">${freshnessText(r)}</div></div>
    <span class=${'state-pill ' + r.state}>${r.state === 'ok' ? (r.confidence === 'confirmed' ? 'Confirmado' : 'Estimado') : STATE_LABEL[r.state]}</span></button>`;
  if (!rows.length && !outRows.length) return html`<${Empty} expr="calm" title="Tu despensa está vacía" text="Se llena sola cuando registras una compra. También puedes añadir cosas a mano.">
    <button class="btn" onClick=${() => push('ticket')}>Escanear ticket</button><button class="btn ghost" onClick=${() => openSheet(AddPantrySheet)}>Añadir a mano</button></${Empty}>`;
  return html`<div>
    <div class="pad"><div class="card summary-card"><${Em} n="cesta" s=${44} /><div style="flex:1"><b>Tienes unas ${counts.ok + counts.low + counts.soon} cosas en casa</b>
      <p>${counts.soon ? html`<span class="up" style="font-weight:700">${counts.soon === 1 ? '1 conviene usarla pronto' : `${counts.soon} conviene usarlas pronto`}</span>` : 'Nada urgente que usar'}</p></div></div>
    ${counts['maybe-out'] ? html`<button class="btn block mt-m" onClick=${() => push('pantry-review')}><${Icon} n="hand" />¿Sigue en casa? Revisa ${counts['maybe-out']} cosas</button>` : null}
    <p class="faint" style="font-size:12.5px;margin-top:10px">Se llena sola con tus compras. No hace falta apuntar lo que gastas.</p></div>
    <div class="chips mt-m">${PANTRY_FILTERS.map(([v, l]) => html`<button class=${'chip' + (f === v ? ' on' : '')} onClick=${() => setF(v)}>${l}</button>`)}</div>
    ${soon.length ? html`<div><div class="g-title"><${Em} n="reloj-arena" s=${20} />Usar pronto<span class="count">${soon.length}</span></div><div class="group" style="margin:0 var(--gutter)">${soon.map((r) => html`<${Row} key=${r.id} r=${r} />`)}</div></div>` : null}
    ${byLoc.map((g) => html`<div><div class="g-title"><${Icon} n=${LOC_LABEL[g.loc][1]} s=${17} />${LOC_LABEL[g.loc][0]}<span class="count">${g.items.length}</span></div><div class="group" style="margin:0 var(--gutter)">${g.items.map((r) => html`<${Row} key=${r.id} r=${r} />`)}</div></div>`)}
    ${!view.length ? html`<p class="muted pad mt-m">Nada en este filtro.</p>` : null}
    <div class="pad mt-m"><button class="btn ghost block" onClick=${() => openSheet(AddPantrySheet)}><${Icon} n="plus" />Añadir a mano</button></div>
    ${outRows.length ? html`<div class="mt-m"><div class="g-title">Se acabó<span class="count">${outRows.length}</span></div>
      <div class="chips">${outRows.slice(0, 20).map((r) => html`<button class="chip" onClick=${() => { addToList([{ name: r.name, productId: r.productId, key: r.key, cat: r.cat, source: { type: 'pantry', label: 'Se acabó' } }]); toast(`${r.name} en la lista`); }}>${r.name}<${Icon} n="plus" s=${15} /></button>`)}</div></div>` : null}
  </div>`;
}

// ================================================================== COMPRAS
function ComprasView() {
  // Mi mes can open a given month ("Ver las compras de noviembre")
  const takeMonth = () => { const x = nav.sub.compraMonth; nav.sub.compraMonth = null; return x; };
  const [m, setM] = useState(() => takeMonth() || thisMonth());
  useEffect(() => { const x = nav.sub.compraMonth && takeMonth(); if (x && x !== m) setM(x); });
  const [store, setStore] = useState(null);
  const ms = monthStats(m);
  const stores = [...new Set(ms.purchases.map((p) => p.store))];
  const shown = store ? ms.purchases.filter((p) => p.store === store) : ms.purchases;
  const series = spendSeries(6);
  const ds = drafts();
  const maxCat = Math.max(1, ...ms.byCat.map((c) => c.total));
  const [showAllCats, setShowAllCats] = useState(false);
  return html`<div>
    <div class="month-nav"><button class="icon-btn" aria-label="Mes anterior" onClick=${() => setM(shiftMonth(m, -1))}><${Icon} n="back" /></button>
      <div class="label">${monthLabel(m)}</div>
      <button class="icon-btn" aria-label="Mes siguiente" disabled=${m >= thisMonth()} onClick=${() => setM(shiftMonth(m, 1))}><${Icon} n="right" /></button></div>
    <div class="pad mt-m"><div class="card">
      <h2 class="month-line">${ms.spent ? html`En ${monthName(m)} has gastado <b>${Math.round(ms.spent)} €</b>` : html`En ${monthName(m)} aún no hay compras`}</h2>
      ${ms.spent ? html`<div class="hero-chips" style="margin-top:10px">
        <span class="tag">${ms.purchases.length === 1 ? '1 compra' : `${ms.purchases.length} compras`} · ${ms.items} productos</span>
        ${ms.savings > 0 ? html`<span class="tag sand">Has ahorrado ${money(ms.savings)} en ofertas</span>` : null}
        <span class="tag">${money(ms.spent / (Math.max(1, meta().profile.people || 1) * ms.daysInMonth))} por persona al día</span>
        ${ms.diff != null && !ms.coupon && !(ms.prevSpent != null && monthStats(ms.prevMonth).coupon) && Math.abs(ms.diff) >= 5 ? html`<span class="tag">${ms.diff > 0 ? `${Math.round(ms.diff)} € más que en ${monthName(ms.prevMonth)}` : `${Math.round(-ms.diff)} € menos que en ${monthName(ms.prevMonth)}`}</span>` : null}
      </div>` : null}
      <div class="mt-m"><${MonthBars} series=${series} selected=${m} onPick=${setM} budget=${ms.budget} /></div>
      ${ms.stockUps.length ? html`<p class="faint" style="font-size:12.5px;margin-top:8px">Incluye cosas que duran meses: ${ms.stockUps.slice(0, 2).map((s) => s.name.toLowerCase()).join(' y ')}.</p>` : null}
      ${ms.noPrice ? html`<p class="faint" style="font-size:12.5px;margin-top:4px">${ms.noPrice === 1 ? '1 producto sin precio no cuenta' : `${ms.noPrice} productos sin precio no cuentan`} en el gasto.</p>` : null}
    </div></div>
    ${ds.length ? html`<div><div class="g-title">Borradores</div><div class="group" style="margin:0 var(--gutter)">${ds.map((p) => html`<button class="li" onClick=${() => push('purchase-edit', { id: p.id })}><${Em} n="lapiz" s=${28} /><div class="li-main"><div class="li-title">${p.store || 'Compra sin terminar'}</div><div class="li-sub">${p.lines.length} productos · sin guardar</div></div><${Icon} n="right" className="chev" /></button>`)}</div></div>` : null}
    <div><div class="g-title">Compras de ${monthName(m)}<span class="count">${shown.length}</span></div>
      ${stores.length > 1 ? html`<div class="chips" style="margin-bottom:10px"><button class=${'chip' + (!store ? ' on' : '')} onClick=${() => setStore(null)}>Todas</button>${stores.map((s) => html`<button class=${'chip' + (store === s ? ' on' : '')} onClick=${() => setStore(s)}>${s}</button>`)}</div>` : null}
      ${shown.length ? html`<div class="group" style="margin:0 var(--gutter)">${shown.map((p) => html`<button class="li" onClick=${() => push('purchase', { id: p.id })}>
        <${StoreBadge} name=${p.store} color=${storeColor(p.store)} />
        <div class="li-main"><div class="li-title">${storeLabel(p)}</div><div class="li-sub">${dateMed(p.date)}${p.date.slice(0, 7) !== p.month ? ` · para ${monthName(p.month)}` : ''} · ${p.lines.length} productos</div><div class="li-sub" style="margin-top:1px"><span class="tag" style="height:20px;font-size:11px">${sourceLabel(p)}</span></div></div>
        <div class="li-end"><b>${money(p.total)}</b>${p.savings > 0 ? html`<small class="down">−${money(p.savings)}</small>` : null}</div></button>`)}</div>`
        : html`<p class="muted pad">No hay compras en ${monthName(m)}.</p>`}</div>
    <div class="pad mt-m btn-row"><button class="btn" onClick=${() => push('ticket')}><${Icon} n="camera" />Escanear ticket</button><button class="btn ghost" onClick=${() => push('purchase-edit', { month: m })}>Añadir a mano</button></div>
    ${ms.byCat.length ? html`<div class="mt-l"><${SecH} title="¿En qué se fue?" />
      <div class="pad"><div class="card">${ms.byCat.filter((c) => c.total > 0).slice(0, showAllCats ? 99 : 5).map((c) => html`<div class="hbar"><span class="t"><${Em} n=${CAT[c.cat] ? CAT[c.cat].emoji : 'bolsas'} s=${20} />${c.name}</span><span class="v">${money(c.total)}</span>
        <div class="track"><i style=${`width:${(c.total / maxCat) * 100}%`}></i></div></div>`)}
        ${ms.byCat.filter((c) => c.total > 0).length > 5 ? html`<button class="link mt-s" onClick=${() => setShowAllCats(!showAllCats)}>${showAllCats ? 'Ver menos' : 'Ver todas las secciones'}</button>` : null}</div></div></div>` : null}
  </div>`;
}

// ================================================================== PRECIOS
function PriceRow({ p }) {
  const c = p.change;
  const sameUnit = c.kind === 'unit' && c.direction === 'same';
  const line = c.kind === 'different' ? `${money(c.from.price)} → ${money(c.to.price)} · formato distinto o sin confirmar`
    : sameUnit ? `Pagaste ${money(Math.abs(c.diffPack))} ${c.diffPack > 0 ? 'más' : 'menos'}, pero el precio por ${c.unit} es el mismo`
    : c.kind === 'unit' ? `${money(c.from.unit.shelf)} → ${money(c.to.unit.shelf)} ${unitLabel(c.unit)}`
    : `${money(c.from.price)} → ${money(c.to.price)}${formatLabel(c.to.format) ? ' · ' + formatLabel(c.to.format) : ''}`;
  const v = c.kind === 'unit' ? c.diffUnit : c.diffPack;
  return html`<button class="li" onClick=${() => push('product', { id: p.id })}>
    <${EmTile} n=${emojiForProduct(p)} s=${24} />
    <div class="li-main"><div class="li-title">${p.name}</div><div class="li-sub">${line}</div></div>
    ${sameUnit ? html`<${Tag}>Igual</${Tag}>` : c.kind === 'different' ? html`<${Tag} kind="warn">Revisar</${Tag}>` : html`<span class=${'price-move ' + (v < 0 ? 'down' : 'up')}><${Icon} n=${v < 0 ? 'arrowDown' : 'arrowUp'} s=${14} w=${2.4} />${money(Math.abs(v))}</span>`}
  </button>`;
}
function PreciosView() {
  const mv = priceMovements();
  const alts = cheaperAlternatives();
  const cmp = storeComparisons();
  const [q, setQ] = useState('');
  const all = products().filter((p) => p.last && p.last.price != null);
  const list = q.trim() ? searchProducts(q, 30) : all.sort((a, b) => b.purchases - a.purchases || a.name.localeCompare(b.name)).slice(0, 40);
  const minSaving = meta().settings.minSaving || 2;
  return html`<div>
    <div class="pad" style="margin-bottom:12px"><button class="card tight tint-sand row-flex press" style="width:100%;text-align:left;gap:12px" onClick=${() => push('ahorro')}><${Em} n="hucha" s=${34} /><div style="flex:1"><b>Quiero gastar menos</b><div class="muted" style="font-size:13px">Cambios que ahorran, recetas baratas y temporada</div></div><${Icon} n="right" className="chev" /></button></div>
    ${mv.compared ? html`<div class="pad"><div class="card">
      <h2 class="month-line">${mv.ups.length === 0 && mv.downs.length ? html`Buenas noticias: <b>nada ha subido</b>` : mv.ups.length > mv.downs.length ? html`<b>${mv.ups.length === 1 ? 'Un producto ha subido' : `${mv.ups.length} productos han subido`}</b>` : html`<b>${mv.downs.length === 1 ? 'Un producto ha bajado' : `${mv.downs.length} productos han bajado`}</b>`}</h2>
      <div class="move-row">
        <span class="move down"><${Icon} n="arrowDown" s=${18} w=${2.4} /><b>${mv.downs.length}</b> más baratos</span>
        <span class="move up"><${Icon} n="arrowUp" s=${18} w=${2.4} /><b>${mv.ups.length}</b> más caros</span>
        <span class="move same"><b>${mv.same.length + mv.formatOnly.length}</b> igual</span>
      </div>
      <p class="faint" style="font-size:12.5px;margin-top:10px">Comparado con la vez anterior que los compraste, según tus tickets.</p></div></div>`
      : html`<div class="pad mt-m"><div class="card flat"><b>Aún no hay comparaciones</b><p class="muted" style="font-size:14px;margin-top:4px">Cuando compres un producto por segunda vez verás aquí si ha subido o bajado, en euros.</p></div></div>`}
    ${mv.ups.length ? html`<div><div class="g-title"><${Icon} n="trendUp" s=${17} />Han subido</div><div class="group" style="margin:0 var(--gutter)">${mv.ups.map((p) => html`<${PriceRow} p=${p} />`)}</div></div>` : null}
    ${mv.downs.length ? html`<div><div class="g-title"><${Icon} n="trendDown" s=${17} />Han bajado</div><div class="group" style="margin:0 var(--gutter)">${mv.downs.map((p) => html`<${PriceRow} p=${p} />`)}</div></div>` : null}
    ${mv.formatOnly.length || mv.different.length ? html`<details class="more pad mt-m"><summary>Otros cambios (${mv.formatOnly.length + mv.different.length})</summary>
      ${mv.formatOnly.length ? html`<p class="muted" style="font-size:13.5px;margin:8px 0">Mismo precio por kilo: solo cambió el tamaño del paquete.</p><div class="group">${mv.formatOnly.map((p) => html`<${PriceRow} p=${p} />`)}</div>` : null}
      ${mv.different.length ? html`<p class="muted" style="font-size:13.5px;margin:12px 0 8px">No se pueden comparar del todo (formato distinto o sin confirmar).</p><div class="group">${mv.different.map((p) => html`<${PriceRow} p=${p} />`)}</div>` : null}</details>` : null}
    ${alts.length ? html`<div class="mt-m"><${SecH} title="Cambios que ahorran" sub="Con productos parecidos que ya has comprado" />
      <div class="stack pad">${alts.slice(0, 4).map((a) => html`<div class="card tight"><div class="row-flex" style="gap:12px;align-items:flex-start"><${EmTile} n=${ING[a.ingredient] ? ING[a.ingredient].emoji : 'etiqueta'} />
        <div style="flex:1">${a.perMonth ? html`<b>Ahorra unos ${money(a.perMonth)} al mes</b><br/>` : null}Con <b>${a.cheap.name}</b> en vez de ${a.expensive.name}.
        <div class="muted" style="font-size:13px;margin-top:4px">${a.cheap.last.unit.shelf.toFixed(2).replace('.', ',')} €/${a.unit} frente a ${a.expensive.last.unit.shelf.toFixed(2).replace('.', ',')} €/${a.unit}${a.expensive.last.format && a.expensive.last.format.assumed || a.cheap.last.format && a.cheap.last.format.assumed ? ' (suponiendo formato de 1 l)' : ''}.</div></div></div></div>`)}</div></div>` : null}
    <div class="mt-m"><${SecH} title="Comparar supermercados" />
      <div class="pad">${cmp.length ? html`<div class="group">${cmp.slice(0, 8).map((c) => html`<button class="li" onClick=${() => push('product', { id: c.product.id })}><${EmTile} n=${emojiForProduct(c.product)} s=${24} /><div class="li-main"><div class="li-title">${c.product.name}</div><div class="li-sub">${c.rows.map((r) => `${r.store} ${money(r.price)}`).join(' · ')}</div></div>${c.diff >= 0.01 ? html`<${Tag} kind="sand">−${money(c.diff)}</${Tag}>` : null}</button>`)}</div>
        <p class="faint" style="font-size:12.5px;margin-top:8px">Solo destacamos ahorros que compensen: por debajo de ${money(minSaving)} por compra no merece la pena desplazarse.</p>`
        : html`<div class="card flat"><div class="row-flex" style="align-items:flex-start;gap:12px"><${Em} n="tienda" s=${38} /><div><b>Necesito precios de otro súper</b><p class="muted" style="font-size:14px;margin-top:4px">Rinde no tiene precios en tiempo real de los supermercados. Compara con los tickets que registres en otras tiendas o con los precios que anotes al verlos.</p>
          <button class="btn small soft mt-s" onClick=${() => openSheet(NotePriceSheet, {})}><${Icon} n="edit" s=${18} />Anotar un precio visto</button></div></div></div>`}</div></div>
    <div class="mt-l"><${SecH} title="Todos tus productos" sub=${`${all.length} con historial de precio`} />
      <div class="search"><${Icon} n="search" s=${20} /><input class="input" id="price-search" type="search" placeholder="Buscar producto o marca" value=${q} onInput=${(e) => setQ(e.currentTarget.value)} /></div>
      <div class="group mt-m" style="margin:12px var(--gutter) 0">${list.map((p) => html`<button class="li" onClick=${() => push('product', { id: p.id })}><${EmTile} n=${emojiForProduct(p)} s=${24} />
        <div class="li-main"><div class="li-title">${p.name}</div><div class="li-sub">${p.purchases} ${p.purchases === 1 ? 'compra' : 'compras'} · ${p.last.store}${p.last.unit && p.last.unit.unit !== 'ud' ? ` · ${p.last.unit.shelf.toFixed(2).replace('.', ',')} ${unitLabel(p.last.unit.unit)}` : ''}</div></div>
        <div class="li-end"><b>${money(p.last.price)}</b>${p.change && p.change.direction !== 'same' && p.change.kind !== 'different' ? html`<${Delta} v=${p.change.kind === 'unit' ? p.change.diffUnit : p.change.diffPack} small />` : null}</div></button>`)}</div>
    </div>
  </div>`;
}

// ================================================================== tab
const SEGS = [['lista', 'Lista'], ['despensa', 'Despensa'], ['compras', 'Compras'], ['precios', 'Precios']];
export function CompraTab() {
  const sub = (typeof nav.sub.compra === 'string' && nav.sub.compra) || 'lista';
  const scrollRef = useRef();
  const add = () => openSheet(({}) => html`<${Sheet} title="Añadir"><${Actions} items=${[
    { em: 'camara', label: 'Escanear un ticket', sub: 'Foto, imagen, PDF o texto', run: () => push('ticket') },
    { em: 'lapiz', label: 'Añadir una compra a mano', run: () => push('purchase-edit', {}) },
    { em: 'carrito', label: 'Añadir a la lista', run: () => { setSub('compra', 'lista'); setTimeout(() => { const el = document.getElementById('list-add'); el && el.focus(); }, 120); } },
    { em: 'etiqueta', label: 'Anotar un precio visto', sub: 'Para comparar supermercados', run: () => openSheet(NotePriceSheet, {}) },
  ]} /></${Sheet}>`);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }, [sub]);
  return html`<${Page} id="tab-compra" title="Compra" scrollRef=${scrollRef}
    right=${html`<button class="icon-btn" aria-label="Añadir" onClick=${add}><${Icon} n="plus" /></button>`}>
    <div style="margin:8px 0 16px"><${Seg} options=${SEGS} value=${sub} onChange=${(v) => setSub('compra', v)} /></div>
    ${sub === 'lista' ? html`<${ListaView} />` : sub === 'despensa' ? html`<${DespensaView} />` : sub === 'compras' ? html`<${ComprasView} />` : html`<${PreciosView} />`}
  </${Page}>`;
}
export { PantryItemSheet, ListItemSheet };
