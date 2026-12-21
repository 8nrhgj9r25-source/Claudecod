// Rinde — purchase detail, purchase editor, and ticket import with review.
import { html, useState, useRef, useEffect, useMemo } from '../h.js';
import { Screen, Head, Em, EmTile, Icon, Tag, Delta, SecH, Sheet, Notice, Actions, Confirm, Mascot, StoreBadge } from '../kit.js';
import { push, back, openSheet, closeSheet, toast, celebrate, go, replaceTop } from '../nav.js';
import { S, meta, put } from '../../core/store.js';
import { money, dateMed, today, ym, thisMonth, shiftMonth, monthName, monthLabel, uid, parseAmount, amountInput, round2, sum } from '../../core/util.js';
import { CAT, CATEGORIES, STORES, guessCategory, storeColor, ING, ingredientFor } from '../../data/catalog.js';
import { savePurchase, deletePurchase, restorePurchase, lineTotal, storeLabel, sourceLabel } from '../../domain/purchases.js';
import { catalog, productIdFor, matchProduct, teachCategory } from '../../domain/products.js';
import { formatLabel, unitPrice, unitLabel, lineFormat } from '../../domain/units.js';
import { addProducts } from '../../domain/list.js';
import { readImage, readPdf, readText, claudeVision, deviceOcr } from '../../import/ocr.js';
import { say } from '../../mascot/voice.js';
import { companionReacts, budgetCheck } from '../../mascot/react.js';
import { monthStats } from '../../domain/purchases.js';
import { isNative } from '../../core/platform.js';
import { useItUp, cookableNow } from '../../domain/kitchen.js';

// product already known → its ingredient; a new line from a ticket → guess the ingredient from the name; else the section
const emojiLine = (l) => {
  const p = catalog().get(l.productId || productIdFor(l.name));
  const key = p && p.ingredient ? p.ingredient : l.name ? ingredientFor(l.name, l.cat) : null;
  return key && ING[key] ? ING[key].emoji : (CAT[l.cat] || CAT.otros).emoji;
};

// ================================================================== detail
export function PurchaseScreen({ id }) {
  const p = S.purchases[id];
  if (!p) return html`<${Screen} title="Compra"><p class="pad muted">Esta compra ya no existe.</p></${Screen}>`;
  const groups = CATEGORIES.map((c) => ({ c, lines: p.lines.filter((l) => l.cat === c.id) })).filter((g) => g.lines.length);
  const cat = catalog();
  const changeOf = (l) => {
    const prod = cat.get(l.productId);
    if (!prod || l.unitPrice == null) return null;
    const rs = prod.records.filter((r) => r.kind === 'purchase' && r.price != null);
    const i = rs.findIndex((r) => r.lineId === l.id);
    if (i <= 0) return null;
    const prev = rs[i - 1], cur = rs[i];
    const ua = prev.unit, ub = cur.unit;
    const wa = prev.format && prev.format.weighedKg, wb = cur.format && cur.format.weighedKg;
    if (wa && wb && ua && ub) return { v: round2(ub.shelf - ua.shelf), unit: 'kg' };
    if (!wa && !wb && JSON.stringify(prev.format || {}) === JSON.stringify(cur.format || {})) return { v: round2(l.unitPrice - prev.price), unit: '' };
    if (ua && ub && ua.unit === ub.unit && ua.unit !== 'ud') return { v: round2(ub.shelf - ua.shelf), unit: ua.unit };
    return null;
  };
  const del = () => openSheet(Confirm, { title: '¿Eliminar esta compra?', text: 'Se quitará del historial y de tus precios. Puedes deshacerlo justo después.', confirm: 'Eliminar', danger: true, onConfirm: () => { const snap = deletePurchase(id); back(); toast('Compra eliminada', { action: 'Deshacer', onAction: () => restorePurchase(snap) }); } });
  const more = () => openSheet(() => html`<${Sheet} title="Compra"><${Actions} items=${[
    { icon: 'edit', label: 'Editar compra', run: () => push('purchase-edit', { id }) },
    { icon: 'copy', label: 'Repetir: pasar a la lista', sub: 'Añade todos sus productos a tu lista', run: () => { const prods = p.lines.map((l) => cat.get(l.productId)).filter(Boolean); const r = addProducts(prods, 'repeat'); toast(`${r.added} productos a la lista`); } },
    { icon: 'trash', label: 'Eliminar compra', danger: true, run: del },
  ]} /></${Sheet}>`);
  const priced = p.lines.filter((l) => l.unitPrice != null);
  const diff = round2(p.total - p.linesTotal);
  return html`<${Screen} title=${storeLabel(p)} right=${html`<button class="icon-btn" aria-label="Opciones" onClick=${more}><${Icon} n="more" /></button>`}>
    <div class="pad"><div class="card">
      <div class="row-flex"><${StoreBadge} name=${p.store} color=${storeColor(p.store)} /><div style="flex:1"><b style="font-size:17px">${storeLabel(p)}</b><div class="muted" style="font-size:13.5px">${dateMed(p.date)}${p.time ? ' · ' + p.time : ''}${p.month !== p.date.slice(0, 7) ? ` · compra de ${monthName(p.month)}` : ''}</div></div><${Tag}>${sourceLabel(p)}</${Tag}></div>
      <div class="kpis mt-m"><div class="kpi"><small>Pagado</small><b>${money(p.total)}</b><span>${p.lines.length} productos</span></div>
        <div class="kpi"><small>Ahorro en ofertas</small><b class=${p.savings ? 'down' : ''}>${money(p.savings || 0)}</b><span>${p.subtotal ? `sin ofertas: ${money(p.subtotal)}` : ''}</span></div></div>
      ${p.notes ? html`<p class="muted" style="font-size:13.5px;margin-top:10px">${p.notes}</p>` : null}
      ${Math.abs(diff) > 0.05 && priced.length ? html`<div class="mt-s"><${Notice} kind="warn" icon="alert">Los productos suman ${money(p.linesTotal)} y el total pagado es ${money(p.total)} (diferencia ${money(Math.abs(diff))}).</${Notice}></div>` : null}
      ${p.lines.some((l) => l.unitPrice == null) ? html`<div class="mt-s"><${Notice} icon="info">${p.lines.filter((l) => l.unitPrice == null).length} productos sin precio no cuentan en el gasto.</${Notice}></div>` : null}
    </div></div>
    ${groups.map((g) => html`<div><div class="g-title"><${Em} n=${g.c.emoji} s=${20} />${g.c.name}<span class="count">${money(sum(g.lines.filter((l) => l.unitPrice != null), lineTotal))}</span></div>
      <div class="group" style="margin:0 var(--gutter)">${g.lines.map((l) => {
        const ch = changeOf(l);
        const up = unitPrice({ ...l, format: l.format });
        return html`<button class="li" onClick=${() => push('product', { id: l.productId })}>
          <${EmTile} n=${emojiLine(l)} s=${24} />
          <div class="li-main"><div class="li-title">${l.name}</div><div class="li-sub">${l.qty > 1 ? `${l.qty} × ${money(l.unitPrice)}` : formatLabel(l.format) || (l.unitPrice == null ? 'Sin precio' : '')}${up && up.unit !== 'ud' ? ` · ${up.shelf.toFixed(2).replace('.', ',')} ${unitLabel(up.unit)}` : ''}${l.discount ? ` · oferta −${money(l.discount)}` : ''}</div></div>
          <div class="li-end"><b>${l.unitPrice == null ? '—' : money(lineTotal(l))}</b>${ch && Math.abs(ch.v) >= 0.01 ? html`<${Delta} v=${ch.v} unit=${ch.unit} small />` : null}</div></button>`;
      })}</div></div>`)}
    ${p.vat && p.vat.length ? html`<div class="pad mt-m"><div class="card flat"><b style="font-size:14px">IVA del ticket</b>
      <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-top:8px" class="num"><thead><tr class="muted"><th style="text-align:left;font-weight:600;padding:4px 0">Tipo</th><th style="text-align:right;font-weight:600">Base</th><th style="text-align:right;font-weight:600">Cuota</th></tr></thead>
      <tbody>${p.vat.map((v) => html`<tr><td style="padding:4px 0">${v.rate} %</td><td style="text-align:right">${money(v.base)}</td><td style="text-align:right">${money(v.quota)}</td></tr>`)}</tbody></table></div></div></div>` : null}
    ${p.payment || p.shipping ? html`<p class="foot-note">${[p.payment && `Pago: ${p.payment}`, p.shipping && `Envío: ${p.shipping}`].filter(Boolean).join(' · ')}</p>` : null}
  </${Screen}>`;
}

// ================================================================== editor (manual + ticket review)
const blankLine = () => ({ id: uid('ln'), name: '', cat: 'otros', qty: 1, unitPrice: null, discount: 0, note: '' });
function confClass(c) { return c == null ? '' : c >= 0.8 ? 'hi' : c >= 0.55 ? 'mid' : 'lo'; }

/** Choose the section of a ticket line: the choice is remembered for this product */
function CatPicker({ value, name, onPick }) {
  return html`<${Sheet} title="¿En qué sección va?">
    ${name ? html`<p class="muted" style="margin:-4px 0 12px">${name}. La próxima vez lo pondré aquí directamente.</p>` : null}
    <div class="cat-grid">${CATEGORIES.map((c) => html`<button class=${'cat-opt' + (c.id === value ? ' on' : '')} aria-pressed=${c.id === value} onClick=${() => { onPick(c.id); closeSheet(); }}><${Em} n=${c.emoji} s=${30} /><span>${c.name}</span></button>`)}</div>
  </${Sheet}>`;
}
function LineEditor({ l, onChange, onRemove, onDup }) {
  const [price, setPrice] = useState(amountInput(l.unitPrice));
  const [disc, setDisc] = useState(l.discount ? amountInput(l.discount) : '');
  const flagged = l.review && !l.ok;
  const known = l.name.trim() ? catalog().get(productIdFor(l.name)) : null;
  return html`<div class=${'rev-line' + (flagged ? ' flag' : '')}>
    <div class="row-flex" style="gap:8px">
      <${Em} n=${emojiLine(l)} s=${28} />
      <input class=${'input name' + (flagged ? ' flagged' : '')} aria-label="Producto" value=${l.name} placeholder="Producto" onChange=${(e) => { const name = e.currentTarget.value; const g = guessCategory(name); onChange({ name, cat: l.cat === 'otros' || !l.cat ? (catalog().get(productIdFor(name)) || {}).cat || g : l.cat }); }} />
      <button class="icon-btn flat" style="width:34px;height:34px" aria-label="Más opciones" onClick=${() => openSheet(() => html`<${Sheet} title=${l.name || 'Línea'}><${Actions} items=${[
        { icon: 'copy', label: 'Duplicar línea', run: onDup },
        { icon: 'trash', label: 'Eliminar línea', danger: true, run: onRemove },
      ]} /><label class="field mt-m"><span>Sección</span><select class="select" value=${l.cat} onChange=${(e) => { const cat = e.currentTarget.value; onChange({ cat }); if (l.name.trim()) teachCategory(l.name, cat, l.productId); }}>${CATEGORIES.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select></label>
        <label class="field mt-m"><span>Formato o nota (p. ej. 500 g, 0,450 kg × 3,99 €/kg)</span><input class="input" value=${l.note || ''} onChange=${(e) => onChange({ note: e.currentTarget.value })} /></label></${Sheet}>`)}><${Icon} n="more" s=${18} /></button>
    </div>
    <button class="cat-chip" aria-label=${`Sección: ${(CAT[l.cat] || CAT.otros).name}. Cambiar`} onClick=${() => openSheet(CatPicker, { value: l.cat, name: l.name, onPick: (cat) => { onChange({ cat }); if (l.name.trim()) teachCategory(l.name, cat, l.productId); } })}>
      <${Em} n=${(CAT[l.cat] || CAT.otros).emoji} s=${18} />${(CAT[l.cat] || CAT.otros).name}<${Icon} n="down" s=${14} w=${2.4} /></button>
    <div class="nums">
      <label class="field"><span>Cant.</span><input class="input" inputmode="decimal" aria-label="Cantidad" value=${String(l.qty).replace('.', ',')} onChange=${(e) => { const v = parseAmount(e.currentTarget.value); onChange({ qty: v && v > 0 ? v : 1 }); }} /></label>
      <label class="field"><span>Precio ud. €</span><input class=${'input' + (l.unitPrice == null ? ' flagged' : '')} inputmode="decimal" aria-label="Precio por unidad" placeholder="0,00" value=${price} onInput=${(e) => setPrice(e.currentTarget.value)} onBlur=${() => { const v = parseAmount(price); if (v === undefined) { setPrice(amountInput(l.unitPrice)); return; } onChange({ unitPrice: v }); setPrice(amountInput(v)); }} /></label>
      <label class="field"><span>Dto. €</span><input class="input" inputmode="decimal" aria-label="Descuento" placeholder="0,00" value=${disc} onInput=${(e) => setDisc(e.currentTarget.value)} onBlur=${() => { const v = parseAmount(disc); onChange({ discount: v || 0 }); setDisc(v ? amountInput(v) : ''); }} /></label>
      <div style="text-align:right;font-weight:700;padding-bottom:11px" class="num">${l.unitPrice == null ? '—' : money(lineTotal(l))}</div>
    </div>
    <div class="row-flex" style="gap:6px;flex-wrap:wrap;font-size:12.5px">
      ${l.note ? html`<span class="muted">${l.note}</span>` : null}
      ${known && known.last && known.last.price != null && !(known.last.format || {}).weighedKg && l.unitPrice != null && Math.abs(known.last.price - l.unitPrice) >= 0.01 ? html`<span class="muted">${l.note ? '· ' : ''}La última vez ${money(known.last.price)}</span>` : null}
      ${flagged ? html`<span class="tag warn" style="height:22px"><${Icon} n="alert" s=${13} />Revisar</span><button class="link" style="font-size:12.5px;padding:2px" onClick=${() => onChange({ ok: true })}>Está bien</button>` : null}
    </div>
  </div>`;
}

function PurchaseForm({ initial, mode, image, warnings = [], rawText, onSaved }) {
  const stores = meta().profile.stores || [];
  const [store, setStore] = useState(initial.store || stores[0] || '');
  const [date, setDate] = useState(initial.date || today());
  const [month, setMonth] = useState(initial.month || ym(initial.date || today()));
  const [total, setTotal] = useState(initial.total != null ? amountInput(initial.total) : '');
  const [lines, setLines] = useState(initial.lines && initial.lines.length ? initial.lines.map((l) => ({ ...l, id: l.id || uid('ln') })) : [blankLine()]);
  const [showImg, setShowImg] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const conf = initial.conf || {};
  const valid = lines.filter((l) => l.name.trim());
  const sumLines = round2(sum(valid.filter((l) => l.unitPrice != null), lineTotal));
  const totalV = parseAmount(total);
  const diff = totalV != null && totalV !== undefined ? round2(totalV - sumLines) : null;
  const toReview = valid.filter((l) => l.review && !l.ok).length + valid.filter((l) => l.unitPrice == null).length;
  const upd = (id, p) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const doSave = (status) => {
    const rec = { id: initial.id, store: store.trim() || 'Súper', channel: initial.channel || 'tienda', date, month, status, source: initial.source || 'manual', total: totalV || null, lines: valid.map(({ review, ok, confidence, flags, fromTicketKnown, ...l }) => l), subtotal: initial.subtotal ?? null, savings: initial.savings, coupon: initial.coupon || 0, payment: initial.payment || '', vat: initial.vat || [], notes: initial.notes || '', createdAt: initial.createdAt };
    if (rec.savings == null) delete rec.savings;
    let before = null; try { before = monthStats(month); } catch (_) {}
    const saved = savePurchase(rec, { pantry: status === 'confirmed' });
    onSaved && onSaved(saved, status, before);
  };
  const save = () => {
    if (!valid.length) { toast('Añade al menos un producto'); return; }
    if (toReview) openSheet(Confirm, { title: `Hay ${toReview} ${toReview === 1 ? 'dato por revisar' : 'datos por revisar'}`, text: 'Los productos sin precio se guardan pero no cuentan en el gasto. ¿Guardar igualmente?', confirm: 'Guardar igualmente', onConfirm: () => doSave('confirmed') });
    else doSave('confirmed');
  };
  return html`<div>
    ${warnings.length ? html`<div class="pad stack" style="gap:8px">${warnings.map((w) => html`<${Notice} kind="warn" icon="alert">${w}</${Notice}>`)}</div>` : null}
    ${image ? html`<div class="pad mt-s"><button class="btn line small" onClick=${() => setShowImg(!showImg)}><${Icon} n="image" s=${18} />${showImg ? 'Ocultar foto' : 'Ver la foto del ticket'}</button>
      ${showImg ? html`<img src=${image} alt="Ticket" style="margin-top:10px;border-radius:16px;max-height:70vh;width:100%;object-fit:contain;background:var(--surface-2)" />` : null}</div>` : null}
    <div class="pad mt-m"><div class="card stack">
      <label class="field"><span class="row-flex" style="gap:6px">${conf.store != null ? html`<i class=${'conf ' + confClass(conf.store)}></i>` : null}Supermercado</span>
        <input class=${'input' + (conf.store != null && conf.store < 0.55 ? ' flagged' : '')} id="pf-store" list="pf-stores" value=${store} placeholder="Dia, Mercadona…" onInput=${(e) => setStore(e.currentTarget.value)} />
        <datalist id="pf-stores">${[...new Set([...stores, ...STORES])].map((s) => html`<option value=${s}></option>`)}</datalist></label>
      <div class="row-flex" style="gap:10px;align-items:flex-end">
        <label class="field" style="flex:1"><span class="row-flex" style="gap:6px">${conf.date != null ? html`<i class=${'conf ' + confClass(conf.date)}></i>` : null}Fecha</span><input class=${'input' + (conf.date != null && conf.date < 0.55 ? ' flagged' : '')} id="pf-date" type="date" value=${date} max=${today()} onInput=${(e) => { setDate(e.currentTarget.value); setMonth(ym(e.currentTarget.value)); }} /></label>
        <label class="field" style="flex:1"><span>Cuenta para</span><select class="select" id="pf-month" value=${month} onChange=${(e) => setMonth(e.currentTarget.value)}>${[-1, 0, 1].map((d) => shiftMonth(ym(date), d)).map((m) => html`<option value=${m}>${monthLabel(m)}</option>`)}</select></label>
      </div>
      <label class="field"><span class="row-flex" style="gap:6px">${conf.total != null ? html`<i class=${'conf ' + confClass(conf.total)}></i>` : null}Total pagado (€)</span><input class=${'input' + (conf.total != null && conf.total < 0.55 ? ' flagged' : '')} id="pf-total" inputmode="decimal" placeholder=${sumLines ? amountInput(sumLines) + ' (suma de productos)' : '0,00'} value=${total} onInput=${(e) => setTotal(e.currentTarget.value)} /></label>
      <div class=${'recon ' + (diff == null || Math.abs(diff) <= 0.05 ? 'ok' : 'bad')}><${Icon} n=${diff == null || Math.abs(diff) <= 0.05 ? 'check' : 'alert'} s=${18} />
        <span style="flex:1">${diff == null ? `Los productos suman ${money(sumLines)}` : Math.abs(diff) <= 0.05 ? `Cuadra: los productos suman ${money(sumLines)}` : `Productos ${money(sumLines)} · total ${money(totalV)} · diferencia ${money(Math.abs(diff))}`}</span></div>
    </div></div>
    <div class="g-title">Productos<span class="count">${valid.length}${toReview ? ` · ${toReview} por revisar` : ''}</span></div>
    <div class="group" style="margin:0 var(--gutter)">${lines.map((l) => html`<${LineEditor} key=${l.id} l=${l} onChange=${(p) => upd(l.id, p)}
      onRemove=${() => setLines((ls) => (ls.length > 1 ? ls.filter((x) => x.id !== l.id) : [blankLine()]))}
      onDup=${() => setLines((ls) => { const i = ls.findIndex((x) => x.id === l.id); const c = ls.slice(); c.splice(i + 1, 0, { ...l, id: uid('ln') }); return c; })} />`)}</div>
    <div class="pad mt-m"><button class="btn ghost block" onClick=${() => setLines((ls) => [...ls, blankLine()])}><${Icon} n="plus" />Añadir producto</button></div>
    ${rawText ? html`<div class="pad mt-m"><button class="link" onClick=${() => setShowRaw(!showRaw)}>${showRaw ? 'Ocultar' : 'Ver'} el texto leído</button>${showRaw ? html`<pre style="white-space:pre-wrap;font-size:12px;background:var(--surface-2);padding:12px;border-radius:12px;max-height:300px;overflow:auto">${rawText}</pre>` : null}</div>` : null}
    <div class="bar" style="position:sticky;bottom:0;margin-top:20px">
      <button class="btn ghost" style="flex:0 0 auto" onClick=${() => { if (!valid.length) { toast('Añade al menos un producto'); return; } doSave('draft'); }}>Borrador</button>
      <button class="btn" onClick=${save}>${mode === 'review' ? 'Guardar compra' : 'Guardar'}${valid.length ? ` · ${money(totalV || sumLines)}` : ''}</button>
    </div>
  </div>`;
}

function afterSave(saved, status, fromTicket, before) {
  if (status === 'draft') { back(); toast('Guardado como borrador', { ok: true }); return; }
  // did this purchase take the month over its budget? The companion says so (once a day at most)
  let over = false;
  try { if (before && saved.month === before.month) over = budgetCheck(before, monthStats(saved.month)); } catch (_) {}
  if (over) { replaceTop('purchase', { id: saved.id }); toast('Compra guardada', { ok: true }); return; }
  const hasMascot = meta().mascot.kind && meta().mascot.visible !== false;
  replaceTop('purchase', { id: saved.id });
  if (fromTicket || saved.lines.length >= 5) {
    const msg = saved.savings > 0.5 ? say('saved', { amount: saved.savings }) : say('purchase');
    celebrate({ title: 'Compra guardada', text: `${msg.text}${hasMascot ? '' : ''}`, expr: msg.expr, pts: 10, primary: { label: 'Ver qué cocinar', run: () => go('recetas') }, secondary: { label: 'Ver compra', run: () => {} } });
  } else toast('Compra guardada', { ok: true });
}

export function PurchaseEditScreen({ id, month, prefill }) {
  const existing = id ? S.purchases[id] : null;
  const initial = useMemo(() => existing ? { ...existing } : prefill || { month: month || thisMonth(), date: month && month !== thisMonth() ? `${month}-01` : today(), lines: [] }, [id]);
  return html`<${Screen} title=${existing ? (existing.status === 'draft' ? 'Borrador' : 'Editar compra') : 'Nueva compra'}>
    <${PurchaseForm} initial=${initial} mode="manual" onSaved=${(s, st, before) => (existing && existing.status !== 'draft' ? (back(), toast('Cambios guardados', { ok: true })) : afterSave(s, st, false, before))} />
  </${Screen}>`;
}

// ================================================================== ticket import
const SAMPLE = 'img/sample-ticket.jpg';
export function TicketScreen() {
  const [step, setStep] = useState('source');
  const [prog, setProg] = useState({ text: '', progress: null });
  const [img, setImg] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [text, setText] = useState('');
  const [claude, setClaude] = useState(null);
  const lastBlob = useRef(null);
  const ctl = useRef(null);
  useEffect(() => { claudeVision().then((s) => setClaude(!!s)); }, []);
  const onDevice = deviceOcr();
  // photos need a reader: Claude (inside Claude) or the on-device OCR (installed app)
  const photos = onDevice || claude !== false;
  const run = async (kind, file, prefer) => {
    setError(null); setStep('processing'); setProg({ text: 'Preparando…', progress: null });
    ctl.current = new AbortController();
    try {
      let r;
      if (kind === 'image') { lastBlob.current = file; setImg(URL.createObjectURL(file)); r = await readImage(file, { onProgress: setProg, signal: ctl.current.signal, prefer }); }
      else if (kind === 'pdf') { setImg(null); r = await readPdf(file, { onProgress: setProg }); }
      else { setImg(null); r = readText(text); }
      setResult(r); setStep('review');
      // the companion notices the ticket it just read (how many products, nothing more)
      if (r && r.lines && r.lines.length) setTimeout(() => companionReacts('scan', { n: r.lines.length }), 700);
    } catch (e) {
      if (e && e.code === 'cancelled') { setStep('source'); return; }
      console.warn(e);
      setError(e && e.message ? e.message : 'No se ha podido leer el ticket.');
      setStep('error');
    }
  };
  const pick = (kind) => (e) => { const f = e.currentTarget.files && e.currentTarget.files[0]; e.currentTarget.value = ''; if (f) run(kind === 'auto' ? (f.type === 'application/pdf' ? 'pdf' : 'image') : kind, f); };
  const sample = async () => { try { const b = await (await fetch(SAMPLE)).blob(); run('image', b); } catch (_) { setError('No se ha podido cargar el ticket de ejemplo.'); setStep('error'); } };

  if (step === 'review' && result) {
    const known = catalog();
    const lines = result.lines.map((l) => {
      const m = matchProduct(l.name);
      const prod = m && m.score >= 0.75 ? m.product : null;
      return { ...l, id: uid('ln'), name: prod ? prod.name : l.name, cat: prod ? prod.cat : l.cat, productId: prod ? prod.id : undefined };
    });
    const initial = {
      store: result.store.value, date: result.date.value, month: ym(result.date.value), total: result.total.value, lines,
      source: result.source === 'claude' || result.provider === 'claude' ? 'ticket-claude' : result.source === 'pdf' ? 'ticket-pdf' : result.source === 'text' ? 'ticket-text' : 'ticket-ocr',
      conf: { store: result.store.confidence, date: result.date.confidence, total: result.total.confidence },
    };
    return html`<${Screen} title="Revisa el ticket">
      <div class="pad"><${Notice} kind="sage" icon="info">${result.provider === 'claude' || result.source === 'claude' ? 'Leído con Claude.' : result.source === 'pdf' ? 'Leído del texto del PDF.' : result.source === 'text' ? 'Leído del texto pegado.' : (isNative() ? 'Leído en tu iPhone con reconocimiento de texto.' : 'Leído en tu móvil con reconocimiento de texto.')} Comprueba lo marcado en amarillo antes de guardar: nada se guarda sin tu confirmación.</${Notice}></div>
      <${PurchaseForm} initial=${initial} mode="review" image=${img} warnings=${result.warnings} rawText=${result.rawText} onSaved=${(s, st, before) => afterSave(s, st, true, before)} />
    </${Screen}>`;
  }
  return html`<div style="display:flex;flex-direction:column;height:100%">
    <${Head} title="Añadir ticket" />
    ${step === 'source' ? html`<div class="scroll no-tabbar"><div class="pad stack" style="gap:16px">
      <div class="src-grid">
        ${photos ? html`<label class="src primary"><${Em} n="camara" s=${48} /><div><b>Hacer una foto</b><br/><small>Ticket estirado, con buena luz y entero en la foto</small></div><input type="file" accept="image/*" capture="environment" onChange=${pick('image')} aria-label="Hacer una foto del ticket" /></label>
        <label class="src"><span class="em-tile"><${Icon} n="image" /></span><div><b>Galería</b><br/><small>Una foto que ya tengas</small></div><input type="file" accept="image/*" onChange=${pick('image')} aria-label="Elegir imagen" /></label>` : null}
        <label class="src"><span class="em-tile"><${Icon} n="file" /></span><div><b>Factura PDF</b><br/><small>De tu compra online</small></div><input type="file" accept="application/pdf,.pdf" onChange=${pick('pdf')} aria-label="Subir PDF" /></label>
        <button class="src" onClick=${() => setStep('text')}><span class="em-tile"><${Icon} n="text" /></span><div><b>Pegar texto</b><br/><small>Del correo del pedido</small></div></button>
        <button class="src" onClick=${() => push('purchase-edit', {})}><span class="em-tile"><${Icon} n="edit" /></span><div><b>A mano</b><br/><small>Escribe los productos</small></div></button>
      </div>
      <${Notice} icon="info">${claude == null ? 'Comprobando el lector disponible…'
        : claude ? (onDevice ? 'Las fotos las lee Claude, con mucha precisión. Si no está disponible, se leen en tu móvil.' : 'Las fotos las lee Claude, con mucha precisión; la primera vez te pedirá permiso.')
        : onDevice ? (isNative() ? 'Las fotos se leen en tu iPhone, sin enviarlas a ningún sitio.' : 'Las fotos se leen en tu propio móvil (sin enviarlas a ningún servidor). La primera vez descarga el lector, unos 6 MB.')
        : 'En esta vista no hay lector de fotos disponible: sube la factura en PDF, pega el texto del pedido o añádela a mano. La app instalada en el móvil lee las fotos sin conexión.'} Después revisas lo leído antes de guardarlo.</${Notice}>
      ${photos ? html`<button class="btn line block" onClick=${sample}><${Icon} n="receipt" s=${19} />Probar con un ticket de ejemplo</button>
      <p class="faint" style="font-size:12.5px;text-align:center">El ticket de ejemplo es ficticio y sirve para ver cómo funciona la lectura.</p>` : null}
    </div></div>` : null}
    ${step === 'text' ? html`<div class="scroll no-tabbar"><div class="pad stack">
      <p class="muted">Pega el texto del ticket o del correo de tu pedido online.</p>
      <textarea class="input" id="ticket-text" rows="12" placeholder="LECHE ENTERA 0,89&#10;2 YOGUR GRIEGO 0,55 1,10&#10;TOTAL 1,99" value=${text} onInput=${(e) => setText(e.currentTarget.value)}></textarea>
      <button class="btn block" disabled=${text.trim().length < 6} onClick=${() => run('text')}>Leer texto</button>
    </div></div>` : null}
    ${step === 'processing' ? html`<div class="proc">
      ${img ? html`<div class="scanline"><img src=${img} alt="" /></div>` : html`<${Mascot} expr="think" act="ticket" />`}
      <div><b style="font-size:18px">${prog.text || 'Leyendo…'}</b>${prog.progress != null ? html`<p class="muted num">${Math.round(prog.progress * 100)} %</p>` : null}</div>
      ${prog.progress != null ? html`<div style="width:220px"><div class="meter thin"><i style=${`width:${Math.round(prog.progress * 100)}%`}></i></div></div>` : null}
      <button class="btn ghost small" onClick=${() => { ctl.current && ctl.current.abort(); setStep('source'); }}>Cancelar</button>
    </div>` : null}
    ${step === 'error' ? html`<div class="proc"><${Mascot} expr="think" /><b style="font-size:18px">No he podido leerlo</b><p class="muted">${error}</p>
      <div class="btn-row" style="width:100%">${lastBlob.current && claude && onDevice ? html`<button class="btn ghost" onClick=${() => run('image', lastBlob.current, 'device')}>Leer en el móvil</button>` : null}<button class="btn ghost" onClick=${() => setStep('source')}>Probar otra vez</button><button class="btn" onClick=${() => replaceTop('purchase-edit', {})}>Añadir a mano</button></div></div>` : null}
  </div>`;
}
