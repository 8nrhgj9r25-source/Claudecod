// Rinde — user actions that touch several parts of the model at once (cook, plan, favourite…).
import { S, put, patch, meta } from './core/store.js';
import { today } from './core/util.js';
import { getRecipe, analyze, recipeState, totalTime, coreIngredients, isVeggie } from './domain/kitchen.js';
import { pantryRows, markOut } from './domain/pantry.js';
import { addEntry, updateEntry } from './domain/planner.js';
import { logEvent } from './domain/game.js';
import { ING } from './data/catalog.js';
import { all } from './core/store.js';

export function toggleFav(id) {
  const st = recipeState(id);
  const fav = !st.fav;
  put('recipeState', { ...st, id, fav, savedAt: fav ? Date.now() : st.savedAt });
  if (fav && !st.savedOnce) { patch('recipeState', id, { savedOnce: true }); logEvent('save-recipe', { ref: id }); }
  return fav;
}
export function markSeen(id) {
  const st = recipeState(id);
  if (st.seen) return;
  put('recipeState', { ...st, id, seen: true });
  logEvent('discover', { ref: id });
}

/**
 * The user cooked a recipe. Updates history, gives credit for using perishables and
 * optionally marks pantry items as finished.
 */
export function cooked(recipeId, { servings, finished = [], planned } = {}) {
  const r = getRecipe(recipeId);
  if (!r) return null;
  const a = analyze(r, servings);
  const st = recipeState(recipeId);
  const first = !st.cooked;
  put('recipeState', { ...st, id: recipeId, cooked: (st.cooked || 0) + 1, lastCooked: today() });
  const usedKeys = new Set(a.ings.filter((i) => i.status !== 'missing').map((i) => i.via || i.key));
  const rows = pantryRows();
  const frozen = rows.some((p) => p.frozen && usedKeys.has(p.key));
  const veg = r.ings.some(([k, , , o = {}]) => !o.opt && ING[k] && (ING[k].cat === 'verduras' || ING[k].cat === 'frutas') && ING[k].life <= 14);
  const intl = !['casera', 'española', 'gallega', 'asturiana'].includes(r.cuisine);
  const res = logEvent('cook', { ref: recipeId, pts: 10 + (first ? 5 : 0), info: { canCook: a.canCook, first, time: totalTime(r), core: coreIngredients(r).length, intl, frozen, veg, veggie: isVeggie(r), name: r.short || r.name } });
  let soonUsed = 0;
  for (const i of a.ings) if (i.soon && i.status !== 'missing') { logEvent('use-soon', { ref: i.via || i.key }); soonUsed++; }
  for (const id of finished) markOut(id, { recipe: r.short || r.name });
  if (planned) updateEntry(planned.date, planned.slot, planned.id, { done: true });
  return { ...res, first, soonUsed, recipe: r };
}

export function planRecipe(date, slot, recipeId, servings) {
  const e = addEntry(date, slot, { recipeId, servings: servings || Math.max(meta().profile.people || 2, 1) });
  const a = analyze(recipeId, e.servings);
  logEvent('plan', { ref: recipeId, info: { perServing: a ? a.perServing : null } });
  return e;
}
export function setMealDone(date, slot, entry, done) {
  updateEntry(date, slot, entry.id, { done });
  if (done) logEvent('meal-done', { ref: entry.recipeId || null });
}
export function pantryReviewed(count) {
  if (count >= 3) logEvent('pantry-review', { info: { count } });
}
export function listReady() {
  const n = all('list').filter((i) => !i.checked).length;
  if (n >= 8 && !all('events').some((e) => e.type === 'list-ready' && e.date === today())) logEvent('list-ready', { pts: 0 });
}
export { S };
