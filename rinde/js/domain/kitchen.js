// Rinde — recipe intelligence: what you have, what's missing, estimated cost, recommendations.
import { S, all, meta, getVersion } from '../core/store.js';
import { RECIPES, RECIPE } from '../data/recipes.js';
import { ING, inSeason } from '../data/catalog.js';
import { availableKeys, soonKeys, pantryItemForKey, pantryRows } from './pantry.js';
import { ingredientPrice } from './products.js';
import { toBase, scaleQty } from './units.js';
import { norm, round2, by, now, rng, today, daysBetween } from '../core/util.js';
import { countryOf, CUISINE } from '../data/cuisines.js';
import { PHOTO_CREDITS } from '../data/photo-credits.js';

let memo = { v: -1 };
function cached(key, fn) { const v = getVersion(); if (memo.v !== v) memo = { v }; if (!(key in memo)) memo[key] = fn(); return memo[key]; }

export function allRecipes() {
  return cached('all', () => [...RECIPES, ...all('userRecipes').map((r) => ({ ...r, user: true }))]);
}
export const getRecipe = (id) => RECIPE[id] || (S.userRecipes[id] ? { ...S.userRecipes[id], user: true } : null);
export const recipeState = (id) => S.recipeState[id] || { id, fav: false, cooked: 0 };
export const totalTime = (r) => (r.time ? r.time[0] + r.time[1] : 30);
// only photos with their licence and author recorded are shown (photo-credits.js is written with the photos)
export const imgOf = (r, size = 's') => (r.img === false || r.user || !PHOTO_CREDITS[r.img || r.id] ? null : `img/r/${r.img || r.id}${size === 'l' ? '' : '-s'}.webp`);

// ---------------------------------------------------------------- cost
const PLACEHOLDER_UNITS = { pizca: true };
function ingredientCost(key, qty, unit) {
  const ing = ING[key];
  if (!ing || qty == null || PLACEHOLDER_UNITS[unit]) return { cost: 0, known: false, skip: true };
  const base = toBase(qty, unit, ing);
  const own = ingredientPrice(key);
  const tryPrice = (per, pu) => {
    if (pu === 'kg' && base.kg != null) return base.kg * per;
    if (pu === 'l' && base.l != null) return base.l * per;
    if (pu === 'l' && base.kg != null) return base.kg * per; // liquids: 1 kg ≈ 1 l
    if (pu === 'kg' && base.l != null) return base.l * per;
    if (pu === 'ud' && base.ud != null) return base.ud * per;
    if (pu === 'ud' && base.kg != null && ing.g) return (base.kg * 1000 / ing.g) * per;
    return null;
  };
  if (own) {
    let per = own.perUnit;
    // a pack priced "per unit" without known size (eggs, yogurts…) is not a per-piece price
    if (own.unit === 'ud' && own.product.last && !(own.product.last.format || {}).packUnits && ing.ref && ing.ref[1] === 'ud' && own.pack > ing.ref[0] * 3) per = null;
    if (per != null) { const c = tryPrice(per, own.unit); if (c != null) return { cost: c, known: true }; }
  }
  if (ing.ref) { const c = tryPrice(ing.ref[0], ing.ref[1]); if (c != null) return { cost: c, known: false }; }
  return { cost: 0, known: false, skip: true };
}

// ---------------------------------------------------------------- analysis
function satisfied(key, alts, avail) {
  if (avail.has(key)) return key;
  for (const a of alts || []) if (avail.has(a)) return a;
  return null;
}
/** Full analysis of a recipe for the current pantry, at a number of servings */
export function analyze(recipe, servings) {
  const r = typeof recipe === 'string' ? getRecipe(recipe) : recipe;
  if (!r) return null;
  const s = servings || r.serves;
  const k = `an_${r.id}_${s}`;
  return cached(k, () => {
    const factor = s / r.serves;
    const avail = availableKeys();
    const soon = soonKeys();
    const staples = new Set(meta().profile.staples || []);
    let total = 0, knownCost = 0, nKnown = 0, nCost = 0;
    const ings = r.ings.map(([key, qty, unit, opts = {}]) => {
      const q = scaleQty(qty, unit, factor);
      const staple = staples.has(key);
      const via = satisfied(key, opts.alt, avail);
      const status = via ? (via === key ? (staple && !pantryItemForKey(key) ? 'staple' : 'have') : 'alt') : opts.opt ? 'optional' : 'missing';
      const c = ingredientCost(via || key, q, unit);
      if (!c.skip && !opts.opt) { total += c.cost; nCost++; if (c.known) { nKnown++; knownCost += c.cost; } }
      return { key, name: ING[key] ? ING[key].name : key, qty: q, unit, opt: !!opts.opt, alt: opts.alt || [], note: opts.note, staple, via, status, soon: soon.has(via || key), cost: c.skip ? null : c.cost, known: !!c.known };
    });
    const needed = ings.filter((i) => !i.opt && !i.staple);
    const missing = needed.filter((i) => i.status === 'missing');
    const have = needed.length - missing.length;
    return {
      recipe: r, servings: s, ings, missing, have, needed: needed.length,
      ratio: needed.length ? have / needed.length : 1,
      canCook: missing.length === 0,
      usesSoon: ings.filter((i) => i.soon && i.status !== 'missing').map((i) => i.name),
      cost: round2(total), perServing: round2(total / s), costKnown: nKnown, costItems: nCost,
    };
  });
}

// ---------------------------------------------------------------- the person's profile
// Everything the welcome interview asks is used here: diets and foods to avoid decide what is shown at all;
// cuisines, cooking time, goals and "alto en proteínas / bajo en azúcar" decide the order.
const DISLIKE_KEYS = {
  champinon: ['champinon'], cebolla: ['cebolla', 'cebolleta'], berenjena: ['berenjena'], cilantro: ['cilantro'], huevo: ['huevo', 'mayonesa'],
  pimiento: ['pimiento', 'piquillo', 'pimientos-congelados'], picante: ['guindilla', 'pasta-curry'],
  legumbres: ['lentejas', 'garbanzos', 'alubias', 'fabada-lata', 'alubias-negras', 'alubias-rojas', 'lentejas-rojas'],
  queso: ['queso-rallado', 'mozzarella', 'queso-crema', 'queso-lonchas', 'queso-tierno', 'queso-feta'], pescado: ['atun', 'pescado-blanco', 'salmon'],
  marisco: ['salpicon', 'gambas'], cerdo: ['cerdo-tacos', 'lomo-cerdo', 'chorizo', 'jamon', 'compango', 'bacon', 'fabada-lata'],
};
const LEGACY_DIETS = { vegana: ['vegano'], vegetariana: ['vegetariano'], singluten: ['singluten'], sinlactosa: ['sinlactosa'] };
/** The chosen diets (the interview allows several; older profiles kept a single one) */
export const dietsOf = (p = meta().profile) => (p.diets && p.diets.length ? p.diets : LEGACY_DIETS[p.diet] || []);
const stem = (w) => w.replace(/(es|s)$/, '');
/** Ingredient keys matching a food written by hand ("coco" → leche de coco): any word of the name starting with it */
export function keysForFood(text) {
  const t = stem(norm(text || '').trim());
  if (t.length < 3) return [];
  return Object.values(ING).filter((i) => norm(i.name).split(/[^a-z0-9ñ]+/).some((w) => w && stem(w).startsWith(t)) || i.key === t).map((i) => i.key);
}
function rulesFor(p) {
  const diets = dietsOf(p);
  const banned = new Set([...(p.dislikes || []).flatMap((d) => DISLIKE_KEYS[d] || [d]), ...(p.avoidCustom || []).flatMap(keysForFood)]);
  const vegan = diets.includes('vegano'), veg = vegan || diets.includes('vegetariano');
  const noGluten = diets.includes('singluten'), noLactose = diets.includes('sinlactosa');
  const ok = (k) => {
    const i = ING[k] || {};
    if (banned.has(k)) return false;
    if (veg && (i.meat || i.fish)) return false;
    if (vegan && (i.dairy || i.egg || k === 'miel')) return false;
    if (noGluten && i.gluten) return false;
    if (noLactose && i.dairy) return false;
    return true;
  };
  return { ok, diets, banned };
}
const rules = (p) => (p === meta().profile ? cached('rules', () => rulesFor(p)) : rulesFor(p));
/** False when the recipe can't be made for this person (a diet or a food they avoid, with no alternative listed) */
export function fitsProfile(r, profile = meta().profile) {
  const { ok } = rules(profile);
  for (const [key, , , opts = {}] of r.ings) {
    if (opts.opt) continue;
    if (!ok(key) && !(opts.alt || []).some(ok)) return false;
  }
  return true;
}
const PROTEIN = new Set(['lentejas', 'garbanzos', 'alubias', 'fabada-lata', 'huevo', 'queso-tierno', 'yogur']);
const SWEET = new Set(['azucar', 'miel', 'chocolate', 'galletas']);
const LIGHT_TYPES = new Set(['ensalada', 'verdura', 'legumbres', 'sopa']);
const core = (r) => r.ings.filter(([, , , o = {}]) => !o.opt).map(([k]) => k);
export const isHighProtein = (r) => core(r).some((k) => (ING[k] && (ING[k].meat || ING[k].fish)) || PROTEIN.has(k));
export const isSweet = (r) => r.type === 'postre' || core(r).some((k) => SWEET.has(k));
export const isLight = (r) => LIGHT_TYPES.has(r.type) || (r.tags || []).includes('fria');
/** True when the recipe comes from one of the cuisines chosen in the interview */
export const fromMyCuisines = (r, p = meta().profile) => { const c = countryOf(r); return !!c && (p.cuisines || []).includes(c); };
/** How well a recipe matches what the person told us (added to the general score) */
function personalScore(r, a, p) {
  let s = 0;
  if (fromMyCuisines(r, p)) s += 12;
  const t = totalTime(r);
  if (p.cookTime === 'rapido') s += t <= 20 ? 10 : t <= 30 ? 0 : t <= 45 ? -12 : -24;
  else if (p.cookTime === 'normal') s += t <= 45 ? 2 : t <= 70 ? -10 : -20;
  else if (p.cookTime === 'disfruto' && t > 40) s += 3;
  const goals = p.goals || [];
  if (goals.includes('ahorrar')) s += Math.max(-10, Math.min(10, (1.4 - a.perServing) * 10));
  if (goals.includes('aprovechar')) s += a.usesSoon.length * 8;
  if (goals.includes('sano')) s += isLight(r) ? 8 : r.type === 'postre' ? -8 : 0;
  if (goals.includes('descubrir') && !recipeState(r.id).cooked) s += 5;
  if (goals.includes('organizar') && (r.tags || []).includes('tupper')) s += 5;
  const diets = dietsOf(p);
  if (diets.includes('proteina') && isHighProtein(r)) s += 8;
  if (diets.includes('bajoazucar') && isSweet(r)) s -= 14;
  return s;
}
export function isVeggie(r) { return r.ings.every(([k, , , o = {}]) => o.opt || !(ING[k] && (ING[k].meat || ING[k].fish)) || (o.alt || []).some((a) => ING[a] && !ING[a].meat && !ING[a].fish)); }
export const coreIngredients = (r) => r.ings.filter(([k, , , o = {}]) => !o.opt && !(meta().profile.staples || []).includes(k));
export function isSeasonal(r, month = now().getMonth() + 1) {
  if (r.season) return r.season.includes(month);
  const seasonal = new Set(inSeason(month));
  return coreIngredients(r).some(([k]) => seasonal.has(k)) && coreIngredients(r).filter(([k]) => ING[k] && ING[k].season).every(([k]) => seasonal.has(k));
}
/** Visible tags for cards, most useful first */
export function tagsFor(r, a = analyze(r)) {
  const t = [];
  if (a.canCook) t.push(['sin-compras', 'Sin comprar nada']);
  else if (a.missing.length === 1) t.push(['falta-1', 'Falta 1 cosa']);
  if (a.usesSoon.length) t.push(['aprovecha', 'Aprovecha']);
  if (totalTime(r) <= 20) t.push(['rapida', 'Rápida']);
  if (a.perServing <= 1.1) t.push(['economica', 'Económica']);
  if (isSeasonal(r)) t.push(['temporada', 'De temporada']);
  if (recipeState(r.id).fav) t.push(['favorita', 'Favorita']);
  if (r.tags && r.tags.includes('tupper')) t.push(['tupper', 'Para tupper']);
  return t;
}

// ---------------------------------------------------------------- recommendations
function lastCookedDays(id) {
  const st = S.recipeState[id];
  return st && st.lastCooked ? daysBetween(st.lastCooked, today()) : 999;
}
export function score(r, ctx = {}) {
  const a = analyze(r);
  let s = a.ratio * 50 + (a.canCook ? 18 : 0) - a.missing.length * 6;
  s += a.usesSoon.length * 14;
  if (recipeState(r.id).fav) s += 8;
  s += personalScore(r, a, meta().profile);
  if (isSeasonal(r)) s += 4;
  if (a.perServing <= 1) s += 3;
  if (meta().profile.saveMode) { s += Math.max(-12, Math.min(12, (1.4 - a.perServing) * 14)); if (isSeasonal(r)) s += 4; }
  const lc = lastCookedDays(r.id);
  if (lc < 4) s -= 25; else if (lc < 10) s -= 8;
  if (ctx.meal && !r.meals.includes(ctx.meal)) s -= 40;
  if (ctx.jitter) s += ctx.jitter() * 6;
  return s;
}
export function recommended({ meal, limit = 10, onlyCookable = false, exclude = [] } = {}) {
  const ex = new Set(exclude);
  return allRecipes()
    .filter((r) => !ex.has(r.id) && fitsProfile(r) && (!meal || r.meals.includes(meal)) && (!onlyCookable || analyze(r).canCook))
    .map((r) => ({ r, s: score(r, { meal }) }))
    .sort(by((x) => x.s, -1)).slice(0, limit).map((x) => x.r);
}
export const cookableNow = (limit = 12) => cached('cookable' + limit, () => allRecipes().filter((r) => fitsProfile(r) && analyze(r).canCook && r.type !== 'postre').sort(by((r) => score(r), -1)).slice(0, limit));
/**
 * "Hoy puedes cocinar": what can be made today for the people at home. First the recipes that need nothing
 * else (by the pantry your purchases built and what you confirmed), then the ones missing only one or two
 * things, each named. Diets and foods you avoid are filtered out; cuisines, time and goals set the order.
 */
export function cookToday({ meal = '' } = {}) {
  return cached('today_' + meal, () => {
    const p = meta().profile;
    const people = Math.max(1, Math.min(12, Math.round(p.people || 2)));
    const rows = pantryRows();
    const low = new Set(rows.filter((x) => x.key && x.state === 'low').map((x) => x.key));
    const known = rows.some((x) => x.key && x.state !== 'out');
    const ready = [], near = [];
    for (const r of allRecipes()) {
      if (!fitsProfile(r) || (meal && !r.meals.includes(meal))) continue;
      const a = analyze(r, people);
      const item = () => ({ r, a, s: score(r), low: a.ings.filter((i) => (i.status === 'have' || i.status === 'alt') && low.has(i.via || i.key)).map((i) => (ING[i.via] || ING[i.key] || i).name) });
      if (a.canCook) ready.push(item());
      else if (a.missing.length <= 2 && a.have >= 1) near.push(item());
    }
    ready.sort(by((x) => x.s, -1));
    near.sort((x, y) => x.a.missing.length - y.a.missing.length || y.s - x.s);
    return { people, ready, near, known };
  });
}
export const useItUp = (limit = 10) => cached('useitup' + limit, () => allRecipes().filter((r) => fitsProfile(r) && analyze(r).usesSoon.length > 0).sort(by((r) => analyze(r).usesSoon.length * 20 + score(r), -1)).slice(0, limit));
/** Recipes using a given ingredient key (for "¿qué hago con…?") */
export function recipesWith(key, limit = 12) {
  return allRecipes().filter((r) => fitsProfile(r) && r.ings.some(([k, , , o = {}]) => k === key || (o.alt || []).includes(key))).sort(by((r) => score(r), -1)).slice(0, limit);
}

export function collections() {
  return cached('collections', () => {
    const fit = allRecipes().filter((r) => fitsProfile(r));
    const sortS = (list) => list.sort(by((r) => score(r), -1));
    const month = now().getMonth() + 1;
    const cols = [
      { id: 'sin-compras', title: 'Sin comprar nada', sub: 'Con lo que ya tienes en casa', list: sortS(fit.filter((r) => analyze(r).canCook)) },
      { id: 'aprovecha', title: 'Aprovecha lo que tienes', sub: 'Antes de que se pase', list: useItUp(20) },
      { id: 'rapidas', title: 'En 20 minutos', sub: 'Para los días con prisa', list: sortS(fit.filter((r) => totalTime(r) <= 20)) },
      { id: 'economicas', title: 'Para gastar poco', sub: 'Alrededor de 1 € por ración', list: fit.filter((r) => analyze(r).perServing <= 1.15).sort(by((r) => analyze(r).perServing)) },
      { id: 'temporada', title: 'De temporada', sub: 'Lo mejor de ' + new Date(2026, month - 1, 1).toLocaleDateString('es-ES', { month: 'long' }), list: sortS(fit.filter((r) => isSeasonal(r, month))) },
      { id: 'cuchara', title: 'Cuchara y guisos', sub: 'Legumbres, sopas y cremas', list: sortS(fit.filter((r) => (r.tags || []).includes('cuchara'))) },
      { id: 'pocos', title: 'Con 5 ingredientes o menos', sub: 'Sin complicaciones', list: sortS(fit.filter((r) => coreIngredients(r).length <= 5)) },
      { id: 'poco', title: 'Gastar poco', sub: 'Baratas y con 5 ingredientes o menos', list: fit.filter((r) => { if (r.type === 'postre') return false; const ps = analyze(r).perServing; return ps <= 0.6 || (ps <= 1 && coreIngredients(r).length <= 5); }).sort(by((r) => analyze(r).perServing)) },
      { id: 'mundo', title: 'Vuelta al mundo', sub: 'De Cuba a Japón, pasando por la India', list: sortS(fit.filter((r) => !['casera', 'española', 'gallega', 'asturiana'].includes(r.cuisine))) },
      { id: 'tupper', title: 'Para llevar en tupper', sub: 'Cocinas una vez, comes dos', list: sortS(fit.filter((r) => (r.tags || []).includes('tupper'))) },
      { id: 'desayunos', title: 'Desayuno y merienda', sub: 'Para empezar el día o para media tarde', list: sortS(fit.filter((r) => r.meals.includes('desayuno') || r.meals.includes('merienda'))) },
      { id: 'dulces', title: 'Dulces y postres', sub: 'Flan, natillas, crepes, bizcochos y más, hechos en casa', list: sortS(fit.filter((r) => r.type === 'postre')) },
    ];
    return cols.filter((c) => c.list.length > 0);
  });
}
/** The four ways into the recipe book («¿Qué te apetece?»), always shown (even when one is empty for now) */
export const MAIN_COLLECTIONS = ['rapidas', 'poco', 'desayunos', 'dulces'];
export function mainCollections() {
  return cached('mainCols', () => {
    const all = collections();
    const meta = { rapidas: ['cronometro', 'En 20 minutos', 'Para días con prisa'], poco: ['hucha', 'Gastar poco', 'Baratas y sencillas'], desayunos: ['cafe', 'Desayuno y merienda', 'Para empezar bien'], dulces: ['tarta', 'Dulces y postres', 'Hechos en casa'] };
    return MAIN_COLLECTIONS.map((id) => { const c = all.find((x) => x.id === id) || { id, list: [] }; const [em, title, sub] = meta[id]; return { ...c, id, em, title, short: sub, sub: c.sub || sub }; });
  });
}
/** Recipes of one country (code of cuisines.js) that suit this person, best first */
export const byCountry = (code) => cached('country_' + code, () => allRecipes().filter((r) => countryOf(r) === code && fitsProfile(r)).sort(by((r) => score(r), -1)));
/** Recipes from the cuisines chosen in the interview, best first */
export const fromMyKitchens = () => cached('mykitchens', () => allRecipes().filter((r) => fromMyCuisines(r) && fitsProfile(r)).sort(by((r) => score(r), -1)));
/** One short reason to cook it, for cards: "Tienes todo", "Aprovecha el plátano", "Solo 0,40 €/ración"… */
export function whyLine(r, a = analyze(r)) {
  if (a.canCook && a.usesSoon.length) return { kind: 'have', text: `Aprovecha ${a.usesSoon[0].toLowerCase()}` };
  if (a.canCook) return { kind: 'have', text: 'Tienes todo' };
  if (a.missing.length === 1) return { kind: 'some', text: `Solo te falta ${a.missing[0].name.toLowerCase()}` };
  if (a.perServing <= 0.6) return { kind: 'cheap', text: 'Muy barata' };
  if (coreIngredients(r).length <= 4) return { kind: 'few', text: `Solo ${coreIngredients(r).length} ingredientes` };
  if (isSeasonal(r)) return { kind: 'season', text: 'De temporada' };
  return { kind: 'some', text: `Tienes ${a.have} de ${a.needed}` };
}

export const FILTERS = {
  time: [[0, 'Cualquier tiempo'], [20, 'Hasta 20 min'], [30, 'Hasta 30 min'], [45, 'Hasta 45 min']],
  meal: [['', 'Todas'], ['desayuno', 'Desayuno'], ['comida', 'Comida'], ['cena', 'Cena'], ['merienda', 'Merienda']],
};
export function search(q, f = {}) {
  const nq = norm(q || '');
  const words = nq.split(' ').filter(Boolean);
  return allRecipes().filter((r) => {
    if (!fitsProfile(r)) return false;
    if (f.time && totalTime(r) > f.time) return false;
    if (f.meal && !r.meals.includes(f.meal)) return false;
    if (f.type && r.type !== f.type) return false;
    if (f.fav && !recipeState(r.id).fav) return false;
    if (f.cheap && analyze(r).perServing > 1.15) return false;
    if (f.have === 'all' && !analyze(r).canCook) return false;
    if (f.have === 'one' && analyze(r).missing.length > 1) return false;
    if (f.veggie && !isVeggie(r)) return false;
    if (f.few && coreIngredients(r).length > 5) return false;
    if (words.length) {
      const cu = CUISINE[countryOf(r)];
      const hay = norm(r.name + ' ' + (r.desc || '') + ' ' + r.ings.map(([k]) => (ING[k] ? ING[k].name : k)).join(' ') + ' ' + (r.type || '') + (cu ? ` ${cu.name} ${cu.adj} ${cu.also}` : ''));
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  }).sort(by((r) => score(r), -1));
}
export function similar(r, limit = 6) {
  const keys = new Set(coreIngredients(r).map(([k]) => k));
  return allRecipes().filter((x) => x.id !== r.id && fitsProfile(x)).map((x) => {
    const ks = coreIngredients(x).map(([k]) => k);
    const shared = ks.filter((k) => keys.has(k)).length;
    return { x, s: shared * 3 + (x.type === r.type ? 2 : 0) + score(x) / 40 };
  }).sort(by((o) => o.s, -1)).slice(0, limit).map((o) => o.x);
}
export const favorites = () => allRecipes().filter((r) => recipeState(r.id).fav);
export const cookedHistory = () => all('events').filter((e) => e.type === 'cook').sort(by((e) => e.at, -1));
export { rng };
