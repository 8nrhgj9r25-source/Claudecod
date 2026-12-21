// Rinde — DESPENSA: what's at home, by where it's kept (Nevera, Congelador, Despensa, Limpieza y aseo) and by
// section (Frutas, Verduras… Aseo personal). Search, filters, alerts, and a page per product with its quantity,
// price, store, purchase date and history of use and replenishment.
import { html, useState } from '../h.js';
import { Screen, Em, EmTile, Icon, Seg, Stepper, Sheet, Empty } from '../kit.js';
import { push, back, openSheet, closeSheet, toast } from '../nav.js';
import { money, dateMed, norm, today, daysBetween, round2 } from '../../core/util.js';
import { CAT, CATEGORIES, ING, guessCategory } from '../../data/catalog.js';
import { addToList, inList } from '../../domain/list.js';
import {
  pantryRows, confirmHave, markLow, markOut, toggleFrozen, removeItem, addManual, freshnessText, STATE_LABEL, STORAGE_OF,
  LOCATIONS, LOG_LABEL, isHomeCat, setLocation, setQuantity, setCategory, cadenceOf,
} from '../../domain/pantry.js';
import { product } from '../../domain/products.js';

const emojiOf = (r) => (r.key && ING[r.key] ? ING[r.key].emoji : (CAT[r.cat] || CAT.otros).emoji);
const LOC = Object.fromEntries(LOCATIONS.map(([id, name, icon]) => [id, { name, icon }]));
const catName = (c) => (CAT[c] || CAT.otros).name;
const ORDER = Object.fromEntries(CATEGORIES.map((c, i) => [c.id, i]));
const byCat = (a, b) => (ORDER[a] ?? 99) - (ORDER[b] ?? 99);
const pillOf = (r) => (r.state === 'ok' ? (r.confidence === 'confirmed' ? 'Confirmado' : 'Estimado') : STATE_LABEL[r.state]);
const qtyText = (r) => (r.qty == null ? null : `${String(round2(r.qty)).replace('.', ',')} ${r.unit && r.unit !== 'ud' ? r.unit : r.qty === 1 ? 'unidad' : 'unidades'}`);
const toList = (r) => { addToList([{ name: r.name, productId: r.productId, key: r.key, cat: r.cat, source: { type: 'pantry', label: r.state === 'out' ? 'Se acabó' : 'Despensa' } }]); toast(`${r.name} en tu lista`); };

function Row({ r }) {
  const q = r.qty != null && r.qty !== 1 ? qtyText(r) : null;
  return html`<button class="li" onClick=${() => push('pantry-item', { id: r.id })}>
    <${EmTile} n=${emojiOf(r)} s=${24} />
    <div class="li-main"><div class="li-title">${r.name}</div><div class="li-sub">${freshnessText(r)}${q ? ` · ${q}` : ''}</div></div>
    <span class=${'state-pill ' + r.state}>${pillOf(r)}</span></button>`;
}
function CatGroups({ rows, sub }) {
  const cats = [...new Set(rows.map((r) => r.cat))].sort(byCat);
  return cats.map((c) => {
    const items = rows.filter((r) => r.cat === c);
    return html`<div key=${c}><div class=${'g-title' + (sub ? ' g-sub' : '')}><${Em} n=${(CAT[c] || CAT.otros).emoji} s=${18} />${catName(c)}<span class="count">${items.length}</span></div>
      <div class="group" style="margin:0 var(--gutter)">${items.map((r) => html`<${Row} key=${r.id} r=${r} />`)}</div></div>`;
  });
}

export function AddPantrySheet() {
  const [name, setName] = useState('');
  const [cat, setCat] = useState(null);
  const [loc, setLoc] = useState(null);
  const [qty, setQty] = useState(1);
  const c = cat || (name.trim() ? guessCategory(name) : 'otros');
  const home = isHomeCat(c);
  const where = loc || (home ? 'hogar' : STORAGE_OF({ cat: c }));
  const save = () => {
    if (!name.trim()) return;
    addManual({ name: name.trim(), cat: c, loc: where === STORAGE_OF({ cat: c }) ? null : where, qty });
    closeSheet(); toast('Añadido a tu despensa', { ok: true });
  };
  return html`<${Sheet} title="Añadir a la despensa" foot=${html`<button class="btn" onClick=${save} disabled=${!name.trim()}>Añadir</button>`}>
    <div class="stack">
      <label class="field"><span>Producto</span><input class="input" id="pa-name" value=${name} placeholder="Por ejemplo: calabacín" onInput=${(e) => setName(e.currentTarget.value)} /></label>
      <label class="field"><span>Sección</span><select class="select" id="pa-cat" value=${c} onChange=${(e) => setCat(e.currentTarget.value)}>${CATEGORIES.map((x) => html`<option value=${x.id}>${x.name}</option>`)}</select></label>
      <div class="field"><span>Dónde está</span><${Seg} className="pi-seg" options=${(home ? LOCATIONS.filter(([l]) => l === 'hogar' || l === 'despensa') : LOCATIONS.filter(([l]) => l !== 'hogar')).map(([l, n]) => [l, n])} value=${where} onChange=${setLoc} /></div>
      <div class="field"><span>Cantidad</span><${Stepper} value=${qty} min=${1} max=${99} onChange=${setQty} /></div>
    </div>
  </${Sheet}>`;
}

const FILTERS = { soon: ['reloj-arena', (n) => `${n} para usar pronto`], low: ['alert', (n) => `${n} ${n === 1 ? 'se acaba' : 'se acaban'}`], check: ['portapapeles', (n) => `${n} por confirmar`] };

export function DespensaView() {
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('all');
  const [cat, setCat] = useState('');
  const [st, setSt] = useState('');
  const everything = pantryRows();
  const rows = everything.filter((r) => r.state !== 'out');
  const out = everything.filter((r) => r.state === 'out');
  if (!rows.length && !out.length) return html`<${Empty} expr="calm" act="caja" obj="nevera" title="Tu despensa está vacía" text="Se llena sola cuando registras una compra. También puedes añadir cosas a mano.">
    <button class="btn" onClick=${() => push('ticket')}>Escanear ticket</button><button class="btn ghost" onClick=${() => openSheet(AddPantrySheet)}>Añadir a mano</button></${Empty}>`;
  const counts = { soon: rows.filter((r) => r.state === 'soon').length, low: rows.filter((r) => r.state === 'low').length, check: rows.filter((r) => r.state === 'maybe-out').length };
  const nq = norm(q.trim());
  let view = rows;
  if (nq) view = view.filter((r) => norm(r.name).includes(nq) || norm(catName(r.cat)).includes(nq));
  const locCount = Object.fromEntries(LOCATIONS.map(([l]) => [l, view.filter((r) => STORAGE_OF(r) === l).length]));
  if (loc !== 'all') view = view.filter((r) => STORAGE_OF(r) === loc);
  const catsHere = [...new Set(view.map((r) => r.cat))].sort(byCat);
  if (cat && catsHere.includes(cat)) view = view.filter((r) => r.cat === cat);
  if (st) view = view.filter((r) => (st === 'check' ? r.state === 'maybe-out' : r.state === st));
  const grouped = loc === 'all' && !nq && !st && !cat;
  const total = rows.length;
  return html`<div class="pantry">
    <div class="search mt-s"><${Icon} n="search" s=${20} /><input class="input" id="pa-search" type="search" placeholder="Buscar en tu despensa" value=${q} onInput=${(e) => setQ(e.currentTarget.value)} />
      ${q ? html`<button class="icon-btn flat clear" aria-label="Borrar búsqueda" onClick=${() => setQ('')}><${Icon} n="x" s=${18} /></button>` : null}</div>
    <div class="chips mt-m" role="tablist" aria-label="Dónde está">
      <button role="tab" aria-selected=${loc === 'all'} class=${'chip' + (loc === 'all' ? ' on' : '')} onClick=${() => { setLoc('all'); setCat(''); }}>Todo<span class="chip-n">${nq ? view.length : total}</span></button>
      ${LOCATIONS.filter(([l]) => locCount[l] || loc === l).map(([l, n, ic]) => html`<button role="tab" aria-selected=${loc === l} class=${'chip' + (loc === l ? ' on' : '')} onClick=${() => { setLoc(l); setCat(''); }}><${Icon} n=${ic} s=${16} />${n}<span class="chip-n">${locCount[l]}</span></button>`)}
    </div>
    ${counts.soon || counts.low || counts.check ? html`<div class="pa-alerts" aria-label="Avisos">
      ${Object.entries(FILTERS).filter(([k]) => counts[k]).map(([k, [em, label]]) => html`<button class=${'pa-alert a-' + k + (st === k ? ' on' : '')} aria-pressed=${st === k} onClick=${() => setSt(st === k ? '' : k)}><${Em} n=${em === 'alert' ? 'despertador' : em} s=${24} /><span>${label(counts[k])}</span></button>`)}
    </div>` : null}
    ${counts.check && st === 'check' ? html`<div class="pad mt-s"><button class="btn block" onClick=${() => push('pantry-review')}><${Icon} n="hand" />Repasar una a una</button></div>` : null}
    ${catsHere.length > 1 ? html`<div class="chips mt-s pa-cats" aria-label="Secciones">
      <button class=${'chip small' + (!cat ? ' on' : '')} onClick=${() => setCat('')}>Todas</button>
      ${catsHere.map((c) => html`<button class=${'chip small' + (cat === c ? ' on' : '')} onClick=${() => setCat(cat === c ? '' : c)}>${catName(c)}</button>`)}
    </div>` : null}
    ${grouped
      ? LOCATIONS.filter(([l]) => locCount[l]).map(([l, n, ic]) => html`<section class="pa-loc" key=${l}><h2 class="pa-loc-h"><${Icon} n=${ic} s=${19} />${n}<span class="count">${locCount[l]}</span></h2>
          <${CatGroups} rows=${view.filter((r) => STORAGE_OF(r) === l)} sub /></section>`)
      : html`<${CatGroups} rows=${view} />`}
    ${!view.length ? html`<p class="muted pad mt-m">${nq ? `Nada con «${q.trim()}» en tu despensa.` : 'Nada en este filtro.'}</p>` : null}
    <div class="pad mt-m"><button class="btn ghost block" onClick=${() => openSheet(AddPantrySheet)}><${Icon} n="plus" />Añadir a mano</button></div>
    ${out.length ? html`<div class="mt-m"><div class="g-title">Se acabó<span class="count">${out.length}</span></div>
      <div class="chips wrap">${out.slice(0, 24).map((r) => html`<button class="chip" disabled=${inList(r.productId) || inList(r.name)} onClick=${() => toList(r)}>${r.name}<${Icon} n=${inList(r.productId) || inList(r.name) ? 'check' : 'plus'} s=${15} /></button>`)}</div></div>` : null}
    <p class="foot-note">Se llena sola con tus compras. La limpieza y el aseo se guardan aquí, pero no cuentan para las recetas.</p>
  </div>`;
}

// ---------------------------------------------------------------- one product
function Field({ label, children }) {
  return html`<div class="pi-field"><span class="pi-label">${label}</span><div class="pi-value">${children}</div></div>`;
}
export function PantryItemScreen({ id }) {
  const [all, setAll] = useState(false);
  const r = pantryRows().find((x) => x.id === id);
  if (!r) return html`<${Screen} title="Despensa"><${Empty} expr="calm" title="Ya no está en tu despensa" text="Se eliminó o se ha fusionado con otro producto."><button class="btn" onClick=${back}>Volver</button></${Empty}></${Screen}>`;
  const p = r.productId ? product(r.productId) : null;
  const buys = p ? p.records.filter((x) => x.kind === 'purchase') : [];
  const last = buys[buys.length - 1];
  const priced = buys.filter((b) => b.price != null);
  const avg = priced.length ? priced.reduce((a, b) => a + b.price, 0) / priced.length : null;
  const spent = buys.reduce((a, b) => a + (b.net || 0), 0);
  const cadence = r.cadence || cadenceOf(r.productId);
  const home = isHomeCat(r.cat);
  const where = STORAGE_OF(r);
  const locs = home ? LOCATIONS.filter(([l]) => l === 'hogar' || l === 'despensa') : LOCATIONS.filter(([l]) => l !== 'hogar');
  const timeline = [
    ...buys.map((b) => ({ at: b.date, kind: 'buy', text: `Compra en ${b.store}`, sub: [b.qty && b.qty !== 1 ? `${String(b.qty).replace('.', ',')} ud` : null, b.price != null ? money(b.price) : null].filter(Boolean).join(' · ') })),
    ...(r.log || []).map((e) => ({ at: e.at, kind: e.kind, text: e.kind === 'used' && e.recipe ? `Lo usaste en ${e.recipe}` : e.kind === 'moved' && e.loc ? `Lo pasaste a ${(LOC[e.loc] || {}).name || e.loc}` : e.kind === 'cat' && e.cat ? `Ahora en ${catName(e.cat)}` : LOG_LABEL[e.kind] || e.kind })),
  ].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  const shown = all ? timeline : timeline.slice(0, 8);
  const listed = inList(r.productId) || inList(r.name);
  const actions = [
    ['check', 'Lo tengo', () => { confirmHave(id); toast('Confirmado'); }, r.state === 'ok' && r.confidence === 'confirmed'],
    ['reloj-arena', 'Queda poco', () => { markLow(id); toast('Apuntado: queda poco'); }, r.state === 'low'],
    ['reciclar', 'Se acabó', () => { markOut(id); toast(`${r.name}: se acabó`, { action: listed ? null : 'A la lista', onAction: () => toList(r) }); }, r.state === 'out'],
    !home ? ['copo', r.frozen ? 'Descongelar' : 'Congelar', () => toggleFrozen(id), false] : null,
    ['carrito', listed ? 'En tu lista' : 'A la lista', () => toList(r), listed],
  ].filter(Boolean);
  return html`<${Screen} title=${r.name} className="pi-screen">
    <section class="card pi-head">
      <${EmTile} n=${emojiOf(r)} s=${40} lg />
      <div style="flex:1;min-width:0"><p class="pi-where">${catName(r.cat)} · ${(LOC[where] || {}).name}</p>
        <p class="pi-fresh"><span class=${'state-pill ' + r.state}>${pillOf(r)}</span>${freshnessText(r)}</p>
        ${r.confidence === 'estimated' && r.state !== 'out' ? html`<p class="pi-note">Lo deduzco de tus compras: confírmalo si quieres.</p>` : null}</div>
    </section>
    <div class=${'pi-actions n' + actions.length}>${actions.map(([em, label, run, on]) => html`<button class=${'pi-act' + (on ? ' on' : '')} disabled=${on && em === 'carrito'} onClick=${run}><${Em} n=${em} s=${26} /><span>${label}</span></button>`)}</div>
    <section class="group pi-fields" style="margin:16px var(--gutter) 0">
      <${Field} label="Sección"><select class="select" id="pi-cat" value=${r.cat} onChange=${(e) => { setCategory(id, e.currentTarget.value); toast('Sección cambiada: la recordaré en tus próximos tickets'); }}>${CATEGORIES.map((x) => html`<option value=${x.id}>${x.name}</option>`)}</select></${Field}>
      <${Field} label="Dónde está"><${Seg} className="pi-seg" options=${locs.map(([l, n]) => [l, n])} value=${where} onChange=${(l) => setLocation(id, l)} /></${Field}>
      <${Field} label="Cantidad"><${Stepper} value=${r.qty == null ? 1 : r.qty} min=${0} max=${99} step=${r.unit === 'kg' || r.unit === 'l' ? 0.25 : 1} label=${(v) => `${String(round2(v)).replace('.', ',')}${r.unit && r.unit !== 'ud' ? ' ' + r.unit : ''}`} onChange=${(v) => setQuantity(id, v)} /></${Field}>
      ${last ? html`<${Field} label="Última compra"><button class="pi-link" onClick=${() => push('product', { id: r.productId })}>${last.price != null ? html`<b>${money(last.price)}</b> · ` : ''}${last.store} · ${dateMed(last.date)}<${Icon} n="right" s=${16} /></button></${Field}>` : r.boughtAt ? html`<${Field} label="Desde">${dateMed(r.boughtAt)}</${Field}>` : null}
    </section>
    ${buys.length ? html`<dl class="pi-stats">
      <div><dt>Veces comprado</dt><dd>${buys.length}</dd></div>
      <div><dt>Lo compras</dt><dd>${cadence ? `cada ${cadence} ${cadence === 1 ? 'día' : 'días'}` : '—'}</dd></div>
      <div><dt>Precio medio</dt><dd>${avg != null ? money(avg) : '—'}</dd></div>
      <div><dt>Gastado en total</dt><dd>${money(spent)}</dd></div>
    </dl>` : null}
    ${timeline.length ? html`<section class="mt-l"><div class="sec-h"><div style="flex:1;min-width:0"><h2>Historial</h2><p>Compras, lo que usaste y los cambios que hiciste.</p></div></div>
      <ol class="pi-time">${shown.map((t) => html`<li class=${'k-' + t.kind}><span class="pi-dot"></span><div><b>${t.text}</b>${t.sub ? html`<small>${t.sub}</small>` : null}</div><time datetime=${t.at}>${t.at === today() ? 'Hoy' : dateMed(t.at)}</time></li>`)}</ol>
      ${timeline.length > 8 && !all ? html`<div class="pad"><button class="btn ghost block" onClick=${() => setAll(true)}>Ver todo (${timeline.length})</button></div>` : null}
    </section>` : null}
    <div class="pad mt-l stack" style="gap:10px">
      ${r.key ? html`<button class="btn soft block" onClick=${() => push('collection', { id: 'ing:' + r.key })}><${Icon} n="chef" />Recetas con ${(ING[r.key] ? ING[r.key].name : r.name).toLowerCase()}</button>` : null}
      <button class="btn ghost block up" onClick=${() => { removeItem(id); back(); toast(`${r.name} eliminado de la despensa`); }}><${Icon} n="trash" />Eliminar de la despensa</button>
    </div>
  </${Screen}>`;
}
