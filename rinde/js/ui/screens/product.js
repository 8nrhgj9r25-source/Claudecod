// Rinde — product detail (price history) and noting a price seen in a store.
import { html, useState } from '../h.js';
import { Screen, Em, EmTile, Icon, Tag, Delta, SecH, Sheet, Notice, Actions } from '../kit.js';
import { PriceChart } from '../cards.js';
import { push, openSheet, closeSheet, toast } from '../nav.js';
import { put, meta, all } from '../../core/store.js';
import { money, dateMed, today, uid, parseAmount, round2, norm } from '../../core/util.js';
import { product, products, searchProducts, productIdFor, cheaperAlternatives } from '../../domain/products.js';
import { CAT, CATEGORIES, ING, INGREDIENTS, STORES, guessCategory } from '../../data/catalog.js';
import { addProducts, inList } from '../../domain/list.js';
import { unitLabel, formatLabel, parseFormat } from '../../domain/units.js';
import { recipesWith } from '../../domain/kitchen.js';
import { RecipeCard } from '../cards.js';

const emojiFor = (p) => (p.ingredient && ING[p.ingredient] ? ING[p.ingredient].emoji : (CAT[p.cat] || CAT.otros).emoji);
const SRC = { seed: 'Ticket', manual: 'A mano', 'ticket-ocr': 'Ticket', 'ticket-claude': 'Ticket', 'ticket-pdf': 'Factura', 'ticket-text': 'Ticket', list: 'Lista', observed: 'Anotado' };

export function NotePriceSheet({ productId }) {
  const p = productId ? product(productId) : null;
  const stores = meta().profile.stores.length ? meta().profile.stores : STORES;
  const [name, setName] = useState(p ? p.name : '');
  const [store, setStore] = useState(stores.find((s) => !p || !p.stores.includes(s)) || stores[0]);
  const [price, setPrice] = useState('');
  const [size, setSize] = useState(p && p.last && p.last.format ? formatLabel(p.last.format) : '');
  const v = parseAmount(price);
  const save = () => {
    if (!name.trim() || !v) return;
    const pid = p ? p.id : productIdFor(name.trim());
    put('prices', { id: uid('pr'), productId: pid, name: p ? p.name : name.trim(), cat: p ? p.cat : guessCategory(name), store, price: v, format: parseFormat(size), date: today(), source: 'observed' });
    closeSheet();
    toast('Precio anotado: ya cuenta para comparar');
  };
  return html`<${Sheet} title="Anotar un precio visto" foot=${html`<button class="btn" disabled=${!name.trim() || !v} onClick=${save}>Guardar precio</button>`}>
    <p class="muted" style="font-size:14px;margin-bottom:12px">Útil para comparar supermercados con datos reales: los tuyos. Se guarda como «anotado por ti», no como compra.</p>
    <div class="stack">
      ${p ? html`<div class="row-flex"><${EmTile} n=${emojiFor(p)} /><b>${p.name}</b></div>` : html`<label class="field"><span>Producto</span><input class="input" id="np-name" list="np-products" value=${name} placeholder="Por ejemplo: leche entera 1 l" onInput=${(e) => setName(e.currentTarget.value)} /><datalist id="np-products">${products().slice(0, 80).map((x) => html`<option value=${x.name}></option>`)}</datalist></label>`}
      <label class="field"><span>Supermercado</span><select class="select" id="np-store" value=${store} onChange=${(e) => setStore(e.currentTarget.value)}>${[...new Set([...stores, ...STORES])].map((s) => html`<option value=${s}>${s}</option>`)}</select></label>
      <div class="row-flex" style="gap:10px;align-items:flex-end"><label class="field" style="flex:1"><span>Precio (€)</span><input class="input" id="np-price" inputmode="decimal" placeholder="0,00" value=${price} onInput=${(e) => setPrice(e.currentTarget.value)} /></label>
        <label class="field" style="flex:1"><span>Tamaño (opcional)</span><input class="input" id="np-size" placeholder="500 g, 1 l…" value=${size} onInput=${(e) => setSize(e.currentTarget.value)} /></label></div>
    </div>
  </${Sheet}>`;
}

function EditProductSheet({ id }) {
  const p = product(id);
  const [name, setName] = useState(p.name);
  const [cat, setCat] = useState(p.cat);
  const [ing, setIng] = useState(p.ingredient || '');
  const save = () => { put('products', { id, name: name.trim() || p.name, cat, ingredient: ing || null }); closeSheet(); toast('Producto actualizado', { ok: true }); };
  return html`<${Sheet} title="Editar producto" foot=${html`<button class="btn" onClick=${save}>Guardar</button>`}>
    <div class="stack">
      <label class="field"><span>Nombre</span><input class="input" id="ep-name" value=${name} onInput=${(e) => setName(e.currentTarget.value)} /></label>
      <label class="field"><span>Sección</span><select class="select" id="ep-cat" value=${cat} onChange=${(e) => setCat(e.currentTarget.value)}>${CATEGORIES.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select></label>
      <label class="field"><span>Ingrediente para recetas</span><select class="select" id="ep-ing" value=${ing} onChange=${(e) => setIng(e.currentTarget.value)}><option value="">No es un ingrediente</option>${INGREDIENTS.map((i) => html`<option value=${i.key}>${i.name}</option>`)}</select></label>
      <p class="faint" style="font-size:12.5px">El ingrediente conecta este producto con las recetas y la despensa.</p>
    </div>
  </${Sheet}>`;
}

export function ProductScreen({ id }) {
  const p = product(id);
  if (!p) return html`<${Screen} title="Producto"><p class="pad muted">Este producto ya no tiene datos.</p></${Screen}>`;
  const recs = [...p.records].reverse();
  const unit = p.last && p.last.unit && p.last.unit.unit !== 'ud' && p.records.some((r) => r.format && (r.format.weighedKg || r.format.kg !== (p.last.format || {}).kg)) ? p.last.unit.unit : null;
  const c = p.change;
  const alts = cheaperAlternatives().filter((a) => a.cheap.id === id || a.expensive.id === id);
  const ideas = p.ingredient ? recipesWith(p.ingredient, 8) : [];
  // the same values the chart draws: lowest, highest and average price paid or seen
  const pts = p.records.filter((r) => r.price != null).map((r) => ({ r, v: unit && r.unit && r.unit.unit === unit ? r.unit.shelf : r.price }));
  const lo = pts.length >= 2 ? pts.reduce((a, b) => (b.v < a.v ? b : a)) : null;
  const hi = pts.length >= 2 ? pts.reduce((a, b) => (b.v >= a.v ? b : a)) : null;
  const avg = pts.length >= 2 ? pts.reduce((a, b) => a + b.v, 0) / pts.length : null;
  const pv = (v) => (unit ? `${v.toFixed(2).replace('.', ',')} ${unitLabel(unit)}` : money(v));
  return html`<${Screen} title="" bar=${html`<button class="btn ghost" onClick=${() => openSheet(NotePriceSheet, { productId: id })}><${Icon} n="edit" s=${18} />Anotar precio</button>
      <button class="btn" disabled=${inList(id)} onClick=${() => { addProducts([p], 'manual'); toast('Añadido a la lista'); }}>${inList(id) ? 'En tu lista' : 'Añadir a la lista'}</button>`}
    right=${html`<button class="icon-btn" aria-label="Editar producto" onClick=${() => openSheet(EditProductSheet, { id })}><${Icon} n="more" /></button>`}>
    <div class="pad" style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding-top:4px">
      <${Em} n=${emojiFor(p)} s=${86} />
      <h1 style="font-size:25px;line-height:1.12">${p.name}</h1>
      <div class="tags" style="justify-content:center"><${Tag}>${(CAT[p.cat] || CAT.otros).name}</${Tag}>${p.storeBrand ? html`<${Tag} kind="sand">Marca blanca</${Tag}>` : null}${p.ingredient && ING[p.ingredient] && norm(ING[p.ingredient].name) !== norm((CAT[p.cat] || CAT.otros).name) ? html`<${Tag} kind="sage">${ING[p.ingredient].name}</${Tag}>` : null}</div>
    </div>
    <div class="pad mt-m"><div class="card">
      <div class="row-flex" style="align-items:flex-end"><div style="flex:1"><div class="muted" style="font-size:13px;font-weight:600">Último precio · ${p.last.store}</div>
        <div style="font:700 32px/1.1 var(--font-body);letter-spacing:-.02em">${money(p.last.price)}</div>
        <div class="muted" style="font-size:13.5px">${p.last.unit && p.last.unit.unit !== 'ud' ? `${p.last.unit.shelf.toFixed(2).replace('.', ',')} ${unitLabel(p.last.unit.unit)}${p.last.format && p.last.format.assumed ? ' (formato supuesto)' : ''}` : ''}${formatLabel(p.last.format) ? ` · ${formatLabel(p.last.format)}` : ''}</div></div>
        ${c && c.kind !== 'different' ? html`<div style="text-align:right"><div class="faint" style="font-size:12px">vs compra anterior</div>${c.kind === 'unit' && c.direction === 'same' ? html`<${Tag}>= €/${c.unit}</${Tag}>` : html`<${Delta} v=${c.kind === 'unit' ? c.diffUnit : c.diffPack} unit=${c.kind === 'unit' ? c.unit : ''} />`}</div>` : null}</div>
      ${pts.length >= 2 ? html`<div class="mt-m"><${PriceChart} records=${p.records} unit=${unit} /></div>
        <dl class="pr-stats">
          <div><dt>Más bajo</dt><dd>${pv(lo.v)}<small>${dateMed(lo.r.date)} · ${lo.r.store}</small></dd></div>
          <div><dt>Más alto</dt><dd>${pv(hi.v)}<small>${dateMed(hi.r.date)} · ${hi.r.store}</small></dd></div>
          <div><dt>Media</dt><dd>${pv(avg)}<small>${pts.length} precios</small></dd></div>
        </dl>` : html`<p class="faint mt-m" style="font-size:13px">Cuando lo compres otra vez verás cómo evoluciona su precio.</p>`}
      ${c && c.kind === 'unit' && c.direction === 'same' ? html`<div class="mt-s"><${Notice} icon="scale">Pagaste ${money(Math.abs(c.diffPack))} ${c.diffPack > 0 ? 'más' : 'menos'} porque el paquete era ${c.diffPack > 0 ? 'más grande' : 'más pequeño'}: el precio por ${c.unit} no cambió.</${Notice}></div>` : null}
      ${c && c.kind === 'different' ? html`<div class="mt-s"><${Notice} kind="warn" icon="alert">El formato no coincide o el ticket no lo indica, así que no sé si es una subida real.</${Notice}></div>` : null}
    </div></div>
    ${alts.length ? html`<div class="pad mt-m">${alts.map((a) => html`<${Notice} kind="sage" icon="sparkle">${a.cheap.id === id ? `Es más barato que ${a.expensive.name}: ${money(a.diff)}/${a.unit} menos.` : `${a.cheap.name} sale ${money(a.diff)}/${a.unit} más barato.`}</${Notice}>`)}</div>` : null}
    <div><div class="g-title">Historial<span class="count">${recs.length}</span></div>
      <div class="group" style="margin:0 var(--gutter)">${recs.map((r) => html`<button class="li noicon" onClick=${() => r.purchaseId && push('purchase', { id: r.purchaseId })}>
        <div class="li-main"><div class="li-title" style="font-size:15px">${dateMed(r.date)} · ${r.store}</div><div class="li-sub">${r.qty > 1 ? `${r.qty} × ` : ''}${money(r.price)}${r.discount ? ` · −${money(r.discount)} oferta` : ''}${r.unit && r.unit.unit !== 'ud' ? ` · ${r.unit.shelf.toFixed(2).replace('.', ',')} ${unitLabel(r.unit.unit)}` : ''}</div></div>
        <${Tag} kind=${r.kind === 'observed' ? 'sand' : ''}>${SRC[r.source] || 'Ticket'}</${Tag}></button>`)}</div></div>
    ${ideas.length ? html`<div class="mt-l"><${SecH} title="Para cocinar con esto" /><div class="hscroll">${ideas.map((r) => html`<${RecipeCard} r=${r} />`)}</div></div>` : null}
    <p class="foot-note">Precios de tus tickets (confirmados) y de los que anotas (anotados). No usamos precios de terceros.</p>
  </${Screen}>`;
}
