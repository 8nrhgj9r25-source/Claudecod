// Rinde — assisted pantry. Built from purchases, corrected by the user in one tap.
// It never claims certainty: items deduced from a purchase stay "estimated" until confirmed.
import { S, all, put, putMany, patch, del, meta, getVersion } from '../core/store.js';
import { ING, CAT, ingredientFor } from '../data/catalog.js';
import { today, daysBetween, uid, by, addDays } from '../core/util.js';
import { productIdFor } from './products.js';

const CAT_LIFE = { 'fruta-verdura': 7, carne: 3, pescado: 2, lacteos: 14, panaderia: 6, despensa: 365, conservas: 500, dulces: 120, bebidas: 180, congelados: 150, limpieza: 9999, higiene: 9999, otros: 60 };
const PANTRY_CATS = new Set(['fruta-verdura', 'carne', 'pescado', 'lacteos', 'panaderia', 'despensa', 'conservas', 'dulces', 'bebidas', 'congelados']);
export const isPantryCat = (c) => PANTRY_CATS.has(c);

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
      if (it.status === 'out') state = 'out';
      else if (it.status === 'low') state = 'low';
      else if (daysLeft < 0 && life <= 30) state = it.confirmedAt && daysBetween(it.confirmedAt, t) <= 2 ? 'soon' : 'maybe-out';
      else if (life <= 14 && daysLeft <= 2) state = 'soon';
      else state = 'ok';
      const confidence = it.confirmedAt && daysBetween(it.confirmedAt, t) <= Math.max(3, Math.min(life, 14)) ? 'confirmed' : 'estimated';
      return { ...it, life, since, daysLeft, state, confidence, perishable: life <= 14 };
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
      ...(cur || {}), id: cur ? cur.id : uid('pa'), productId, name: l.name, key, cat: l.cat,
      status: 'have', boughtAt: purchase.date, purchaseId: purchase.id, qty: l.qty, confirmedAt: null,
      frozen: l.cat === 'congelados' || (cur && cur.frozen) || false,
    });
  }
  if (recs.length) putMany('pantry', recs);
  return recs.length;
}

export function confirmHave(id) { return patch('pantry', id, { status: 'have', confirmedAt: today() }); }
export function markLow(id) { return patch('pantry', id, { status: 'low', confirmedAt: today() }); }
export function markOut(id) { return patch('pantry', id, { status: 'out', outAt: today() }); }
export function toggleFrozen(id) { const it = S.pantry[id]; if (it) patch('pantry', id, { frozen: !it.frozen, boughtAt: it.frozen ? it.boughtAt : today() }); }
export function removeItem(id) { return del('pantry', id); }
export function addManual({ name, cat, key, frozen = false }) {
  const productId = productIdFor(name);
  const existing = all('pantry').find((p) => p.productId === productId);
  const rec = { ...(existing || {}), id: existing ? existing.id : uid('pa'), productId, name, cat, key: key !== undefined ? key : ingredientFor(name, cat), status: 'have', boughtAt: today(), confirmedAt: today(), frozen, manual: true };
  return put('pantry', rec);
}
/** Cooking used some ingredients: perishables used once are probably finished; the user can undo */
export function consumeForRecipe(recipe, finishedIds = []) {
  for (const id of finishedIds) markOut(id);
}

export const STATE_LABEL = { ok: 'Lo tienes', soon: 'Usar pronto', 'maybe-out': '¿Aún te queda?', low: 'Queda poco', out: 'Se acabó' };
export function freshnessText(r) {
  if (r.state === 'out') return 'Se acabó';
  if (r.state === 'low') return 'Queda poco';
  if (r.state === 'maybe-out') return `Comprado hace ${r.since} días · sin confirmar`;
  if (r.state === 'soon') return r.daysLeft <= 0 ? 'Úsalo hoy' : r.daysLeft === 1 ? 'Mejor mañana como tarde' : `Mejor en ${r.daysLeft} días`;
  if (r.confidence === 'confirmed') return 'Confirmado';
  if (!r.perishable) return r.since > 1 ? `Comprado hace ${r.since} días` : 'Comprado hace poco';
  return `Comprado hace ${r.since} ${r.since === 1 ? 'día' : 'días'}`;
}
export const catLabel = (c) => (CAT[c] || CAT.otros).short;
export const STORAGE_OF = (r) => (r.frozen ? 'congelador' : (r.key && ING[r.key] && ING[r.key].store) || (r.cat === 'congelados' ? 'congelador' : ['carne', 'pescado', 'lacteos'].includes(r.cat) ? 'nevera' : 'despensa'));
export { addDays };
