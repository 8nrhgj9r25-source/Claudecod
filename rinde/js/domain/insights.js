// Rinde — decides what deserves attention today (Mi Mes) and the gentle in-app notices.
import { S, all, meta, put, getVersion } from '../core/store.js';
import { today, daysBetween, hour, thisMonth, uid, by, monthName, shiftMonth, round2 } from '../core/util.js';
import { monthStats, lastPurchase, purchasesOf } from './purchases.js';
import { useSoonRows, maybeOutRows, pantryRows } from './pantry.js';
import { cookableNow, useItUp, recommended, analyze, getRecipe } from './kitchen.js';
import { todayEntries, plannedBetween } from './planner.js';
import { priceMovements, cheaperAlternatives, habituals } from './products.js';
import { listRows } from './list.js';
import { activeChallenges } from './game.js';
import { weekDays, startOfWeek, addDays, fromISO } from '../core/util.js';

let memo = { v: -1 };
function cached(key, fn) { const v = getVersion(); if (memo.v !== v) memo = { v }; if (!(key in memo)) memo[key] = fn(); return memo[key]; }

export const mealNow = () => { const h = hour(); return h < 5 ? 'manana' : h < 11 ? 'desayuno' : h < 16 ? 'comida' : h < 18 ? 'merienda' : h < 23 ? 'cena' : 'manana'; };
export const mealSlot = (m = mealNow()) => (m === 'manana' ? 'comida' : m);

/** Products bought before that probably ran out and are not on the list yet */
export function likelyOut() {
  return cached('likelyOut', () => {
    const inList = new Set(listRows().map((r) => r.productId).filter(Boolean));
    const rows = new Map(pantryRows().map((r) => [r.productId, r]));
    return habituals().filter((p) => !inList.has(p.id) && (() => { const r = rows.get(p.id); return !r || r.state === 'out' || r.state === 'maybe-out' || r.state === 'low'; })());
  });
}

export function homeCards() {
  return cached('home', () => {
    const t = today();
    const cards = [];
    const ms = monthStats();
    const last = lastPurchase();
    const sinceLast = last ? daysBetween(last.date, t) : null;
    const soon = useSoonRows();
    const maybeOut = maybeOutRows();
    const todays = todayEntries();
    const hasData = all('purchases').length > 0;

    if (!hasData) cards.push({ id: 'start', score: 100 });
    if (last && sinceLast <= 3) {
      const fresh = new Set(last.lines.map((l) => l.productId));
      const ideas = cookableNow(30).filter((r) => r.ings.some(([k]) => pantryRows().some((p) => p.key === k && fresh.has(p.productId)))).slice(0, 8);
      cards.push({ id: 'purchase-ideas', score: 96, purchase: last, ideas: ideas.length ? ideas : cookableNow(8) });
    }
    if (todays.length) cards.push({ id: 'today', score: hour() < 22 ? 92 : 40, entries: todays });
    else {
      const slot = mealSlot();
      const ideas = cookableNow(10).filter((r) => r.meals.includes(slot) || slot === 'merienda');
      cards.push({ id: 'cook-now', score: 84, meal: mealNow(), ideas: (ideas.length ? ideas : recommended({ meal: slot, limit: 8 })).slice(0, 8), cookable: ideas.length });
    }
    if (soon.length) cards.push({ id: 'use-soon', score: 88 + Math.min(6, soon.length), rows: soon.slice(0, 6), ideas: useItUp(6) });
    // next purchase: last one is old, or a new month started without purchases
    const out = likelyOut();
    if (hasData && ((sinceLast != null && sinceLast >= 21) || (ms.purchases.length === 0 && ms.dayOfMonth >= 1)) && out.length) {
      // from the 25th on, the purchase being prepared is next month's
      cards.push({ id: 'next-purchase', score: 90, sinceLast, products: out, month: Number(t.slice(8, 10)) >= 25 ? shiftMonth(thisMonth(), 1) : thisMonth() });
    }
    if (ms.budget && ms.pct >= 0.85) cards.push({ id: 'budget-tight', score: 86, stats: ms });
    const mv = priceMovements();
    if (mv.ups.length + mv.downs.length + mv.formatOnly.length > 0) cards.push({ id: 'prices', score: 62, mv });
    const alts = cheaperAlternatives();
    if (alts.length) cards.push({ id: 'alternative', score: 58, alt: alts[0] });
    if (maybeOut.length >= 4) cards.push({ id: 'pantry-review', score: 66, count: maybeOut.length });
    const ws = startOfWeek(t);
    const plannedDays = new Set(plannedBetween(t, addDays(ws, 6)).map((e) => e.date)).size;
    const left = daysBetween(t, addDays(ws, 6)) + 1;
    if (hasData && plannedDays < Math.min(3, left)) cards.push({ id: 'plan-week', score: [0, 6].includes(fromISO(t).getDay()) ? 80 : 64, plannedDays });
    const prof = meta().profile;
    if (hasData && (prof.saveMode || (prof.goals || []).includes('ahorrar') || (ms.budget && ms.pct >= 0.7))) cards.push({ id: 'ahorro', score: prof.saveMode ? 70 : 57 });
    for (const ch of activeChallenges()) cards.push({ id: 'challenge-' + ch.s.id, kind: 'challenge', score: 55, ch });
    const dismissed = (meta().dismissed || {})[t] || [];
    return cards.filter((c) => !dismissed.includes(c.id)).sort(by((c) => c.score, -1));
  });
}
export function dismissCard(id) {
  const t = today();
  const d = { ...(meta().dismissed || {}) };
  d[t] = [...(d[t] || []), id];
  for (const k of Object.keys(d)) if (k < addDays(t, -7)) delete d[k];
  put('meta', { ...meta(), dismissed: d });
}

// ---------------------------------------------------------------- notices (bell)
const TYPE_OF = { 'purchase-ideas': 'recetas', 'cook-now': 'recetas', 'use-soon': 'aprovechar', prices: 'ahorro', alternative: 'ahorro', 'budget-tight': 'ahorro', 'plan-week': 'menu', 'next-purchase': 'menu' };
/** Turns today's top cards into at most 3 quiet notices (2 with "pocas"). Never repeats a kind on the same day. */
export function refreshNotices() {
  const st = meta().settings.notifications;
  if (!st.enabled) return [];
  const h = hour();
  if (st.quiet && (h >= (st.quietFrom ?? 22) || h < (st.quietTo ?? 8))) return [];
  const t = today();
  const existing = all('notices').filter((n) => n.date === t);
  const max = st.frequency === 'pocas' ? 2 : 3;
  if (existing.length >= max) return [];
  const made = [];
  for (const c of homeCards()) {
    if (existing.length + made.length >= max) break;
    const type = TYPE_OF[c.id];
    if (!type || !st.types[type] || existing.some((n) => n.kind === c.id)) continue;
    const n = noticeFor(c);
    if (!n) continue;
    const rec = { id: uid('no'), date: t, at: Date.now(), kind: c.id, type, read: false, ...n };
    put('notices', rec);
    made.push(rec);
  }
  return made;
}
function noticeFor(c) {
  switch (c.id) {
    case 'use-soon': return { title: `¿Aprovechamos ${c.rows[0].name.toLowerCase()}?`, body: c.ideas.length ? `Hay ${c.ideas.length} recetas que lo usan con lo que tienes.` : 'Mejor usarlo en los próximos días.', action: { to: 'pantry' } };
    case 'cook-now': return c.cookable ? { title: 'Hoy puedes cocinar sin comprar nada', body: `${c.cookable} recetas encajan con tu despensa, como ${(c.ideas[0].short || c.ideas[0].name).toLowerCase()}.`, action: { to: 'recipe', id: c.ideas[0].id } } : null;
    case 'purchase-ideas': return { title: 'Ideas para tu última compra', body: `Recetas que aprovechan lo que compraste en ${c.purchase.store}.`, action: { to: 'recipes' } };
    case 'prices': { const p = c.mv.ups[0]; return p ? { title: `${p.name} ha subido`, body: `Pagaste ${fmtDiff(p)} más que la vez anterior.`, action: { to: 'product', id: p.id } } : null; }
    case 'alternative': return { title: 'Una opción más barata en tu historial', body: `${c.alt.cheap.name} sale ${String(c.alt.diff.toFixed(2)).replace('.', ',')} €/${c.alt.unit} más barato que ${c.alt.expensive.name}.`, action: { to: 'prices' } };
    case 'budget-tight': return { title: 'Te queda poco presupuesto este mes', body: `Llevas ${Math.round(c.stats.pct * 100)} %. Las recetas "sin comprar nada" te ayudan a llegar.`, action: { to: 'recipes' } };
    case 'plan-week': return { title: '¿Organizamos la semana?', body: 'En un minuto te propongo un menú con lo que tienes.', action: { to: 'menu' } };
    case 'next-purchase': return { title: `Prepara la compra de ${monthName(c.month)}`, body: `${c.products.length} productos habituales que probablemente se han acabado.`, action: { to: 'list' } };
    default: return null;
  }
}
const fmtDiff = (p) => { const c = p.change; const v = c.kind === 'unit' ? c.diffUnit : c.diffPack; return `${Math.abs(v).toFixed(2).replace('.', ',')} €${c.kind === 'unit' ? '/' + c.unit : ''}`; };
export const unreadNotices = () => all('notices').filter((n) => !n.read).length;
export const noticesList = () => all('notices').sort(by((n) => n.at, -1)).slice(0, 30);
export { shiftMonth, round2, getRecipe, analyze };
