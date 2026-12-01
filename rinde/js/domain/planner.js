// Rinde — meal planning. Flexible: any day, any meal, nothing mandatory.
import { S, put, patch, del, meta, getVersion } from '../core/store.js';
import { getRecipe, analyze, fitsProfile, allRecipes, recipeState, totalTime } from './kitchen.js';
import { soonKeys } from './pantry.js';
import { ING } from '../data/catalog.js';
import { uid, weekDays, addDays, today, by, rng, fromISO, round2, daysBetween } from '../core/util.js';

// Every day has three main meals; snacks are optional extras added from the day's menu.
// ('media' and 'merienda' remain readable for plans made with earlier versions.)
export const SLOTS = ['desayuno', 'media', 'comida', 'merienda', 'snack', 'cena'];
export const MAIN_SLOTS = ['desayuno', 'comida', 'cena'];
export const SNACK_SLOTS = ['media', 'merienda', 'snack'];
export const SLOT_LABEL = { desayuno: 'Desayuno', media: 'Media mañana', comida: 'Comida', merienda: 'Merienda', snack: 'Snack', cena: 'Cena' };
export const SLOT_EMOJI = { desayuno: 'cafe', media: 'manzana', comida: 'olla', merienda: 'galleta', snack: 'manzana', cena: 'luna' };
export const activeSlots = () => MAIN_SLOTS.slice();
/** Which recipe meal fits a slot (snacks look for "merienda" recipes) */
export const mealOfSlot = (slot) => (SNACK_SLOTS.includes(slot) ? 'merienda' : slot);
const emptyDay = (date) => ({ id: date, meals: {}, free: false });
export const day = (date) => S.plan[date] || emptyDay(date);
export const entries = (date, slot) => (day(date).meals[slot] || []);

export function addEntry(date, slot, { recipeId, text, servings }) {
  const d = day(date);
  const r = recipeId ? getRecipe(recipeId) : null;
  const e = { id: uid('me'), recipeId: recipeId || null, text: text || null, servings: servings || (r ? Math.max(meta().profile.people || 2, 1) : 1), done: false, addedAt: Date.now() };
  const meals = { ...d.meals, [slot]: [...(d.meals[slot] || []), e] };
  put('plan', { ...d, meals, free: false });
  return e;
}
export function updateEntry(date, slot, id, p) {
  const d = day(date);
  const meals = { ...d.meals, [slot]: (d.meals[slot] || []).map((e) => (e.id === id ? { ...e, ...p } : e)) };
  put('plan', { ...d, meals });
}
export function removeEntry(date, slot, id) {
  const d = day(date);
  const list = (d.meals[slot] || []).filter((e) => e.id !== id);
  const meals = { ...d.meals, [slot]: list };
  const empty = Object.values(meals).every((l) => !l || !l.length) && !d.free && !d.note;
  if (empty) del('plan', date); else put('plan', { ...d, meals });
}
export function moveEntry(fromDate, fromSlot, id, toDate, toSlot) {
  const e = entries(fromDate, fromSlot).find((x) => x.id === id);
  if (!e) return;
  removeEntry(fromDate, fromSlot, id);
  const d = day(toDate);
  put('plan', { ...d, free: false, meals: { ...d.meals, [toSlot]: [...(d.meals[toSlot] || []), { ...e, done: false }] } });
}
export function setFree(date, free, note) {
  const d = day(date);
  put('plan', { ...d, free, note: note ?? d.note ?? '' });
}
export function clearDay(date) { del('plan', date); }
/** Copy a whole day (meals, free day) onto another, adding to what is already there */
export function copyDay(from, to) {
  const s = day(from), d = day(to);
  const meals = { ...d.meals };
  let n = 0;
  for (const [slot, list] of Object.entries(s.meals || {})) {
    if (!list || !list.length) continue;
    meals[slot] = [...(meals[slot] || []), ...list.map((e) => ({ ...e, id: uid('me'), done: false, addedAt: Date.now() }))];
    n += list.length;
  }
  if (!n && !s.free) return 0;
  put('plan', { ...d, meals, free: n ? false : s.free, note: d.note || s.note || '' });
  return n || 1;
}

/** Everything planned in a range, flattened */
export function plannedBetween(from, to) {
  const out = [];
  for (const d of Object.values(S.plan)) {
    if (d.id < from || d.id > to) continue;
    for (const [slot, list] of Object.entries(d.meals || {})) for (const e of list || []) out.push({ date: d.id, slot, ...e });
  }
  return out.sort(by((e) => e.date + SLOTS.indexOf(e.slot)));
}
export function weekSummary(start) {
  const days = weekDays(start);
  const list = plannedBetween(days[0], days[6]);
  const recipes = list.filter((e) => e.recipeId && getRecipe(e.recipeId));
  let cost = 0, known = 0;
  for (const e of recipes) { const a = analyze(e.recipeId, e.servings); if (a) { cost += a.cost; known++; } }
  return { days, entries: list, planned: list.length, done: list.filter((e) => e.done).length, cost: round2(cost), free: days.filter((d) => day(d).free).length };
}
/** Missing ingredients for the planned (not yet cooked) meals from `from` to `to` */
export function missingFor(from, to) {
  const need = new Map();
  for (const e of plannedBetween(from, to)) {
    if (e.done || !e.recipeId) continue;
    const a = analyze(e.recipeId, e.servings);
    if (!a) continue;
    for (const i of a.missing) {
      const cur = need.get(i.key) || { key: i.key, name: i.name, qty: 0, unit: i.unit, recipes: [] };
      if (cur.unit === i.unit && i.qty != null) cur.qty += i.qty; else if (cur.qty === 0) { cur.qty = i.qty; cur.unit = i.unit; }
      cur.recipes.push(a.recipe.short || a.recipe.name);
      need.set(i.key, cur);
    }
  }
  return [...need.values()];
}

/**
 * Suggest recipes for the empty lunch/dinner slots of a week.
 * Priorities: what you already have, perishables early in the week, variety, quick dinners on weekdays.
 */
export function autoPlan(start, { slots = ['comida', 'cena'], seed = Date.now(), onlyEmpty = true, fromToday = true } = {}) {
  const rand = rng(seed);
  const days = weekDays(start).filter((d) => !fromToday || d >= today());
  const used = new Map();
  const typesByDay = [];
  for (const e of plannedBetween(addDays(start, -3), addDays(start, 6))) if (e.recipeId) used.set(e.recipeId, (used.get(e.recipeId) || 0) + 1);
  const soon = soonKeys();
  const pool = allRecipes().filter((r) => fitsProfile(r) && r.type !== 'postre');
  const out = [];
  days.forEach((date, di) => {
    const dd = day(date);
    if (dd.free) return;
    const wd = fromISO(date).getDay();
    const weekend = wd === 0 || wd === 6;
    for (const slot of slots) {
      if (onlyEmpty && entries(date, slot).length) continue;
      let best = null;
      for (const r of pool) {
        if (!r.meals.includes(slot)) continue;
        if (r.type === 'desayuno' && slot !== 'desayuno') continue;
        const a = analyze(r);
        let s = a.ratio * 42 + (a.canCook ? 14 : 0) - a.missing.length * 5;
        const perish = r.ings.filter(([k]) => soon.has(k)).length;
        s += perish * 12 * (1 - di / 7);
        const freshMeat = r.ings.some(([k]) => ING[k] && ING[k].meat && ING[k].life <= 4);
        if (freshMeat) s += 6 - di * 1.5;
        if (slot === 'cena' && !weekend && totalTime(r) <= 25) s += 7;
        if (slot === 'cena' && totalTime(r) > 50) s -= 10;
        if (slot === 'comida' && (r.tags || []).includes('cuchara') && !weekend) s += 3;
        if (recipeState(r.id).fav) s += 6;
        if (meta().profile.saveMode) s -= Math.max(-8, (a.perServing - 1.1) * 14);
        const u = used.get(r.id) || 0;
        s -= u * 40;
        const prevTypes = typesByDay[di - 1] || [];
        const todayTypes = typesByDay[di] || [];
        if (todayTypes.includes(r.type)) s -= 18;
        if (prevTypes.includes(r.type)) s -= 7;
        s += rand() * 9;
        if (!best || s > best.s) best = { r, s };
      }
      if (best) {
        out.push({ date, slot, recipeId: best.r.id });
        used.set(best.r.id, (used.get(best.r.id) || 0) + 1);
        (typesByDay[di] = typesByDay[di] || []).push(best.r.type);
      }
    }
  });
  return out;
}
export function applyPlan(proposals) {
  const people = Math.max(meta().profile.people || 2, 1);
  const byDate = new Map();
  for (const p of proposals) { if (!byDate.has(p.date)) byDate.set(p.date, []); byDate.get(p.date).push(p); }
  for (const [date, list] of byDate) {
    const d = day(date);
    const meals = { ...d.meals };
    for (const p of list) meals[p.slot] = [...(meals[p.slot] || []), { id: uid('me'), recipeId: p.recipeId, servings: people, done: false, addedAt: Date.now() }];
    put('plan', { ...d, meals, free: false });
  }
}
export function copyWeek(fromStart, toStart) {
  const src = weekDays(fromStart), dst = weekDays(toStart);
  src.forEach((d, i) => {
    const s = S.plan[d];
    if (!s) return;
    const meals = {};
    for (const [slot, list] of Object.entries(s.meals || {})) meals[slot] = (list || []).map((e) => ({ ...e, id: uid('me'), done: false }));
    put('plan', { id: dst[i], meals, free: s.free, note: s.note || '' });
  });
}
export const todayEntries = () => {
  const t = today();
  return SLOTS.flatMap((slot) => entries(t, slot).map((e) => ({ ...e, slot, date: t })));
};
export function nextMeal() {
  const h = new Date().getHours();
  const order = h < 11 ? ['desayuno', 'media', 'comida', 'merienda', 'snack', 'cena'] : h < 16 ? ['comida', 'merienda', 'snack', 'cena'] : h < 22 ? ['cena'] : [];
  const t = today();
  for (const slot of order) { const e = entries(t, slot).find((x) => !x.done); if (e) return { ...e, slot, date: t }; }
  return null;
}
export const daysPlanned = (from, to) => new Set(plannedBetween(from, to).map((e) => e.date)).size;
export { daysBetween };
