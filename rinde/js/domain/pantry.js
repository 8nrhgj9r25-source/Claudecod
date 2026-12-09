// Rinde — assisted pantry. Built from purchases, corrected by the user in one tap.
// It never claims certainty: items deduced from a purchase stay "estimated" until confirmed.
import { S, all, put, putMany, patch, del, meta, getVersion } from '../core/store.js';
import { ING, CAT, ingredientFor } from '../data/catalog.js';
import { today, daysBetween, uid, by, addDays } from '../core/util.js';
import { productIdFor, product, teachCategory } from './products.js';

// how long a freshly bought product of each section usually lasts (days), when it isn't a known ingredient
const CAT_LIFE = {
  frutas: 7, verduras: 8, carne: 3, pescado: 2, legumbres: 400, lacteos: 14, huevos: 25, panaderia: 5, cereales: 300, 'pasta-arroz': 500,
  conservas: 500, bebidas: 180, salsas: 300, congelados: 150, 'otros-alimentos': 90, limpieza: 9999, higiene: 9999, otros: 60,
};
// food sections plus cleaning and personal care, which are tracked (stock, price, how often you buy them) but
// never used by the recipes
const PANTRY_CATS = new Set(['frutas', 'verduras', 'carne', 'pescado', 'legumbres', 'lacteos', 'huevos', 'panaderia', 'cereales', 'pasta-arroz', 'conservas', 'bebidas', 'salsas', 'congelados', 'otros-alimentos', 'limpieza', 'higiene']);
export const isPantryCat = (c) => PANTRY_CATS.has(c);
export const isHomeCat = (c) => c === 'limpieza' || c === 'higiene';
/** Where things are kept */
export const LOCATIONS = [['nevera', 'Nevera', 'fridge'], ['congelador', 'Congelador', 'snow'], ['despensa', 'Despensa', 'box'], ['hogar', 'Limpieza y aseo', 'home']];
const LOG_MAX = 40;
const withLog = (it, kind, extra = {}) => ({ log: [...(it.log || []), { at: today(), kind, ...extra }].slice(-LOG_MAX) });
/** Days between purchases of a product, when it was bought at least twice on different days */
export function cadenceOf(productId) {
  const p = productId && product(productId);
  if (!p) return null;
  const days = [...new Set(p.records.filter((r) => r.kind === 'purchase').map((r) => r.date))].sort();
  if (days.length < 2) return null;
  const gaps = days.slice(1).map((d, i) => daysBetween(days[i], d)).filter((g) => g > 0).slice(-5);
  if (!gaps.length) return null;
  return Math.max(1, Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length));
}

export function lifeOf(item) {
  if (item.frozen) return 120;
  const ing = item.key && ING[item.key];
  if (ing) return ing.life;
  return CAT_LIFE[item.cat] ?? 30;
}

let memo = { v: -1 };
function cached(key, fn) { const v = getVersion(); if (memo.v !== v) memo = { v }; if (!(key in memo)) memo[key] = fn(); return memo[key]; }

/**
 * Pantry rows with a computed state:
 *  ok        — probably there (confirmed, or bought recently)
 *  soon      — perishable, best used in the next days
 *  maybe-out — deduced from an old purchase: we can't tell, ask the user
 *  low       — the user said "queda poco"
 *  out       — the user said it ran out
 */
export function pantryRows() {
  return cached('rows', () => {
    const t = today();
    return all('pantry').map((it) => {
      const life = lifeOf(it);
      const since = daysBetween(it.boughtAt || t, t);
      let daysLeft = life - since;
      if (it.confirmedAt && daysBetween(it.boughtAt || t, it.confirmedAt) > life) daysLeft = 3 - daysBetween(it.confirmedAt, t);
      let state;
      const cadence = life > 30 ? cadenceOf(it.productId) : null;
      // long-lasting things (rice, detergent…): if you usually buy it every N days and it has been longer, ask
      const lapsed = cadence && since > cadence * 1.15 + 3 && !(it.confirmedAt && daysBetween(it.confirmedAt, t) <= cadence / 2);
      if (it.status === 'out') state = 'out';
      else if (it.status === 'low') state = 'low';
      else if (daysLeft < 0 && life <= 30) state = it.confirmedAt && daysBetween(it.confirmedAt, t) <= 2 ? 'soon' : 'maybe-out';
      else if (life <= 14 && daysLeft <= 2) state = 'soon';
      else if (lapsed) state = 'maybe-out';
      else state = 'ok';
      const confidence = it.confirmedAt && daysBetween(it.confirmedAt, t) <= Math.max(3, Math.min(life, 14)) ? 'confirmed' : 'estimated';
      return { ...it, life, since, daysLeft, state, confidence, cadence, lapsed: !!lapsed && state === 'maybe-out', perishable: life <= 14 };
    }).sort(by((r) => r.name));
  });
}

/** Ingredient keys the user can cook with right now (+ assumed staples) */
export function availableKeys() {
  return cached('keys', () => {
    const set = new Set(meta().profile.staples || []);
    for (const r of pantryRows()) if (r.key && (r.state === 'ok' || r.state === 'soon' || r.state === 'low')) set.add(r.key);
    return set;
  });
}
/** Ingredient keys that should be used soon (perishables close to their usual life) */
export function soonKeys() {
  return cached('soon', () => new Set(pantryRows().filter((r) => r.key && r.state === 'soon').map((r) => r.key)));
}
export const useSoonRows = () => cached('soonRows', () => pantryRows().filter((r) => r.state === 'soon').sort(by((r) => r.daysLeft)));
export const maybeOutRows = () => cached('maybeOut', () => pantryRows().filter((r) => r.state === 'maybe-out'));
export const pantryItemForKey = (key) => pantryRows().find((r) => r.key === key && r.state !== 'out');

/** After a purchase: every food line becomes (or refreshes) an estimated pantry item */
export function applyPurchaseToPantry(purchase) {
  const byProduct = new Map(all('pantry').map((p) => [p.productId, p]));
  const recs = [];
  for (const l of purchase.lines || []) {
    if (!isPantryCat(l.cat)) continue;
    const productId = l.productId || productIdFor(l.name);
    const cur = byProduct.get(productId);
    const key = l.ingredient !== undefined ? l.ingredient : ingredientFor(l.name, l.cat);
    const base = cur && (cur.boughtAt || '') > purchase.date ? null : cur;
    if (cur && !base) continue; // a newer purchase already refreshed it
    recs.push({
      ...(cur || {}), id: cur ? cur.id : uid('pa'), productId, name: l.name, key, cat: (cur && cur.catSet) ? cur.cat : l.cat,
      status: 'have', boughtAt: purchase.date, purchaseId: purchase.id, qty: l.qty, confirmedAt: null,
      price: l.unitPrice != null ? l.unitPrice : (cur ? cur.price : null), store: purchase.store, unit: (l.format && l.format.unit) || (cur && cur.unit) || null,
      frozen: l.cat === 'congelados' || (cur && cur.frozen) || false,
    });
  }
  if (recs.length) putMany('pantry', recs);
  return recs.length;
}

// every change is kept in the item's own history (what was used, when it ran out, where it was moved…)
const change = (id, p, kind, extra) => { const it = S.pantry[id]; return it ? patch('pantry', id, { ...p, ...withLog(it, kind, extra) }) : null; };
export function confirmHave(id) { return change(id, { status: 'have', confirmedAt: today() }, 'have'); }
export function markLow(id) { return change(id, { status: 'low', confirmedAt: today() }, 'low'); }
export function markOut(id, extra) { return change(id, { status: 'out', outAt: today() }, extra && extra.recipe ? 'used' : 'out', extra); }
export function toggleFrozen(id) { const it = S.pantry[id]; if (it) change(id, { frozen: !it.frozen, loc: it.frozen ? (it.loc === 'congelador' ? null : it.loc) : 'congelador', boughtAt: it.frozen ? it.boughtAt : today() }, it.frozen ? 'thawed' : 'frozen'); }
export function setLocation(id, loc) { const it = S.pantry[id]; if (!it) return null; return change(id, { loc, frozen: loc === 'congelador' }, 'moved', { loc }); }
export function setQuantity(id, qty) { return change(id, { qty: Math.max(0, Math.round(qty * 100) / 100) }, 'qty', { qty }); }
/** Correcting the section also teaches it for the next tickets with the same product */
export function setCategory(id, cat) {
  const it = S.pantry[id];
  if (!it || !CAT[cat]) return null;
  teachCategory(it.name, cat, it.productId);
  return change(id, { cat, catSet: true, key: isPantryCat(cat) && !isHomeCat(cat) ? ingredientFor(it.name, cat) : null }, 'cat', { cat });
}
export function removeItem(id) { return del('pantry', id); }
export function addManual({ name, cat, key, frozen = false, loc = null, qty = null }) {
  const productId = productIdFor(name);
  const existing = all('pantry').find((p) => p.productId === productId);
  const base = existing || {};
  const rec = { ...base, id: existing ? existing.id : uid('pa'), productId, name, cat, key: key !== undefined ? key : ingredientFor(name, cat), status: 'have', boughtAt: today(), confirmedAt: today(), frozen: frozen || loc === 'congelador', loc, qty: qty != null ? qty : base.qty, manual: true, ...withLog(base, 'added') };
  return put('pantry', rec);
}
/** Cooking used some ingredients: perishables used once are probably finished; the user can undo */
export function consumeForRecipe(recipe, finishedIds = []) {
  for (const id of finishedIds) markOut(id, { recipe: recipe && (recipe.short || recipe.name) });
}

export const STATE_LABEL = { ok: 'Lo tienes', soon: 'Usar pronto', 'maybe-out': '¿Aún te queda?', low: 'Queda poco', out: 'Se acabó' };
export function freshnessText(r) {
  if (r.state === 'out') return 'Se acabó';
  if (r.state === 'low') return 'Queda poco';
  if (r.state === 'maybe-out' && r.lapsed) return `Sueles comprarlo cada ${r.cadence} días · el último, hace ${r.since}`;
  if (r.state === 'maybe-out') return `Comprado hace ${r.since} días · sin confirmar`;
  if (r.state === 'soon') return r.daysLeft <= 0 ? 'Úsalo hoy' : r.daysLeft === 1 ? 'Mejor mañana como tarde' : `Mejor en ${r.daysLeft} días`;
  if (r.confidence === 'confirmed' && r.confirmedAt) { const d = daysBetween(r.confirmedAt, today()); return `${r.manual && r.confirmedAt === r.boughtAt ? 'Lo añadiste' : 'Lo confirmaste'} ${d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`}`; }
  if (!r.perishable) return r.since > 1 ? `Comprado hace ${r.since} días` : 'Comprado hace poco';
  return `Comprado hace ${r.since} ${r.since === 1 ? 'día' : 'días'}`;
}
export const catLabel = (c) => (CAT[c] || CAT.otros).short;
/** Where an item is kept: what the user chose, or what it usually is */
export const STORAGE_OF = (r) => (r.loc && LOCATIONS.some(([l]) => l === r.loc) ? r.loc : r.frozen ? 'congelador' : isHomeCat(r.cat) ? 'hogar'
  : (r.key && ING[r.key] && ING[r.key].store) || (r.cat === 'congelados' ? 'congelador' : ['carne', 'pescado', 'lacteos', 'huevos'].includes(r.cat) ? 'nevera' : 'despensa'));
export const LOG_LABEL = { have: 'Confirmaste que lo tienes', low: 'Marcaste que queda poco', out: 'Se acabó', used: 'Lo usaste', frozen: 'Lo congelaste', thawed: 'Lo sacaste del congelador', moved: 'Lo cambiaste de sitio', qty: 'Cambiaste la cantidad', cat: 'Cambiaste la sección', added: 'Lo añadiste a mano' };
export { addDays };
