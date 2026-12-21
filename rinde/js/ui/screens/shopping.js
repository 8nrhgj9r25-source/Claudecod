// Rinde — shopping mode (big targets, one hand, no distractions) and the one-minute pantry review.
import { html, useState, useEffect, useRef } from '../h.js';
import { Head, Em, EmTile, Icon, Meter, Mascot, Sheet, Confirm, CartPic, Obj } from '../kit.js';
import { push, back, openSheet, closeSheet, toast, replaceTop, celebrate } from '../nav.js';
import { S, meta, all } from '../../core/store.js';
import { money, plural } from '../../core/util.js';
import { CAT, ING } from '../../data/catalog.js';
import { listRows, listTotals, toggle, removeItem } from '../../domain/list.js';
import { maybeOutRows, confirmHave, markLow, markOut, freshnessText } from '../../domain/pantry.js';
import { addToList } from '../../domain/list.js';
import { qtyLabel } from '../../domain/units.js';
import { logEvent } from '../../domain/game.js';
import { pantryReviewed } from '../../actions.js';
import { today } from '../../core/util.js';
import { haptic } from '../../core/platform.js';
import { cartArt } from '../../mascot/assets.js';

const emojiOfItem = (it) => (it.key && ING[it.key] ? ING[it.key].emoji : (CAT[it.cat] || CAT.otros).emoji);

export function ShoppingScreen() {
  const rows = listRows();
  const t = listTotals();
  const wake = useRef(null);
  useEffect(() => {
    (async () => { try { if (navigator.wakeLock) wake.current = await navigator.wakeLock.request('screen'); } catch (_) {} })();
    return () => { try { wake.current && wake.current.release(); } catch (_) {} };
  }, []);
  const pending = rows.filter((r) => !r.checked);
  const done = rows.filter((r) => r.checked);
  const groups = [];
  for (const r of pending) { const g = groups[groups.length - 1]; if (g && g.cat === r.cat) g.items.push(r); else groups.push({ cat: r.cat, items: [r] }); }
  const finish = () => {
    const checked = all('list').filter((i) => i.checked);
    if (!checked.length) { back(); return; }
    logEvent('list-done');
    const lines = checked.map((i) => ({ name: i.name, cat: i.cat, qty: i.unit === 'ud' && i.qty ? i.qty : 1, unitPrice: i.est && i.est.kind === 'historical' ? round(i.est.price / (i.unit === 'ud' && i.qty ? i.qty : 1)) : null, discount: 0, productId: i.productId || undefined, review: true }));
    openSheet(() => html`<${Sheet} title="¡Compra terminada!">
      <p class="muted" style="margin-bottom:14px">Has cogido ${plural(checked.length, 'producto', 'productos')}. Registra la compra para que cuente en tu mes y actualice la despensa y los precios.</p>
      <div class="stack">
        <button class="btn block" onClick=${() => { closeSheet(); checked.forEach((i) => removeItem(i.id)); replaceTop('ticket'); }}><${Icon} n="camera" />Escanear el ticket</button>
        <button class="btn ghost block" onClick=${() => { closeSheet(); checked.forEach((i) => removeItem(i.id)); replaceTop('purchase-edit', { prefill: { source: 'list', lines, store: (meta().profile.stores || [])[0] || '' } }); }}>Añadirla a partir de la lista</button>
        <button class="btn line block" onClick=${() => { closeSheet(); back(); }}>Ahora no</button>
      </div></${Sheet}>`);
  };
  // the companion runs with its felt cart along the progress bar
  const runner = meta().mascot.visible !== false && meta().mascot.kind ? cartArt(meta().mascot.kind, 'carrera') : null;
  return html`<div class="shop" style="display:flex;flex-direction:column;height:100%">
    <${Head} title="Modo compra" right=${html`<button class="btn small" onClick=${finish}>Terminar</button>`} />
    <div class="pad" style="padding-bottom:10px"><div class="row-flex" style="font-weight:650"><span style="flex:1">${t.checked} de ${t.count} en el carro</span><span class="muted">${t.checkedEst ? `llevas ≈ ${money(t.checkedEst)}` : ''}</span></div><div class="mt-s shop-track">${runner && t.count ? html`<img class="shop-runner" src=${runner.small} alt="" aria-hidden="true" decoding="async" style=${`--p:${(t.checked / t.count).toFixed(3)}`} onError=${(e) => { e.currentTarget.style.display = 'none'; }} />` : null}<${Meter} pct=${t.count ? t.checked / t.count : 0} /></div></div>
    <div class="scroll no-tabbar" style="flex:1">
      ${!pending.length ? html`<div class="empty">${meta().mascot.kind && meta().mascot.visible !== false ? html`<${CartPic} which="saludo" height=${170} />` : html`<${Obj} name="carrito" size=${96} />`}<h3>¡Todo en el carro!</h3><p>Cuando pagues, registra la compra para tenerla en tu mes.</p><button class="btn" onClick=${finish}>Terminar compra</button></div>` : null}
      ${groups.map((g) => html`<div><div class="g-title" style="position:sticky;top:0;background:var(--bg);z-index:2"><${Em} n=${(CAT[g.cat] || CAT.otros).emoji} s=${22} />${(CAT[g.cat] || CAT.otros).name}<span class="count">${g.items.length}</span></div>
        <div class="group" style="margin:0 var(--gutter)">${g.items.map((it) => html`<button class="list-row" style="width:100%;text-align:left" key=${it.id} onClick=${() => { if (!it.checked) haptic(); toggle(it.id); }}>
          <span class=${'check big' + (it.checked ? ' on' : '')}><${Icon} n="check" s=${22} w=${3} /></span><${EmTile} n=${emojiOfItem(it)} s=${28} />
          <div class="li-main"><div class="li-title">${it.name}</div>${it.qty != null || it.note ? html`<div class="li-sub" style="font-size:14.5px">${it.qty != null ? qtyLabel(it.qty, it.unit) || it.qty : ''}${it.note ? (it.qty != null ? ' · ' : '') + it.note : ''}</div>` : null}</div>
          ${it.est ? html`<div class="li-end"><b>${money(it.est.price)}</b></div>` : null}</button>`)}</div></div>`)}
      ${done.length ? html`<div class="mt-m"><div class="g-title">En el carro<span class="count">${done.length}</span></div><div class="group" style="margin:0 var(--gutter)">${done.map((it) => html`<button class="list-row done" style="width:100%;text-align:left" key=${it.id} onClick=${() => { if (!it.checked) haptic(); toggle(it.id); }}><span class="check big on"><${Icon} n="check" s=${22} w=${3} /></span><div class="li-main"><div class="li-title">${it.name}</div></div></button>`)}</div></div>` : null}
    </div>
  </div>`;
}
const round = (x) => Math.round(x * 100) / 100;

export function PantryReviewScreen() {
  const [queue] = useState(() => maybeOutRows().slice(0, 40).map((r) => r.id));
  const [i, setI] = useState(0);
  const [anim, setAnim] = useState('');
  const [stats, setStats] = useState({ have: 0, low: 0, out: 0 });
  const id = queue[i];
  const r = id && maybeOutRows().concat(all('pantry')).find((x) => x.id === id);
  const decide = (kind) => {
    if (!id || anim) return;
    setAnim(kind === 'have' ? 'go-r' : kind === 'out' ? 'go-l' : 'go-d');
    setTimeout(() => {
      if (kind === 'have') confirmHave(id); else if (kind === 'low') markLow(id); else { markOut(id); }
      setStats((s) => ({ ...s, [kind]: s[kind] + 1 }));
      setAnim(''); setI(i + 1);
    }, 230);
  };
  const finished = i >= queue.length;
  useEffect(() => { if (finished && queue.length) pantryReviewed(stats.have + stats.low + stats.out); }, [finished]);
  const outIds = () => all('pantry').filter((p) => p.status === 'out' && p.outAt === today());
  return html`<div style="display:flex;flex-direction:column;height:100%">
    <${Head} title="Revisar despensa" right=${html`<span class="muted num" style="width:40px;text-align:right;font-weight:650">${Math.min(i + 1, queue.length)}/${queue.length}</span>`} />
    ${finished ? html`<div class="triage"><div class="tcard">${meta().mascot.kind ? html`<${Mascot} expr="celebrate" size=${120} />` : html`<${Obj} name="nevera" size=${90} emoji="check" />`}<h2>¡Despensa al día!</h2>
      <p class="muted">${stats.have} confirmados · ${stats.low} quedan poco · ${stats.out} se acabaron</p>
      ${stats.out ? html`<button class="btn block mt-s" onClick=${() => { const outs = outIds(); addToList(outs.map((p) => ({ name: p.name, productId: p.productId, key: p.key, cat: p.cat, source: { type: 'pantry', label: 'Se acabó' } }))); toast(`${outs.length} añadidos a la lista`); back(); }}>Añadir los ${stats.out} que se acabaron a la lista</button>` : null}
      <button class="btn ghost block" onClick=${back}>Hecho</button></div></div>`
    : html`<div class="triage">
      <p class="muted" style="text-align:center;max-width:300px">¿Sigue en tu casa? Responde rápido: no hace falta ser exacto.</p>
      ${r ? html`<div class=${'tcard ' + anim} key=${id}><${Em} n=${r.key && ING[r.key] ? ING[r.key].emoji : (CAT[r.cat] || CAT.otros).emoji} s=${96} /><h2>${r.name}</h2><p class="muted">${freshnessText(r)}</p></div>` : null}
      <div class="tri-btns">
        <button onClick=${() => decide('out')}><${Em} n="reciclar" s=${32} />Se acabó</button>
        <button onClick=${() => decide('low')}><${Em} n="reloj-arena" s=${32} />Queda poco</button>
        <button onClick=${() => decide('have')}><${Em} n="check" s=${32} />Lo tengo</button>
      </div>
      <button class="link" onClick=${() => setI(i + 1)}>No lo sé, saltar</button>
    </div>`}
  </div>`;
}
