// Rinde — product catalog, price history and price intelligence. Everything here is derived from
// the user's own purchases and the prices they note down: nothing is invented.
import { S, all, put } from '../core/store.js';
import { slug, round2, by, daysBetween, today, norm, similarity } from '../core/util.js';
import { ingredientFor, guessCategory, isStoreBrand, CAT } from '../data/catalog.js';
import { unitPrice, unitLabel, assumeFormat } from './units.js';

export const productIdFor = (name) => 'p_' + slug(name);

let cache = { v: -1 };
import { getVersion } from '../core/store.js';
function memo(key, fn) {
  const v = getVersion();
  if (cache.v !== v) cache = { v };
  if (!(key in cache)) cache[key] = fn();
  return cache[key];
}

export const confirmedPurchases = () => memo('purchases', () => all('purchases').filter((p) => p.status !== 'draft').sort(by((p) => p.date + (p.time || ''))));

/** Map productId → product with its full price history (one record per purchase line, never overwritten). */
export function catalog() {
  return memo('catalog', () => {
    const map = new Map();
    const ensure = (id, name, cat) => {
      if (!map.has(id)) map.set(id, { id, name, cat: cat || guessCategory(name), records: [], stores: new Set(), months: new Set(), count: 0, qty: 0, spent: 0 });
      return map.get(id);
    };
    for (const p of confirmedPurchases()) {
      for (const l of p.lines || []) {
        const id = l.productId || productIdFor(l.name);
        const prod = ensure(id, l.name, l.cat);
        const fmt = assumeFormat(l.format, ingredientFor(l.name, l.cat));
        const up = unitPrice({ ...l, format: fmt });
        const net = l.unitPrice == null ? null : round2(l.qty * l.unitPrice - (l.discount || 0));
        prod.records.push({ kind: 'purchase', date: p.date, store: p.store, purchaseId: p.id, lineId: l.id, qty: l.qty, price: l.unitPrice, discount: l.discount || 0, net, format: fmt, unit: up, source: p.source });
        prod.stores.add(p.store); prod.months.add(p.month);
        prod.count++; prod.qty += Number(l.qty) || 0; if (net != null) prod.spent += net;
        if (l.cat) prod.cat = l.cat;
      }
    }
    for (const o of all('prices')) {
      const prod = ensure(o.productId, o.name || o.productId, o.cat);
      const line = { qty: 1, unitPrice: o.price, discount: 0, format: o.format };
      prod.records.push({ kind: 'observed', date: o.date, store: o.store, id: o.id, qty: 1, price: o.price, discount: 0, net: o.price, format: o.format, unit: unitPrice(line), source: 'observed', note: o.note });
      prod.stores.add(o.store);
    }
    for (const ov of all('products')) {
      const prod = map.get(ov.id) || ensure(ov.id, ov.name, ov.cat);
      if (ov.name) prod.name = ov.name;
      if (ov.cat) prod.cat = ov.cat;
      if (ov.ingredient !== undefined) prod.ingredientOverride = ov.ingredient;
      if (ov.storeBrand !== undefined) prod.storeBrandOverride = ov.storeBrand;
    }
    for (const prod of map.values()) {
      prod.records.sort(by((r) => r.date));
      const bought = prod.records.filter((r) => r.kind === 'purchase');
      prod.last = bought[bought.length - 1] || prod.records[prod.records.length - 1];
      prod.first = bought[0];
      prod.ingredient = prod.ingredientOverride !== undefined ? prod.ingredientOverride : ingredientFor(prod.name, prod.cat);
      prod.storeBrand = prod.storeBrandOverride !== undefined ? prod.storeBrandOverride : isStoreBrand(prod.name);
      prod.purchases = bought.length;
      prod.stores = [...prod.stores];
      prod.months = [...prod.months];
      prod.change = priceChange(prod);
    }
    return map;
  });
}
/** The section the user chose for this product before (corrected in a ticket or in the pantry), if any */
export const knownCategory = (name, productId) => { const ov = S.products[productId || productIdFor(name)]; return (ov && ov.cat) || null; };
/** Remember the section the user chose, so the next ticket files this product the same way */
export function teachCategory(name, cat, productId) {
  const id = productId || productIdFor(name);
  const ov = S.products[id] || { id };
  if (ov.cat === cat) return ov;
  return put('products', { ...ov, id, cat });
}
export const products = () => memo('productsList', () => [...catalog().values()]);
export const product = (id) => catalog().get(id);

/**
 * Compare the last two purchases of a product.
 * Uses the shelf price (before discounts). When pack sizes differ, compares €/kg or €/l instead.
 */
export function priceChange(prod) {
  const rs = prod.records.filter((r) => r.kind === 'purchase' && r.price != null);
  if (rs.length < 2) return null;
  const b = rs[rs.length - 1], a = rs[rs.length - 2];
  const fa = formatKey(a.format), fb = formatKey(b.format);
  const sameFormat = fa === fb;
  const ua = a.unit, ub = b.unit;
  const unitComparable = ua && ub && ua.unit === ub.unit && ua.unit !== 'ud';
  const out = { from: a, to: b, sameFormat, days: daysBetween(a.date, b.date), sameStore: a.store === b.store };
  if (a.format && a.format.weighedKg && b.format && b.format.weighedKg) {
    // weighed items (meat, fruit): the pack price depends on the weight; €/kg tells the truth
    out.kind = 'unit'; out.unit = 'kg'; out.diffUnit = round2(ub.shelf - ua.shelf); out.diffPack = round2(b.price - a.price);
  } else if (sameFormat) {
    out.kind = 'pack'; out.diffPack = round2(b.price - a.price);
    if (unitComparable) { out.unit = ua.unit; out.diffUnit = round2(ub.shelf - ua.shelf); }
  } else if (unitComparable) {
    out.kind = 'unit'; out.unit = ua.unit; out.diffUnit = round2(ub.shelf - ua.shelf); out.diffPack = round2(b.price - a.price);
  } else {
    out.kind = 'different'; out.diffPack = round2(b.price - a.price);
  }
  const d = out.kind === 'unit' ? out.diffUnit : out.diffPack;
  const tol = out.kind === 'unit' ? Math.max(0.02, Math.abs(ua.shelf) * 0.01) : 0.005;
  out.direction = Math.abs(d) < tol ? 'same' : d > 0 ? 'up' : 'down';
  out.pct = out.kind === 'unit' ? (ua.shelf ? (ub.shelf - ua.shelf) / ua.shelf : 0) : (a.price ? (b.price - a.price) / a.price : 0);
  return out;
}
const formatKey = (f) => (!f ? '' : f.weighedKg ? 'weighed' : `${f.kg || ''}|${f.l || ''}|${f.packUnits || ''}`);

/** Summary of price movements between the user's two latest purchases of each product */
export function priceMovements() {
  return memo('movements', () => {
    const ups = [], downs = [], same = [], formatOnly = [], different = [];
    for (const p of products()) {
      const c = p.change;
      if (!c) continue;
      if (c.kind === 'different') { different.push(p); continue; }
      if (c.kind === 'unit' && c.direction === 'same' && Math.abs(c.diffPack) >= 0.01) { formatOnly.push(p); continue; }
      if (c.direction === 'up') ups.push(p); else if (c.direction === 'down') downs.push(p); else same.push(p);
    }
    const mag = (p) => Math.abs(p.change.kind === 'unit' ? p.change.diffUnit : p.change.diffPack);
    ups.sort(by(mag, -1)); downs.sort(by(mag, -1));
    return { ups, downs, same, formatOnly, different, compared: ups.length + downs.length + same.length + formatOnly.length };
  });
}

/**
 * Cheaper options found in the user's own history: same ingredient, different product, comparable unit.
 * e.g. "Leche entera 0,96 €/l" vs "Leche semidesnatada Pascual 1,35 €/l".
 */
export function cheaperAlternatives() {
  return memo('alts', () => {
    const byIng = new Map();
    for (const p of products()) {
      if (!p.ingredient || !p.last || !p.last.unit || p.last.unit.unit === 'ud') continue;
      // same ingredient AND same section: «Natillas de chocolate» and «Nutella» share chocolate, not a use
      const k = p.ingredient + '|' + (p.cat || '');
      if (!byIng.has(k)) byIng.set(k, []);
      byIng.get(k).push(p);
    }
    const out = [];
    for (const [k, list] of byIng) {
      const ing = k.split('|')[0];
      if (list.length < 2) continue;
      const units = new Set(list.map((p) => p.last.unit.unit));
      if (units.size !== 1) continue;
      list.sort(by((p) => p.last.unit.shelf));
      const cheap = list[0];
      for (const exp of list.slice(1)) {
        const diff = round2(exp.last.unit.shelf - cheap.last.unit.shelf);
        if (diff < 0.05) continue;
        const monthlyQty = exp.qty / Math.max(1, exp.months.length);
        const f = exp.last.format || {};
        const sizeEach = f.weighedKg || f.kg || f.l || 0;
        const perMonth = sizeEach ? round2(diff * sizeEach * monthlyQty) : null;
        if (perMonth != null ? perMonth < 0.5 : diff < 0.3) continue;
        out.push({ ingredient: ing, cheap, expensive: exp, diff, unit: exp.last.unit.unit, perMonth, storeBrand: cheap.storeBrand && !exp.storeBrand });
      }
    }
    return out.sort(by((x) => x.perMonth || x.diff, -1));
  });
}

/** Same product seen in different stores (purchases or noted prices) within 90 days */
export function storeComparisons() {
  return memo('storecmp', () => {
    const out = [];
    for (const p of products()) {
      if (p.stores.length < 2) continue;
      const latestByStore = new Map();
      for (const r of p.records) if (r.price != null && daysBetween(r.date, today()) <= 120) latestByStore.set(r.store, r);
      if (latestByStore.size < 2) continue;
      const rows = [...latestByStore.values()].map((r) => ({ store: r.store, price: r.unit && r.unit.unit !== 'ud' ? r.unit.shelf : r.price, unit: r.unit && r.unit.unit !== 'ud' ? r.unit.unit : 'pack', date: r.date, kind: r.kind }));
      const units = new Set(rows.map((r) => r.unit));
      if (units.size > 1) continue;
      rows.sort(by((r) => r.price));
      out.push({ product: p, rows, diff: round2(rows[rows.length - 1].price - rows[0].price) });
    }
    return out.sort(by((x) => x.diff, -1));
  });
}

/** Which store came out cheapest most often among the products seen in more than one store */
export function storeSummary() {
  return memo('storesum', () => {
    const cmp = storeComparisons().filter((x) => x.diff >= 0.01);
    if (cmp.length < 2) return null;
    const wins = new Map();
    for (const x of cmp) wins.set(x.rows[0].store, (wins.get(x.rows[0].store) || 0) + 1);
    const [store, n] = [...wins.entries()].sort((a, b) => b[1] - a[1])[0];
    return { store, wins: n, of: cmp.length, stores: [...new Set(cmp.flatMap((x) => x.rows.map((r) => r.store)))] };
  });
}

/**
 * Price notices worth a look, most important first, only from comparable records of the user's own tickets:
 * rise: up 10 % or more (and at least 0,10 €) since the previous purchase;
 * high / low: the highest or lowest price paid over 3 or more comparable purchases;
 * elsewhere: last bought where it costs more, and another store had it at least 0,20 € cheaper.
 */
export function priceAlerts() {
  return memo('alerts', () => {
    const out = [];
    for (const p of products()) {
      const c = p.change;
      if (!c || c.kind === 'different' || c.direction === 'same') continue;
      const d = c.kind === 'unit' ? c.diffUnit : c.diffPack;
      const rs = p.records.filter((r) => r.kind === 'purchase' && r.price != null);
      const fk = formatKey(c.to.format);
      const vals = c.kind === 'unit' ? rs.filter((r) => r.unit && r.unit.unit === c.unit).map((r) => r.unit.shelf) : rs.filter((r) => formatKey(r.format) === fk).map((r) => r.price);
      const last = vals[vals.length - 1], prev = vals.slice(0, -1);
      const record = vals.length >= 3 && (c.direction === 'up' ? last > Math.max(...prev) + 0.004 : last < Math.min(...prev) - 0.004);
      if (c.direction === 'up' && c.pct >= 0.1 && d >= 0.1) out.push({ kind: 'rise', p, c, record, n: vals.length, w: 3 + c.pct });
      else if (record) out.push({ kind: c.direction === 'up' ? 'high' : 'low', p, c, v: last, n: vals.length, w: c.direction === 'up' ? 2.5 : 1 + Math.abs(c.pct) });
    }
    for (const x of storeComparisons()) {
      const best = x.rows[0];
      if (x.product.last && x.product.last.store !== best.store && x.diff >= 0.2) out.push({ kind: 'elsewhere', p: x.product, store: best.store, diff: x.diff, unit: best.unit, w: 2 + x.diff / 10 });
    }
    return out.sort(by((a) => a.w, -1));
  });
}

/** Products the user buys regularly (bought in 2+ purchases, or 2+ months) */
export function habituals() {
  return memo('habituals', () => products().filter((p) => p.purchases >= 2 || p.months.length >= 2).sort(by((p) => p.purchases * 10 + p.qty, -1)));
}

/** Best estimate of what something costs now, from the user's own records. */
export function lastPriceFor(nameOrId) {
  const prod = catalog().get(nameOrId) || catalog().get(productIdFor(nameOrId));
  if (prod && prod.last && prod.last.price != null) return { price: prod.last.price, date: prod.last.date, store: prod.last.store, kind: 'historical', product: prod };
  return null;
}

/** For an ingredient: latest known price per kg / l / ud from the user's purchases */
export function ingredientPrice(key) {
  return memo('ingp_' + key, () => {
    const cands = products().filter((p) => p.ingredient === key && p.last && p.last.price != null);
    if (!cands.length) return null;
    cands.sort(by((p) => p.last.date, -1));
    const p = cands[0];
    const u = p.last.unit;
    return { product: p, unit: u ? u.unit : 'ud', perUnit: u ? u.paid : p.last.price, pack: p.last.price, date: p.last.date, store: p.last.store };
  });
}

/** Fuzzy search over the catalog (names) */
export function searchProducts(q, limit = 8) {
  const nq = norm(q);
  if (!nq) return [];
  return products()
    .map((p) => ({ p, s: norm(p.name).includes(nq) ? 1 + (norm(p.name).startsWith(nq) ? 0.5 : 0) : similarity(p.name, q) }))
    .filter((x) => x.s > 0.34)
    .sort(by((x) => x.s * 10 + x.p.purchases, -1))
    .slice(0, limit)
    .map((x) => x.p);
}

/** Match a free-text line (ticket or typed) to an existing product */
export function matchProduct(name) {
  const id = productIdFor(name);
  if (catalog().has(id)) return { product: catalog().get(id), score: 1 };
  let best = null;
  for (const p of products()) {
    const s = similarity(p.name, name);
    if (!best || s > best.score) best = { product: p, score: s };
  }
  return best && best.score >= 0.6 ? best : null;
}

export const priceUnitText = (u) => (u ? `${String(u.shelf.toFixed(2)).replace('.', ',')} ${unitLabel(u.unit)}` : '');
export const catOf = (p) => CAT[p.cat] || CAT.otros;
