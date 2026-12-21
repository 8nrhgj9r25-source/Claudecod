// Rinde — optional online prices (Tracce, through the person's own price server): settings, a search in
// Precios, the «Comparar supermercados» screen for the shopping list and a card in Gastar menos.
//
// Rules the screens keep:
//  • nothing is fetched on its own: every request starts with a tap, and the number of requests is shown first
//  • a price from Tracce always says where it comes from: source, format, when it was consulted, when the
//    price last changed and the Sandbox delay; it is the online price of the warehouse that delivers to the
//    postal code, not the shelf price of a shop
//  • Tracce prices never replace what the person paid: they are not saved into purchases or price history
//  • if anything fails, the rest of Rinde works as before (tickets, notes, offline)
import { html, useState } from '../h.js';
import { Screen, Em, EmTile, Icon, Tag, Sheet, Switch, Notice, Stepper, Seg } from '../kit.js';
import { push, openSheet, closeSheet, toast } from '../nav.js';
import { meta, setMeta, setSettings } from '../../core/store.js';
import { norm, plural } from '../../core/util.js';
import { ING } from '../../data/catalog.js';
import { listRows, updateItem } from '../../domain/list.js';
import { compareBasket, rangeText } from '../../domain/basket.js';
import { chainName, provenance, STATUS_LABEL, ERROR_TEXT, sizeOf, tagsOf, suggestLinks } from '../../domain/tracce.js';
import { TRACCE_ENDPOINT } from '../../config.js';
import { clientFor, isOn, getToken, setToken, session, validEndpoint, validPostalCode, TracceError } from '../../core/tracce.js';

export const tracceCfg = () => { const t = meta().settings.tracce || {}; return { enabled: false, postalCode: '', ...t, endpoint: t.endpoint || TRACCE_ENDPOINT }; };
/** a free server may be asleep: the first request of the session waits for it (and says so after a moment) */
async function ready(cl, onWait) {
  if (cl.awake) return;
  const t = setTimeout(() => onWait && onWait(), 1200);
  try { await cl.wake(); } finally { clearTimeout(t); }
}
const WAKING = 'Conectando con el servidor de precios… La primera vez puede tardar hasta un minuto.';
const errText = (e) => ERROR_TEXT[(e && e.code) || 'upstream'] || ERROR_TEXT.upstream;
const eur = (c) => (c / 100).toFixed(2).replace('.', ',') + ' €';
const perText = (o) => (o.perUnitCents ? `${eur(o.perUnitCents)}/${o.perUnitRef === 'l' ? 'l' : 'kg'}` : null);
const qtyText = (q, u) => (u === 'g' ? (q >= 1000 ? `${String(q / 1000).replace('.', ',')} kg` : `${q} g`) : u === 'ml' ? (q >= 1000 ? `${String(q / 1000).replace('.', ',')} l` : `${q} ml`) : `${q} ud`);
const sizeText = (p) => { const s = sizeOf(p).size; return s ? qtyText(s.qty, s.unit) : 'formato sin indicar'; };

// ------------------------------------------------------------------ settings
export function TracceSheet() {
  const c = tracceCfg();
  const [on, setOn] = useState(!!c.enabled);
  const [endpoint, setEndpoint] = useState(c.endpoint || '');
  // with a server fixed in the build, the field starts filled and testers only type their code
  const [token, setTok] = useState(getToken());
  const [cp, setCp] = useState(c.postalCode || '');
  const [test, setTest] = useState(null);
  const okUrl = !endpoint || validEndpoint(endpoint);
  const okCp = !cp || validPostalCode(cp);
  const save = () => {
    if (on && (!validEndpoint(endpoint) || !validPostalCode(cp))) { toast('Revisa la dirección del servidor y el código postal'); return; }
    setToken(token.trim());
    setSettings({ tracce: { enabled: on, endpoint: endpoint.trim(), postalCode: cp.trim() } });
    closeSheet(); toast(on ? 'Precios online activados' : 'Precios online desactivados');
  };
  const probe = async () => {
    setTest({ busy: true });
    setToken(token.trim());
    const cl = clientFor({ endpoint: endpoint.trim() });
    try {
      await ready(cl, () => setTest({ busy: true, waking: true }));
      const h = await cl.health();
      if (!h || !h.ok) throw new TracceError('upstream');
      const st = await cl.status();
      session.status = st;
      setTest({ ok: true, configured: h.configured, chains: st.chains, service: st.service });
    } catch (e) { setTest({ error: e }); }
  };
  return html`<${Sheet} title="Precios online" icon=${html`<${EmTile} n="tienda" />`} foot=${html`<button class="btn ghost" onClick=${() => closeSheet()}>Cancelar</button><button class="btn" onClick=${save}>Guardar</button>`}>
    <div class="stack">
      <div class="row-flex" style="gap:12px"><div style="flex:1"><b>Usar precios de supermercados</b><div class="muted" style="font-size:13.5px">Opcional y en pruebas. Sin esto, Rinde funciona igual con tus tickets.</div></div><${Switch} on=${on} onChange=${setOn} label="Usar precios online" /></div>
      <label class="field"><span>Servidor de precios</span><input class=${'input' + (okUrl ? '' : ' bad')} id="tr-endpoint" type="url" inputmode="url" autocomplete="off" placeholder=${TRACCE_ENDPOINT || 'https://…'} value=${endpoint} onInput=${(e) => setEndpoint(e.currentTarget.value)} /></label>
      <label class="field"><span>Código de acceso</span><input class="input" id="tr-token" type="password" autocomplete="off" placeholder="El que te dé quien gestiona el servidor" value=${token} onInput=${(e) => setTok(e.currentTarget.value)} /></label>
      <label class="field"><span>Tu código postal</span><input class=${'input' + (okCp ? '' : ' bad')} id="tr-cp" inputmode="numeric" maxlength="5" placeholder="39003" value=${cp} onInput=${(e) => setCp(e.currentTarget.value.replace(/\D/g, ''))} /></label>
      <button class="btn soft" disabled=${!validEndpoint(endpoint) || (test && test.busy)} onClick=${probe}><${Icon} n="cloud" s=${18} />${test && test.busy ? 'Probando…' : 'Probar conexión'}</button>
      ${test && test.waking ? html`<p class="muted tr-hint">${WAKING}</p>` : null}
      ${test && test.error ? html`<${Notice} kind="warn" icon="alert">${errText(test.error)}${test.error.code === 'unreachable' ? ' Si el servidor funciona, comprueba que admite esta app (orígenes permitidos).' : ''}</${Notice}>` : null}
      ${test && test.ok ? html`<div class="card flat tr-test"><b>${test.configured ? 'El servidor responde y tiene acceso a Tracce' : 'El servidor responde, pero aún no tiene la clave de Tracce'}</b>
        <ul>${test.chains.map((ch) => html`<li><span>${ch.name}</span><${Tag} kind=${ch.status === 'upToDate' ? 'sage' : ch.status === 'stale' ? 'terra' : 'sand'}>${STATUS_LABEL[ch.status] || ch.status}</${Tag}></li>`)}</ul>
        <p class="faint" style="font-size:12.5px">El estado no gasta consultas. Las cadenas desactualizadas no entran en las comparaciones.</p></div>` : null}
      <p class="faint" style="font-size:12.5px">Los precios vienen de Tracce a través de tu servidor; la clave de Tracce nunca está en el móvil. Son precios online del almacén que reparte en tu código postal, llegan con 7 días de retraso en el plan de pruebas y nunca cambian lo que pagaste. El código de acceso se guarda solo en este dispositivo y no va en las copias exportadas.</p>
    </div>
  </${Sheet}>`;
}

// ------------------------------------------------------------------ pieces
function Provenance({ o }) {
  const p = provenance(o);
  return html`<p class="tr-prov">${[p.source, o.size ? qtyText(o.size.qty, o.size.unit) + (o.approx ? ' aprox.' : '') : 'formato sin indicar', p.consulted, p.changed, p.delay].filter(Boolean).join(' · ')}<br />${p.channel}</p>`;
}
function ErrorNote({ e }) {
  return html`<${Notice} kind="warn" icon="alert">${errText(e)}${e && e.retryAfter ? ` Espera ${e.retryAfter > 90 ? Math.ceil(e.retryAfter / 60) + ' min' : e.retryAfter + ' s'}.` : ''}</${Notice}>`;
}
const byChain = (items) => { const g = {}; for (const p of items) (g[p.supermarketId] = g[p.supermarketId] || []).push(p); return Object.entries(g); };
const Off = ({ text }) => html`<button class="card flat row-flex press tr-off" onClick=${() => openSheet(TracceSheet)}><${Em} n="tienda" s=${34} /><div style="flex:1;text-align:left"><b>Precios online de supermercados</b><div class="muted" style="font-size:13px">${text}</div></div><${Icon} n="right" className="chev" /></button>`;

// ------------------------------------------------------------------ Precios: search and look up a price
export function TraccePanel() {
  const cfg = tracceCfg();
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [prices, setPrices] = useState({});
  if (!isOn(cfg)) return html`<${Off} text="Opcional: consulta precios online por código postal" />`;
  const cl = clientFor(cfg);
  const search = async (e) => {
    if (e) e.preventDefault();
    if (q.trim().length < 2) return;
    setRes({ busy: true });
    try {
      await ready(cl, () => setRes({ busy: true, waking: true }));
      if (!session.status) { try { session.status = await cl.status(); } catch (_) { /* the search still works without it */ } }
      const r = await cl.search(q, { limit: 24 });
      setRes({ items: r.items });
    } catch (err) { setRes({ error: err }); }
  };
  const look = async (p) => {
    setPrices((x) => ({ ...x, [p.id]: { busy: true } }));
    try { const o = await cl.offerFor(p, cfg.postalCode); setPrices((x) => ({ ...x, [p.id]: { o } })); }
    catch (err) { setPrices((x) => ({ ...x, [p.id]: { error: err } })); }
  };
  const st = session.status;
  return html`<div class="tr-panel">
    <form class="search tr-search" onSubmit=${search}><${Icon} n="search" s=${20} /><input class="input" id="tr-q" type="search" enterkeyhint="search" placeholder=${`Buscar en supermercados de ${cfg.postalCode}`} value=${q} onInput=${(e) => setQ(e.currentTarget.value)} />
      <button class="btn tiny" type="submit" disabled=${q.trim().length < 2 || (res && res.busy)}>Buscar</button></form>
    <p class="faint tr-hint">Cada búsqueda y cada precio es una consulta. Nada se consulta solo.</p>
    ${st && st.chains.length ? html`<div class="tags tr-status">${st.chains.map((ch) => html`<${Tag} kind=${ch.status === 'upToDate' ? 'sage' : ch.status === 'stale' ? 'terra' : 'sand'}>${ch.name}: ${STATUS_LABEL[ch.status] || ch.status}</${Tag}>`)}</div>` : null}
    ${res && res.busy ? html`<p class="muted tr-hint">${res.waking ? WAKING : 'Buscando…'}</p>` : null}
    ${res && res.error ? html`<${ErrorNote} e=${res.error} />` : null}
    ${res && res.items && !res.items.length ? html`<p class="muted tr-hint">Sin resultados para «${q}».</p>` : null}
    ${res && res.items && res.items.length ? byChain(res.items).map(([ch, items]) => html`<div class="tr-chain"><div class="g-title">${chainName(ch)}${st && st.exclude[ch] ? html` <${Tag} kind="terra">desactualizado</${Tag}>` : null}</div>
      <div class="group" style="margin:0 var(--gutter)">${items.slice(0, 6).map((p) => { const pr = prices[p.id]; return html`<div class="li tr-item">
        <div class="li-main"><div class="li-title">${p.name}</div><div class="li-sub">${sizeText(p)}${p.brand && p.brand.name ? ' · ' + p.brand.name : ''}</div>
          ${pr && pr.o ? html`<div class="tr-price"><b>${eur(pr.o.priceCents)}</b>${perText(pr.o) ? html`<small>${perText(pr.o)}</small>` : null}${pr.o.available ? null : html`<${Tag} kind="terra">no disponible</${Tag}>`}</div>${pr.o.kind === 'bulk' ? html`<p class="tr-prov">Se vende al peso: lo que pagues depende de lo que pese.</p>` : null}${pr.o.drained ? html`<p class="tr-prov">Peso escurrido: ${qtyText(pr.o.drained.qty, 'g')}.</p>` : null}<${Provenance} o=${pr.o} />` : null}
          ${pr && pr.o === null ? html`<p class="muted tr-hint">Sin precio para tu código postal.</p>` : null}
          ${pr && pr.error ? html`<${ErrorNote} e=${pr.error} />` : null}</div>
        ${!pr || pr.error ? html`<button class="btn tiny soft" onClick=${() => look(p)}>Ver precio</button>` : pr.busy ? html`<span class="muted" style="font-size:13px">…</span>` : null}
      </div>`; })}</div></div>`) : null}
  </div>`;
}

// ------------------------------------------------------------------ the shopping list against several chains
const lineKey = (it) => (it.key ? 'k:' + it.key : 'n:' + norm(it.name));
const links = () => meta().tracceLinks || {};
/** what is kept of a product the person linked: the catalogue fields needed to read its format, no prices */
const snap = (p) => ({ id: p.id, supermarketId: p.supermarketId, name: p.name, ean: p.ean || null, brand: p.brand && p.brand.name ? { name: p.brand.name } : null, unitSize: p.unitSize, referenceFormat: p.referenceFormat, category: p.category ? { name: p.category.name } : null, subcategory: p.subcategory ? { name: p.subcategory.name } : null, isPack: !!p.isPack, isAvailable: p.isAvailable !== false });
function dietFor(it) {
  const d = meta().profile.diets || [];
  const ing = it.key ? ING[it.key] : null;
  const req = [];
  if (d.includes('singluten') && ing && ing.gluten) req.push('sin-gluten');
  if (d.includes('sinlactosa') && ing && ing.dairy) req.push('sin-lactosa');
  return req;
}

function LinkSheet({ itemId }) {
  const cfg = tracceCfg();
  const it = listRows().find((r) => r.id === itemId);
  const key = it ? lineKey(it) : null;
  const saved = (key && links()[key]) || { products: {}, accept: [] };
  const [q, setQ] = useState(it ? it.name : '');
  const [res, setRes] = useState(null);
  const [pick, setPick] = useState({ ...(saved.products || {}) });
  const [accept, setAccept] = useState(saved.accept || []);
  const [qty, setQty] = useState(it && it.qty != null ? it.qty : 1);
  const [unit, setUnit] = useState(it && it.unit ? it.unit : 'ud');
  if (!it) return html`<${Sheet} title="Producto"><p class="muted">Este producto ya no está en la lista.</p></${Sheet}>`;
  const cl = clientFor(cfg);
  const search = async (e) => { if (e) e.preventDefault(); setRes({ busy: true }); try { await ready(cl, () => setRes({ busy: true, waking: true })); setRes({ items: (await cl.search(q, { limit: 30 })).items }); } catch (err) { setRes({ error: err }); } };
  const toggle = (p) => setPick((x) => { const y = { ...x }; if (y[p.supermarketId] && y[p.supermarketId].id === p.id) delete y[p.supermarketId]; else y[p.supermarketId] = snap(p); return y; });
  const specials = [...new Set(Object.values(pick).flatMap((p) => tagsOfName(p.name)))];
  const save = () => {
    updateItem(it.id, { qty: Number(qty) || 1, unit });
    setMeta({ tracceLinks: { ...links(), [key]: { products: pick, accept: accept.filter((t) => specials.includes(t)), reviewedAt: Date.now() } } });
    closeSheet(); toast(Object.keys(pick).length ? `Enlazado en ${plural(Object.keys(pick).length, 'cadena', 'cadenas')}` : 'Enlaces quitados', { ok: Object.keys(pick).length > 0 });
  };
  return html`<${Sheet} title=${it.name} icon=${html`<${EmTile} n="lupa" />`} foot=${html`<button class="btn ghost" onClick=${() => closeSheet()}>Cancelar</button><button class="btn" onClick=${save}>Guardar</button>`}>
    <div class="stack">
      <div class="row-flex"><b style="flex:1">Cantidad que necesitas</b><${Stepper} value=${Number(qty) || 1} min=${unit === 'ud' ? 1 : 50} max=${unit === 'ud' ? 99 : 10000} step=${unit === 'ud' ? 1 : 50} onChange=${setQty} label=${(v) => qtyText(v, unit)} /></div>
      <div class="chips wrap" style="padding:0">${[['ud', 'Unidades'], ['g', 'Gramos'], ['ml', 'Mililitros']].map(([u, l]) => html`<button class=${'chip' + (unit === u ? ' on' : '')} onClick=${() => { setUnit(u); setQty(u === 'ud' ? 1 : 500); }}>${l}</button>`)}</div>
      ${unit === 'ud' ? html`<p class="faint" style="font-size:12.5px">Para comparar formatos distintos (bolsas de 460 g y de 820 g, por ejemplo) indica gramos o mililitros.</p>` : null}
      <form class="search tr-search" onSubmit=${search} style="margin:0"><${Icon} n="search" s=${20} /><input class="input" id="tr-link-q" type="search" value=${q} onInput=${(e) => setQ(e.currentTarget.value)} /><button class="btn tiny" type="submit" disabled=${q.trim().length < 2 || (res && res.busy)}>Buscar</button></form>
      <p class="faint" style="font-size:12.5px">Elige como mucho uno por cadena: el mismo producto o uno equivalente que te sirva. Una búsqueda es una consulta.</p>
      ${res && res.error ? html`<${ErrorNote} e=${res.error} />` : null}
      ${res && res.busy ? html`<p class="muted">${res.waking ? WAKING : 'Buscando…'}</p>` : null}
      ${res && res.items ? byChain(res.items).map(([ch, items]) => html`<div><div class="g-title" style="padding-left:0">${chainName(ch)}</div><div class="group">${items.slice(0, 8).map((p) => { const on = pick[ch] && pick[ch].id === p.id; return html`<button class=${'li tr-pick' + (on ? ' on' : '')} role="radio" aria-checked=${on} onClick=${() => toggle(p)}>
        <span class=${'check' + (on ? ' on' : '')}><${Icon} n="check" s=${15} w=${3} /></span><div class="li-main"><div class="li-title">${p.name}</div><div class="li-sub">${sizeText(p)}${tagsOfName(p.name).length ? ' · ' + tagsOfName(p.name).join(', ') : ''}</div></div></button>`; })}</div></div>`) : null}
      ${Object.keys(pick).length ? html`<div><div class="g-title" style="padding-left:0">Enlazados</div><div class="tags">${Object.values(pick).map((p) => html`<${Tag} kind="sage">${chainName(p.supermarketId)}: ${p.name.length > 34 ? p.name.slice(0, 33) + '…' : p.name}</${Tag}>`)}</div></div>` : null}
      ${specials.map((t) => html`<label class="row-flex tr-accept"><input type="checkbox" checked=${accept.includes(t)} onChange=${(e) => setAccept((a) => (e.currentTarget.checked ? [...a, t] : a.filter((x) => x !== t)))} /><span>Acepto la versión <b>${t.replace(/-/g, ' ')}</b> en lugar de la normal</span></label>`)}
      ${dietFor(it).length ? html`<${Notice} icon="info">Por tu perfil solo contarán productos ${dietFor(it).map((t) => t.replace(/-/g, ' ')).join(' y ')}.</${Notice}>` : null}
    </div>
  </${Sheet}>`;
}
const tagsOfName = tagsOf;

const REASON = {
  'sin-precio': 'sin precio', 'no-disponible': 'no disponible', 'sin-equivalencia-revisada': 'sin producto enlazado', 'formato-no-comparable': 'formato no comparable: indica gramos o litros',
};
const reasonText = (r) => REASON[r] || (r.startsWith('especial-sin-confirmar:') ? `${r.split(':')[1].replace(/-/g, ' ')} sin confirmar` : r.startsWith('no-cumple:') ? `no es ${r.split(':')[1].replace(/-/g, ' ')}` : r.startsWith('evitar:') ? 'lo evitas' : r);

// «Buscar coincidencias»: one search per unlinked line, a suggestion per chain, and the person keeps what fits
function SuggestSheet({ found, missed, error }) {
  const [on, setOn] = useState(() => Object.fromEntries(found.map((f) => [f.row.id, Object.fromEntries(Object.keys(f.picks).map((c) => [c, true]))])));
  const n = found.reduce((a, f) => a + Object.values(on[f.row.id] || {}).filter(Boolean).length, 0);
  const save = () => {
    const L = { ...links() };
    let lines = 0;
    for (const f of found) {
      const chosen = Object.entries(f.picks).filter(([c]) => on[f.row.id] && on[f.row.id][c]);
      if (!chosen.length) continue;
      const key = lineKey(f.row);
      const prev = L[key] || { products: {}, accept: [] };
      L[key] = { ...prev, products: { ...(prev.products || {}), ...Object.fromEntries(chosen.map(([c, p]) => [c, snap(p)])) }, reviewedAt: Date.now() };
      lines++;
    }
    setMeta({ tracceLinks: L });
    closeSheet(); toast(lines ? `${plural(lines, 'producto enlazado', 'productos enlazados')}` : 'Sin cambios', { ok: lines > 0 });
  };
  const flip = (id, c) => setOn((x) => ({ ...x, [id]: { ...(x[id] || {}), [c]: !(x[id] && x[id][c]) } }));
  return html`<${Sheet} title="Coincidencias" icon=${html`<${EmTile} n="lupa" />`} foot=${html`<button class="btn ghost" onClick=${() => closeSheet()}>Cancelar</button><button class="btn" disabled=${!n} onClick=${save}>Guardar ${n || ''}</button>`}>
    <div class="stack">
      <p class="muted" style="font-size:13.5px">Revisa cada propuesta: deja marcadas las que sean el mismo producto o uno que te sirva. Lo que no marques no se compara.</p>
      ${error ? html`<${ErrorNote} e=${error} />` : null}
      ${found.map((f) => html`<div class="tr-sug"><b>${f.row.name}</b>
        ${Object.entries(f.picks).map(([c, p]) => { const ok = on[f.row.id] && on[f.row.id][c]; return html`<button class=${'li tr-pick' + (ok ? ' on' : '')} role="checkbox" aria-checked=${!!ok} onClick=${() => flip(f.row.id, c)}>
          <span class=${'check' + (ok ? ' on' : '')}><${Icon} n="check" s=${15} w=${3} /></span><div class="li-main"><div class="li-title">${p.name}</div><div class="li-sub">${chainName(c)} · ${sizeText(p)}</div></div></button>`; })}</div>`)}
      ${missed.length ? html`<p class="faint" style="font-size:12.5px">Sin coincidencias claras: ${missed.map((r) => r.name).join(', ')}. Puedes enlazarlos a mano.</p>` : null}
    </div>
  </${Sheet}>`;
}

export function CompareScreen() {
  const cfg = tracceCfg();
  const [run, setRun] = useState(session.lastComparison ? { done: session.lastComparison } : null);
  const [tier, setTier] = useState(2);
  const rows = listRows().filter((r) => !r.checked);
  const L = links();
  const linked = rows.filter((r) => L[lineKey(r)] && Object.keys(L[lineKey(r)].products || {}).length);
  const calls = linked.reduce((s, r) => s + Object.keys(L[lineKey(r)].products).length, 0);
  const unlinked = rows.filter((r) => !linked.includes(r));
  const [sug, setSug] = useState(null);
  const suggest = async () => {
    const cl = clientFor(cfg);
    const found = [], missed = [];
    let error = null;
    setSug({ busy: true, n: 0, of: unlinked.length });
    try { await ready(cl, () => setSug({ busy: true, waking: true, n: 0, of: unlinked.length })); } catch (e) { setSug(null); openSheet(SuggestSheet, { found, missed, error: e }); return; }
    for (const [i, r] of unlinked.entries()) {
      try {
        const picks = suggestLinks(r.name, (await cl.search(r.name, { limit: 30 })).items);
        if (Object.keys(picks).length) found.push({ row: r, picks }); else missed.push(r);
      } catch (e) { if (e.code !== 'bad-request') { error = e; break; } missed.push(r); }
      setSug({ busy: true, n: i + 1, of: unlinked.length });
    }
    setSug(null);
    openSheet(SuggestSheet, { found, missed, error });
  };
  if (!isOn(cfg)) return html`<${Screen} title="Comparar supermercados"><div class="pad"><${Off} text="Actívalo para comparar tu lista con precios online" /></div></${Screen}>`;
  const go = async () => {
    const cl = clientFor(cfg);
    const offers = {};
    let n = 0, errors = [];
    setRun({ busy: true, n: 0, of: calls });
    let st = null;
    try { await ready(cl, () => setRun({ busy: true, waking: true, n: 0, of: calls })); } catch (e) { setRun({ error: e }); return; }
    try { st = await cl.status(); session.status = st; } catch (e) { if (['offline', 'unauthorized', 'not-configured'].includes(e.code)) { setRun({ error: e }); return; } }
    for (const r of linked) {
      for (const p of Object.values(L[lineKey(r)].products)) {
        try { const o = await cl.offerFor(p, cfg.postalCode); if (o) (offers[r.id] = offers[r.id] || {})[o.store] = [o]; }
        catch (e) { errors.push(e); if (e.code !== 'not-found' && e.code !== 'bad-request') { setRun({ error: e, partial: n }); return; } }
        n++; setRun({ busy: true, n, of: calls });
      }
    }
    const lines = linked.map((r) => { const lk = L[lineKey(r)]; return { id: r.id, name: r.name, qty: r.unit && r.unit !== 'ud' ? Number(r.qty) || 0 : Number(r.qty) || 1, unit: r.unit === 'g' || r.unit === 'ml' ? r.unit : 'ud', equivalents: Object.values(lk.products).map((p) => `${p.supermarketId}:${p.id}`), accept: lk.accept || [], require: dietFor(r), useDrained: /at[uú]n|bonito|caballa|sardina|mejill|berberecho|aceituna/i.test(r.name), offers: offers[r.id] || {} }; });
    const chains = [...new Set(linked.flatMap((r) => Object.keys(L[lineKey(r)].products)))];
    const exclude = st ? Object.fromEntries(Object.entries(st.exclude).filter(([k]) => chains.includes(k))) : {};
    const result = compareBasket(lines, { stores: chains, exclude });
    const done = { at: Date.now(), result, total: rows.length, linked: linked.length, calls: cl.usage.requests, upstream: cl.usage.upstream, quota: cl.usage.quotaRemaining, status: st, unstated: !st, errors: errors.length };
    session.lastComparison = done;
    setRun({ done });
  };
  const d = run && run.done;
  const r = d && d.result;
  return html`<${Screen} title="Comparar supermercados">
    <div class="pad"><p class="muted" style="font-size:14px">Precios online de Tracce para ${cfg.postalCode}. Enlaza cada producto de tu lista con el de cada cadena; Rinde compara solo lo que se puede comparar.</p></div>
    ${unlinked.length ? html`<div class="pad mt-s"><button class="btn soft block" disabled=${sug && sug.busy} onClick=${suggest}><${Icon} n="sparkle" s=${18} />${sug && sug.busy ? (sug.waking ? 'Conectando…' : `Buscando ${sug.n} de ${sug.of}…`) : `Buscar coincidencias · ${plural(unlinked.length, 'consulta', 'consultas')}`}</button>
      <p class="faint tr-hint" style="text-align:center">Una búsqueda por producto sin enlazar. Tú revisas cada propuesta antes de guardarla.</p></div>` : null}
    <div class="group mt-m" style="margin:0 var(--gutter)">${rows.map((it) => { const lk = L[lineKey(it)]; const chs = lk ? Object.keys(lk.products || {}) : []; return html`<button class="li" onClick=${() => openSheet(LinkSheet, { itemId: it.id })}>
      <div class="li-main"><div class="li-title">${it.name}${it.qty != null ? html` <span class="muted" style="font-weight:500">· ${qtyText(it.qty, it.unit === 'g' || it.unit === 'ml' ? it.unit : 'ud')}</span>` : null}</div>
      <div class="li-sub">${chs.length ? chs.map((c) => chainName(c)).join(' · ') : 'Sin enlazar'}</div></div><${Icon} n="right" className="chev" /></button>`; })}</div>
    ${!rows.length ? html`<div class="pad mt-m"><p class="muted">Tu lista está vacía.</p></div>` : null}
    <div class="pad mt-m">
      <button class="btn block" disabled=${!calls || (run && run.busy)} onClick=${go}><${Icon} n="scale" />${run && run.busy ? (run.waking ? 'Conectando…' : `Consultando ${run.n} de ${run.of}…`) : calls ? `Calcular con ${plural(calls, 'consulta', 'consultas')}` : 'Enlaza al menos un producto'}</button>
      <p class="faint tr-hint" style="text-align:center">Solo consulta al tocar. Se pausa ante cualquier error, sin reintentos.</p>
    </div>
    ${run && run.error ? html`<div class="pad"><${ErrorNote} e=${run.error} />${run.partial ? html`<p class="muted tr-hint">Se hicieron ${run.partial} consultas antes del error. Lo ya consultado se guarda durante esta sesión: al volver a calcular no se repite.</p>` : null}</div>` : null}
    ${r ? html`<${CompareResult} d=${d} tier=${tier} setTier=${setTier} />` : null}
  </${Screen}>`;
}

function CompareResult({ d, tier, setTier }) {
  const r = d.result;
  const t = r.common.tiers;
  const single = r.common.single;
  const excluded = Object.keys(r.excluded || {});
  const k = Math.min(tier, Object.keys(t).length);
  const cur = t[k];
  const w = cur && cur.winner;
  const stores = (p) => p.stores.map((s) => chainName(s)).join(' + ');
  const names = linkedNames();
  const warn = w ? w.byStore.flatMap((b) => b.lines.flatMap((l) => (l.warnings || []).map((x) => ({ ...x, line: l.name, store: b.store })))) : [];
  return html`<div class="tr-result">
    <div class="pad"><div class="card">
      <p class="pm-eyebrow">Comparación de ${d.linked} de ${d.total} productos · ${new Date(d.at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</p>
      <h2 class="month-line"><b>${r.common.count}</b> se pueden comparar en ${plural(r.stores.length, 'cadena', 'cadenas')}</h2>
      <p class="muted" style="font-size:13.5px">${r.pending.length ? `${plural(r.pending.length, 'producto queda', 'productos quedan')} pendiente${r.pending.length === 1 ? '' : 's'}: no cuentan como cero.` : 'Todos los productos enlazados tienen precio en todas.'}${excluded.length ? ` Fuera del ranking por datos desactualizados: ${excluded.map((s) => chainName(s)).join(', ')}.` : ''}${d.unstated ? ' No se pudo leer el estado de las cadenas.' : ''}</p>
      ${single.length && r.common.count ? html`<div class="cmp-bars mt-s">${single.map((p) => html`<div class=${'cmp-row' + (p === single[0] && single.length > 1 ? ' best' : '')}><span class="cmp-l">${stores(p)}${p === single[0] && single.length > 1 ? html`<small>una sola tienda</small>` : null}</span><b class="cmp-v">${rangeText(p.total)}</b><span class="cmp-track" aria-hidden="true"><i style=${`width:${Math.max(4, ((p.total.lo + p.total.hi) / 2 / ((single[single.length - 1].total.lo + single[single.length - 1].total.hi) / 2)) * 100).toFixed(1)}%`}></i></span></div>`)}</div>` : null}
    </div></div>
    ${r.common.count ? html`<div class="pad mt-m"><${Seg} options=${[[1, 'Una tienda'], [2, 'Hasta dos'], [3, 'Hasta tres']].filter(([n]) => t[n])} value=${k} onChange=${setTier} /></div>` : null}
    ${w && r.common.count ? html`<div class="pad mt-s"><div class="card tr-tier">
      <div class="row-flex" style="gap:10px;align-items:flex-start"><${Em} n=${w.stops === 1 ? 'tienda' : 'carrito'} s=${34} /><div style="flex:1">
        <b style="font-size:17px">${stores(w)}</b><div class="muted" style="font-size:13.5px">${rangeText(w.total)} · ${plural(w.stops, 'parada', 'paradas')}${k > 1 && cur.robust && cur.vsBestSingle && cur.vsBestSingle.lo > 0 && !cur.sameAs ? ` · ${savingText(cur.vsBestSingle)} frente a ${stores(single[0])}` : ''}</div></div></div>
      ${cur.sameAs ? html`<p class="muted tr-hint">Con más paradas no sale más barato: se queda en ${plural(w.stops, 'tienda', 'tiendas')}.</p>` : null}
      ${!cur.robust ? html`<${Notice} kind="warn" icon="alert">${cur.dependsOnRanges ? html`Depende del peso real de algún producto: podría costar ${rangeText(w.total)}. Sin esa duda, ${stores(cur.alternative)} cuesta ${rangeText(cur.alternative.total)}. No damos un ganador ni un ahorro.` : html`Según el peso real de algún producto, otra combinación podría salir igual o más barata${cur.rivals && cur.rivals.length ? `: ${cur.rivals.map((p) => `${stores(p)} (${rangeText(p.total)})`).join(', ')}` : ''}. No damos un ganador ni un ahorro.`}</${Notice}>` : null}
      ${w.byStore.map((b) => html`<div class="tr-store"><div class="g-title" style="padding-left:0">${chainName(b.store)} <span class="count">${rangeText(b.total)}</span></div>
        <ul class="tr-lines">${b.lines.map((l) => html`<li><span class="tr-ln">${l.name}</span><span class="tr-lq">${l.picks.map((p) => (p.byWeight ? `${qtyText(p.qty, l.unit)} a granel` : `${p.n} × ${names[p.key] || 'producto'}`)).join(' + ')}</span><b>${rangeText(l.cost)}</b>
          ${l.leftover ? html`<small class="tr-left">Compras ${qtyText(l.bought, l.unit)} para ${qtyText(l.used, l.unit)}: sobran ${qtyText(l.leftover, l.unit)}</small>` : null}</li>`)}</ul></div>`)}
      <p class="faint tr-hint">Sin contar gastos de envío o desplazamiento: no los conocemos.</p>
    </div></div>` : null}
    ${warn.length ? html`<div class="pad mt-s"><${Notice} icon="info">${warn.map((x) => html`<span class="tr-w">${x.line} (${chainName(x.store)}): ${x.type === 'estimacion' ? 'a granel, precio estimado por el peso pedido' : x.type === 'peso-aproximado' ? 'peso aproximado' : `el peso y el precio por kilo no cuadran (${eur(x.perUnitImplied)}/kg frente a ${eur(x.perUnitStated)}/kg)`}.</span>`)}</${Notice}></div>` : null}
    ${r.pending.length ? html`<div class="mt-m"><div class="g-title">Pendientes · ${r.pending.length}</div><div class="group" style="margin:0 var(--gutter)">${r.pending.map((p) => html`<div class="li"><div class="li-main"><div class="li-title">${p.name}</div><div class="li-sub">${p.missing.map((m) => `${chainName(m.store)}: ${reasonText(m.reason)}`).join(' · ')}</div></div></div>`)}</div></div>` : null}
    ${r.extended ? html`<div class="pad mt-m"><div class="card flat"><b>Para cubrir ${r.extended.coverage} productos</b><p class="muted" style="font-size:13.5px;margin-top:4px">${stores(r.extended)}: ${rangeText(r.extended.total)}. Incluye productos que no todas las cadenas tienen, así que no se compara con lo de arriba ni se calcula un ahorro.</p></div></div>` : null}
    <p class="foot-note">Precios online de Tracce (plan de pruebas, 7 días de retraso) del almacén que reparte en tu código postal; en tienda pueden ser otros. Es una muestra de tu lista, no una promesa de ahorro. ${d.calls} consultas en esta sesión${d.quota != null ? ` · cuota restante del servidor: ${d.quota}` : ''}.</p>
  </div>`;
}
const savingText = (s) => (s.lo === s.hi ? `${eur(s.lo)} menos (${String(s.pctLo).replace('.', ',')} %)` : `entre ${eur(Math.max(0, s.lo))} y ${eur(s.hi)} menos`);
function linkedNames() {
  const out = {};
  for (const v of Object.values(links())) for (const p of Object.values(v.products || {})) out[`${p.supermarketId}:${p.id}`] = p.name.length > 40 ? p.name.slice(0, 39) + '…' : p.name;
  return out;
}

// ------------------------------------------------------------------ Gastar menos
export function AhorroTracce() {
  const cfg = tracceCfg();
  const d = session.lastComparison;
  if (!isOn(cfg)) return html`<div class="pad"><${Off} text="Opcional: compara tu lista entre supermercados con precios online" /></div>`;
  if (!d) return html`<div class="pad"><button class="card tight row-flex press" style="width:100%;text-align:left;gap:12px" onClick=${() => push('comparar')}><${Em} n="carrito" s=${36} /><div style="flex:1"><b>Comparar tu lista entre supermercados</b><div class="muted" style="font-size:13px">Precios online por código postal. Tú eliges qué consultar.</div></div><${Icon} n="right" className="chev" /></button></div>`;
  const t = d.result.common.tiers;
  const best = Object.values(t).filter((x) => x && x.winner && x.robust && !x.sameAs && x.winner.stops > 1 && x.vsBestSingle && x.vsBestSingle.lo > 0).sort((a, b) => b.vsBestSingle.lo - a.vsBestSingle.lo)[0];
  const one = d.result.common.single[0];
  return html`<div class="pad"><button class="card tight press" style="width:100%;text-align:left" onClick=${() => push('comparar')}>
    <div class="row-flex" style="gap:12px"><${Em} n="carrito" s=${36} /><div style="flex:1"><b>Tu última comparación</b><div class="muted" style="font-size:13px">${d.result.common.count} productos comparables${one ? ` · en una tienda, lo más barato: ${chainName(one.stores[0])} (${rangeText(one.total)})` : ''}${best ? ` · con ${best.winner.stops} paradas, ${savingText(best.vsBestSingle)}` : ''}</div></div><${Icon} n="right" className="chev" /></div>
    <p class="faint" style="font-size:12px;margin-top:6px">Precios online con 7 días de retraso; sin gastos de desplazamiento.</p></button></div>`;
}
