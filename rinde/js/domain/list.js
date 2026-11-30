// Rinde — one shopping list fed by recipes, the menu, the pantry, habits and the user.
import { S, all, put, putMany, patch, del, meta, getVersion } from '../core/store.js';
import { ING, CAT, guessCategory, ingredientFor } from '../data/catalog.js';
import { uid, norm, by, round2, today } from '../core/util.js';
import { analyze, getRecipe } from './kitchen.js';
import { catalog, productIdFor, ingredientPrice } from './products.js';
import { listUnit, addQty, toBase } from './units.js';

const mergeKey = (it) => (it.key ? 'k:' + it.key : it.productId ? 'p:' + it.productId : 'n:' + norm(it.name));

let memo = { v: -1 };
function cached(key, fn) { const v = getVersion(); if (memo.v !== v) memo = { v }; if (!(key in memo)) memo[key] = fn(); return memo[key]; }

/** Price estimate for a list row, always labelled with where it comes from */
export function estimate(it) {
  if (it.productId) {
    const p = catalog().get(it.productId);
    if (p && p.last && p.last.price != null) {
      const n = it.unit === 'ud' || !it.unit ? (it.qty || 1) : 1;
      return { price: round2(p.last.price * n), kind: 'historical', label: `según tu compra del ${p.last.date.slice(8, 10)}/${p.last.date.slice(5, 7)}` };
    }
  }
  if (it.key) {
    const own = ingredientPrice(it.key);
    if (own) {
      let price = own.pack;
      const ing = ING[it.key];
      if (it.qty != null && (it.unit === 'g' || it.unit === 'ml') && own.unit !== 'ud') {
        const b = toBase(it.qty, it.unit, ing);
        const amount = own.unit === 'kg' ? b.kg : b.l;
        const packSize = own.product.last.format ? (own.product.last.format.kg || own.product.last.format.l || own.product.last.format.weighedKg) : null;
        if (amount && packSize) price = own.pack * Math.max(1, Math.ceil(amount / packSize - 0.05));
      }
      return { price: round2(price), kind: 'historical', label: 'según tu última compra' };
    }
    const ing = ING[it.key];
    if (ing && ing.ref) {
      const [p, u] = ing.ref;
      let price = null;
      if (u === 'ud') price = p * (it.unit === 'ud' && it.qty ? it.qty : 1);
      else if (it.qty != null && (it.unit === 'g' || it.unit === 'ml')) price = Math.max(p * it.qty / 1000, p * 0.25);
      else if (it.unit === 'ud' && it.qty && ing.g) price = p * (it.qty * ing.g) / 1000;
      if (price != null) return { price: round2(price), kind: 'estimate', label: 'precio orientativo' };
    }
  }
  return null;
}

export function listRows() {
  return cached('rows', () => {
    const aisles = meta().settings.aisles || [];
    const rank = (c) => { const i = aisles.indexOf(c); return i < 0 ? 99 : i; };
    return all('list').map((it) => ({ ...it, est: estimate(it) })).sort(by((it) => `${it.checked ? 1 : 0}-${String(rank(it.cat)).padStart(2, '0')}-${norm(it.name)}`));
  });
}
export function listTotals() {
  return cached('totals', () => {
    const rows = listRows();
    let est = 0, estN = 0, checkedEst = 0;
    for (const r of rows) if (r.est) { est += r.est.price; estN++; if (r.checked) checkedEst += r.est.price; }
    return { count: rows.length, pending: rows.filter((r) => !r.checked).length, checked: rows.filter((r) => r.checked).length, est: round2(est), estN, checkedEst: round2(checkedEst) };
  });
}
export const inList = (keyOrName) => all('list').some((it) => it.key === keyOrName || it.productId === keyOrName || norm(it.name) === norm(keyOrName));

/**
 * Add items, merging duplicates (same ingredient, same product or same name).
 * item: { name, key?, productId?, cat?, qty?, unit?, note?, source: {type, label, ref} }
 */
export function addToList(items) {
  const current = new Map(all('list').map((it) => [mergeKey(it), it]));
  // also index by key for product rows, so "Leche entera" and a recipe's "Leche" meet
  for (const it of all('list')) if (it.key && !current.has('k:' + it.key)) current.set('k:' + it.key, it);
  let added = 0, merged = 0;
  const writes = [];
  for (const raw of items) {
    const name = raw.name || (raw.key && ING[raw.key] ? ING[raw.key].name : '');
    if (!name) continue;
    const key = raw.key !== undefined ? raw.key : (raw.productId ? ingredientFor(name, raw.cat) : ingredientFor(name, raw.cat || guessCategory(name)));
    const cat = raw.cat || (key && ING[key] ? ING[key].cat : guessCategory(name));
    const unit = raw.unit ? listUnit(raw.unit) : null;
    const it = { name, key: key || null, productId: raw.productId || null, cat, qty: unit ? raw.qty ?? null : raw.qty && !raw.unit ? raw.qty : null, unit: unit || (raw.qty && !raw.unit ? 'ud' : null), note: raw.note || '', sources: raw.source ? [raw.source] : [] };
    const mk = mergeKey(it);
    const ex = current.get(mk) || (it.key ? current.get('k:' + it.key) : null);
    if (ex) {
      const q = addQty(ex.qty != null ? { qty: ex.qty, unit: ex.unit } : null, it.qty != null ? { qty: it.qty, unit: it.unit } : null);
      const sources = [...(ex.sources || [])];
      for (const s of it.sources) if (!sources.some((x) => x.type === s.type && x.ref === s.ref && x.label === s.label)) sources.push(s);
      const upd = { ...ex, qty: q ? q.qty : ex.qty, unit: q ? q.unit : ex.unit, sources, checked: false, productId: ex.productId || it.productId };
      current.set(mk, upd);
      writes.push(upd);
      merged++;
    } else {
      const rec = { ...it, id: uid('li'), checked: false, createdAt: Date.now() };
      current.set(mk, rec);
      writes.push(rec);
      added++;
    }
  }
  if (writes.length) putMany('list', writes);
  return { added, merged };
}
export function toggle(id) { const it = S.list[id]; if (it) patch('list', id, { checked: !it.checked, checkedAt: !it.checked ? Date.now() : null }); }
export function updateItem(id, p) { return patch('list', id, p); }
export function removeItem(id) { return del('list', id); }
export function clearChecked() { const gone = all('list').filter((i) => i.checked); for (const i of gone) del('list', i.id); return gone; }
export function uncheckAll() { putMany('list', all('list').filter((i) => i.checked).map((i) => ({ ...i, checked: false, checkedAt: null }))); }
export function restore(items) { putMany('list', items); }

export function recipeMissingItems(recipeId, servings) {
  const a = analyze(recipeId, servings);
  if (!a) return [];
  const label = a.recipe.short || a.recipe.name;
  return a.missing.map((i) => ({ name: i.name, key: i.key, qty: i.qty, unit: i.unit, source: { type: 'recipe', ref: recipeId, label } }));
}
export function addRecipeMissing(recipeId, servings) { return addToList(recipeMissingItems(recipeId, servings)); }
export function addMenuMissing(missing, label = 'Menú de la semana') {
  return addToList(missing.map((m) => ({ name: m.name, key: m.key, qty: m.qty, unit: m.unit, source: { type: 'menu', ref: label, label: m.recipes.slice(0, 2).join(', ') + (m.recipes.length > 2 ? '…' : '') } })));
}
export function addProducts(prods, type = 'habitual') {
  return addToList(prods.map((p) => ({ name: p.name, productId: p.id, cat: p.cat, key: p.ingredient, qty: 1, unit: 'ud', source: { type, label: type === 'habitual' ? 'Habitual' : type === 'pantry' ? 'Se acabó' : 'Repetir compra' } })));
}
export function addFree(name, extra = {}) {
  const pid = productIdFor(name);
  const known = catalog().get(pid);
  return addToList([{ name: known ? known.name : name, productId: known ? pid : null, cat: known ? known.cat : guessCategory(name), qty: extra.qty || null, unit: extra.qty ? 'ud' : null, note: extra.note, source: { type: 'manual', label: 'Añadido por ti' } }]);
}
export const SOURCE_LABEL = { recipe: 'Receta', menu: 'Menú', manual: 'Tú', habitual: 'Habitual', pantry: 'Despensa', challenge: 'Reto', repeat: 'Repetir compra' };
export const catOrder = () => meta().settings.aisles || [];
export const catShort = (c) => (CAT[c] || CAT.otros).short;
export { today };
