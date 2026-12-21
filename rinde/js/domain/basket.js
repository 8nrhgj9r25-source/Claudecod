// Rinde — the basket engine: how much a shopping list costs in each supermarket and in combinations of up to
// two or three, from prices that come from somewhere else (today: the optional Tracce source). Pure functions,
// no DOM and no store, so they run in the app and in `node --test`.
//
// Rules (and why):
//  • everything in cents (integers): no rounding drift
//  • quantities in g, ml or ud; a format string is parsed once ("6 x 125 g" → 750 g in 6 ud)
//  • a store's product counts for a line only if it is the same product (same EAN) or an equivalence a person
//    reviewed; special products (sin gluten, integral, sin lactosa…) never stand in for the standard one unless
//    the line asks for or accepts them; and a line's diet restrictions are respected
//  • packs: buy at least what was asked, trying combinations of the formats on offer; one format → round up
//  • bulk (sold by weight): pay the weight asked at the price per kilo, marked as an estimate
//  • when a pack's weight and its price per kilo disagree (> 5 %), the line gets a price range and a warning,
//    and no winner is declared if that range could change which option wins
//  • a missing price is never zero: that line is pending at that store. Totals and savings are compared only
//    over the same lines (the common comparison); plans that cover more lines are shown apart, without a %.
//  • on a tie, fewer stops wins. Delivery and travel costs are unknown unless the person gave one.

export const SPECIAL = ['sin-gluten', 'integral', 'sin-lactosa', 'ecologico', 'light', 'sin-azucar', 'proteina', 'vegano'];
const TOL = 0.05;

// ------------------------------------------------------------------ formats and units
const NUM = (s) => parseFloat(String(s).replace(',', '.'));
/**
 * Parse a format: "460 g", "0,5 kg", "1.5 L", "6 x 125 g", "pack 3 latas de 56 g", "12 ud", "docena".
 * Returns { qty, unit: 'g'|'ml'|'ud', count, each } (qty is the total; count/each for multipacks) or null.
 */
export function parseFormat(text) {
  if (!text) return null;
  const s = String(text).toLowerCase().replace(/\s+/g, ' ');
  const mult = s.match(/(\d+)\s*(?:x|×|latas? de|uds? de|unidades de|botes? de)\s*(\d+(?:[.,]\d+)?)\s*(kg|g|gr|l|ml|cl)\b/);
  if (mult) { const each = toBase(NUM(mult[2]), mult[3]); return { qty: Math.round(each.qty * +mult[1]), unit: each.unit, count: +mult[1], each: each.qty }; }
  if (/\bdocena\b|\b(dz|dc)\b/.test(s)) { const n = s.match(/(\d+)\s*(?:docenas?|dz|dc)/); return { qty: 12 * (n ? +n[1] : 1), unit: 'ud', count: 12 * (n ? +n[1] : 1), each: 1 }; }
  const one = s.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr|l|ml|cl)\b/);
  if (one) return { ...toBase(NUM(one[1]), one[2]), count: 1 };
  const ud = s.match(/(\d+)\s*(?:ud|uds|unidades|u)\b/);
  if (ud) return { qty: +ud[1], unit: 'ud', count: +ud[1], each: 1 };
  return null;
}
function toBase(v, u) {
  if (u === 'kg') return { qty: Math.round(v * 1000), unit: 'g' };
  if (u === 'g' || u === 'gr') return { qty: Math.round(v), unit: 'g' };
  if (u === 'l') return { qty: Math.round(v * 1000), unit: 'ml' };
  if (u === 'cl') return { qty: Math.round(v * 10), unit: 'ml' };
  return { qty: Math.round(v), unit: 'ml' };
}
/** A demand like "2 L" or "500 g" → { qty, unit } in base units */
export const demandOf = (text) => { const f = parseFormat(text); return f ? { qty: f.qty, unit: f.unit } : null; };
const sameDim = (a, b) => a === b;

// ------------------------------------------------------------------ eligibility
/**
 * Is this offer allowed for this line? Returns null when it is, or the reason it is not.
 * line: { ean?, require?: [tags], accept?: [tags], avoid?: [tags], equivalents?: [offer keys reviewed] }
 * offer: { key, ean?, tags?: [], available }
 */
export function excludeReason(line, offer) {
  if (offer.available === false) return 'no-disponible';
  const tags = offer.tags || [];
  for (const t of line.require || []) if (!tags.includes(t)) return 'no-cumple:' + t;
  for (const t of line.avoid || []) if (tags.includes(t)) return 'evitar:' + t;
  for (const t of tags) if (SPECIAL.includes(t) && !(line.require || []).includes(t) && !(line.accept || []).includes(t)) return 'especial-sin-confirmar:' + t;
  if (line.ean && offer.ean && line.ean === offer.ean) return null;
  if ((line.equivalents || []).includes(offer.key)) return null;
  return 'sin-equivalencia-revisada';
}

// ------------------------------------------------------------------ one line at one store
/** price check: does a pack's price agree with its price per kilo/litre? → { implied, stated } when not */
export function weightMismatch(o) {
  if (!o.perUnitCents || !o.priceCents || !o.size || o.size.unit === 'ud') return null;
  const implied = (o.priceCents * 1000) / o.size.qty;
  return Math.abs(implied - o.perUnitCents) / o.perUnitCents > TOL ? { implied: Math.round(implied), stated: o.perUnitCents } : null;
}
const measure = (line, o) => (line.useDrained && o.drained ? o.drained : o.size);

/**
 * The cheapest way to cover a line at one store with its eligible offers.
 * Returns { ok: true, cost: { lo, hi }, estimate, picks: [{ key, n }], bought, used, leftover, warnings }
 *      or { ok: false, reason }.
 */
export function coverLine(line, offers) {
  if (!offers || !offers.length) return { ok: false, reason: 'sin-precio' };
  const reasons = [];
  const ok = offers.filter((o) => { const r = excludeReason(line, o); if (r) reasons.push(r); return !r; });
  if (!ok.length) return { ok: false, reason: reasons[0] || 'sin-precio' };
  const need = line.qty;
  const warnings = [];
  const packs = [], bulks = [];
  for (const o of ok) {
    const m = measure(line, o);
    if (o.kind === 'bulk' && o.perUnitCents && line.unit !== 'ud') bulks.push(o);
    else if (m && sameDim(m.unit, line.unit) && m.qty > 0 && Number.isInteger(o.priceCents)) packs.push({ o, size: m.qty });
    else reasons.push('formato-no-comparable');
  }
  const cands = [];
  // bulk: the weight asked at the price per kilo (an estimate); with a piece price that disagrees, a range
  for (const o of bulks) {
    const est = Math.round((need * o.perUnitCents) / 1000);
    const w = [{ type: 'estimacion', key: o.key }];
    let lo = est, hi = est;
    const mm = weightMismatch(o);
    if (mm && o.size && sameDim(o.size.unit, line.unit)) {
      const pieces = Math.ceil(need / o.size.qty), alt = pieces * o.priceCents;
      lo = Math.min(lo, alt); hi = Math.max(hi, alt);
      w.push({ type: 'peso-discrepante', key: o.key, perUnitStated: mm.stated, perUnitImplied: mm.implied, pieceCents: o.priceCents, pieceQty: o.size.qty });
    }
    cands.push({ cost: { lo, hi }, mid: est, estimate: true, picks: [{ key: o.key, qty: need, byWeight: true }], bought: need, warnings: w });
  }
  // packs: combinations of formats that cover at least the demand (small search, formats per store are few)
  if (packs.length) {
    const best = bestCombo(packs.map((p) => ({ size: p.size, price: p.o.priceCents })), need);
    if (best) {
      const picks = best.counts.map((n, i) => ({ key: packs[i].o.key, n })).filter((p) => p.n > 0);
      let lo = best.cost, hi = best.cost;
      const w = [];
      for (const p of picks) {
        const o = packs.find((x) => x.o.key === p.key).o;
        if (o.approx) w.push({ type: 'peso-aproximado', key: o.key });
        const mm = weightMismatch(o);
        if (mm) {
          const alt = p.n * Math.round((o.size.qty * o.perUnitCents) / 1000);
          lo += Math.min(0, alt - p.n * o.priceCents); hi += Math.max(0, alt - p.n * o.priceCents);
          w.push({ type: 'peso-discrepante', key: o.key, perUnitStated: mm.stated, perUnitImplied: mm.implied });
        }
      }
      cands.push({ cost: { lo, hi }, mid: best.cost, estimate: picks.some((p) => packs.find((x) => x.o.key === p.key).o.approx), picks, bought: best.qty, warnings: w });
    }
  }
  if (!cands.length) return { ok: false, reason: reasons[0] || 'formato-no-comparable' };
  cands.sort((a, b) => a.mid - b.mid || a.bought - b.bought);
  const c = cands[0];
  for (const x of c.warnings) warnings.push(x);
  return { ok: true, cost: c.cost, mid: c.mid, estimate: c.estimate, picks: c.picks, bought: c.bought, used: need, leftover: Math.max(0, c.bought - need), unit: line.unit, warnings };
}

/** cheapest multiset of packs with total size ≥ need; ties → less left over, then fewer units */
export function bestCombo(formats, need) {
  let best = null;
  const counts = formats.map(() => 0);
  const maxN = formats.map((f) => Math.ceil(need / f.size));
  const walk = (i, qty, cost) => {
    if (best && cost > best.cost) return;
    if (qty >= need) {
      const units = counts.reduce((s, n) => s + n, 0);
      if (!best || cost < best.cost || (cost === best.cost && (qty < best.qty || (qty === best.qty && units < best.units)))) best = { cost, qty, units, counts: counts.slice() };
      return;
    }
    if (i >= formats.length) return;
    for (let n = 0; n <= maxN[i]; n++) {
      counts[i] = n;
      walk(i + 1, qty + n * formats[i].size, cost + n * formats[i].price);
      if (qty + n * formats[i].size >= need) break;
    }
    counts[i] = 0;
  };
  walk(0, 0, 0);
  return best;
}

// ------------------------------------------------------------------ the basket
const subsets = (arr, k) => { const out = []; const rec = (i, cur) => { if (cur.length && cur.length <= k) out.push(cur.slice()); if (cur.length === k) return; for (let j = i; j < arr.length; j++) { cur.push(arr[j]); rec(j + 1, cur); cur.pop(); } }; rec(0, []); return out; };
const add = (a, b) => ({ lo: a.lo + b.lo, hi: a.hi + b.hi });
const ZERO = { lo: 0, hi: 0 };

/**
 * lines: [{ id, name, qty, unit, ean?, require?, accept?, avoid?, equivalents?, useDrained?, offers: { store: [offer] } }]
 * opts: { stores: [ids], exclude?: { store: reason } (stale chains…), maxStops?: 3, travelCents?: { store: cents } }
 */
export function compareBasket(lines, opts = {}) {
  const excluded = opts.exclude || {};
  const stores = (opts.stores || [...new Set(lines.flatMap((l) => Object.keys(l.offers || {})))]).filter((s) => !excluded[s]);
  const maxStops = Math.min(3, opts.maxStops || 3);
  // every line at every store
  const grid = lines.map((l) => ({ line: l, at: Object.fromEntries(stores.map((s) => [s, coverLine(l, (l.offers || {})[s])])) }));
  // the common comparison: lines every store can price
  const common = grid.filter((g) => stores.every((s) => g.at[s].ok));
  const pending = grid.filter((g) => !stores.every((s) => g.at[s].ok)).map((g) => ({ id: g.line.id, name: g.line.name, missing: stores.filter((s) => !g.at[s].ok).map((s) => ({ store: s, reason: g.at[s].reason })) }));
  const plan = (set, rows) => {
    const byStore = Object.fromEntries(set.map((s) => [s, { store: s, lines: [], total: { ...ZERO } }]));
    let total = { ...ZERO };
    const covered = [];
    // lines with one cheapest store first; lines tied between stores then go to the store that already carries
    // more of the basket (same total, fewer things to pick up at the second stop)
    const tied = [];
    const assign = (g, s) => {
      const r = g.at[s];
      byStore[s].lines.push({ id: g.line.id, name: g.line.name, ...r });
      byStore[s].total = add(byStore[s].total, r.cost);
      total = add(total, r.cost);
      covered.push(g.line.id);
    };
    for (const g of rows) {
      const opts2 = set.filter((s) => g.at[s].ok);
      if (!opts2.length) continue;
      const min = Math.min(...opts2.map((s) => g.at[s].mid));
      let best = opts2.filter((s) => g.at[s].mid === min);
      // same middle value: the option that could be cheaper keeps the line, so a range is never hidden
      const lo = Math.min(...best.map((s) => g.at[s].cost.lo));
      best = best.filter((s) => g.at[s].cost.lo === lo);
      if (best.length === 1) assign(g, best[0]); else tied.push([g, best]);
    }
    for (const [g, best] of tied) {
      best.sort((a, b) => byStore[b].lines.length - byStore[a].lines.length || set.indexOf(a) - set.indexOf(b));
      assign(g, best[0]);
    }
    const order = new Map(rows.map((g, i) => [g.line.id, i]));
    for (const b of Object.values(byStore)) b.lines.sort((x, y) => order.get(x.id) - order.get(y.id));
    const used = Object.values(byStore).filter((b) => b.lines.length);
    return { stores: used.map((b) => b.store), stops: used.length, total, byStore: used, covered, travel: travelOf(used.map((b) => b.store), opts.travelCents) };
  };
  const single = stores.map((s) => plan([s], common)).sort(byTotal);
  const bestOf = (k, rows) => {
    const plans = subsets(stores, k).map((set) => plan(set, rows)).filter((p) => p.stops > 0);
    // drop plans that only differ by an unused store, keep the cheapest (fewer stops on ties)
    plans.sort(byTotal);
    return plans;
  };
  const tiers = {};
  for (let k = 1; k <= maxStops; k++) {
    const plans = bestOf(k, common);
    const winner = plans[0] || null;
    // a winner holds only if it is cheapest at both ends of every price range
    const robust = !!winner && plans.slice(1).every((p) => p.total.lo > winner.total.hi || (p.total.lo === winner.total.hi && p.stops >= winner.stops) || sameSet(p, winner));
    tiers[k] = { winner, robust, rivals: robust ? [] : plans.slice(1).filter((p) => p.total.lo <= winner.total.hi && !sameSet(p, winner)).slice(0, 2) };
  }
  // compare tiers: a tier with more stops is only better if it is cheaper at both ends
  const bestSingle = single[0] || null;
  for (let k = 2; k <= maxStops; k++) {
    const prev = tiers[k - 1].winner, cur = tiers[k].winner;
    if (!prev || !cur) continue;
    if (cur.stops > prev.stops && cur.total.hi >= prev.total.lo && !(cur.total.hi < prev.total.lo)) {
      // not clearly cheaper: either it is never cheaper (keep the fewer stops) or it depends on the ranges
      if (cur.total.lo >= prev.total.hi) tiers[k] = { ...tiers[k], winner: prev, robust: tiers[k - 1].robust, sameAs: k - 1 };
      else tiers[k] = { ...tiers[k], robust: false, dependsOnRanges: true, alternative: prev };
    }
  }
  const savings = (p) => (bestSingle && p ? { lo: bestSingle.total.lo - p.total.hi, hi: bestSingle.total.hi - p.total.lo, pctLo: pct(bestSingle.total.hi, bestSingle.total.lo - p.total.hi), pctHi: pct(bestSingle.total.lo, bestSingle.total.hi - p.total.lo) } : null);
  for (let k = 1; k <= maxStops; k++) tiers[k].vsBestSingle = savings(tiers[k].winner);
  // beyond the common lines: the combination that covers the most lines (each line priced on its own)
  const extended = bestOf(maxStops, grid).sort((a, b) => b.covered.length - a.covered.length || byTotal(a, b))[0] || null;
  const notes = [];
  if (!opts.travelCents || stores.some((s) => opts.travelCents[s] == null)) notes.push('gastos-desconocidos');
  return {
    stores, excluded, lines: lines.length,
    common: { ids: common.map((g) => g.line.id), count: common.length, single, tiers },
    pending,
    extended: extended && extended.covered.length > common.length ? { ...extended, coverage: extended.covered.length } : null,
    grid: grid.map((g) => ({ id: g.line.id, name: g.line.name, at: g.at })),
    notes,
  };
}
const byTotal = (a, b) => a.total.lo + a.total.hi - (b.total.lo + b.total.hi) || a.stops - b.stops || a.total.hi - b.total.hi;
const sameSet = (a, b) => a.stores.length === b.stores.length && a.stores.every((s) => b.stores.includes(s));
const pct = (base, diff) => (base > 0 ? Math.round((diff / base) * 1000) / 10 : 0);
function travelOf(stores, travel) {
  if (!travel) return { known: false };
  const v = stores.map((s) => travel[s]);
  return v.some((x) => x == null) ? { known: false } : { known: true, cents: v.reduce((s, x) => s + x, 0) };
}

/** «1,35 €» or «1,13–1,35 €» */
export function rangeText(c) {
  const f = (v) => (v / 100).toFixed(2).replace('.', ',');
  return c.lo === c.hi ? `${f(c.lo)} €` : `${f(c.lo)}–${f(c.hi)} €`;
}
