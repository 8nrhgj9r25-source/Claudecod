// Rinde — purchases (tickets), month budget and the import of the user's original data.
import { S, all, put, putMany, del, meta, setMeta, getVersion } from '../core/store.js';
import { LEGACY_CAT, guessCategory, recategorize, CAT } from '../data/catalog.js';
import { SEED_TICKETS, SEED_MENU, SEED_MENU_MONTH } from '../data/seed.js';
import { uid, round2, by, ym, shiftMonth, daysInMonth, today, thisMonth, sum, fromISO } from '../core/util.js';
import { lineFormat } from './units.js';
import { productIdFor, confirmedPurchases, knownCategory } from './products.js';
import { applyPurchaseToPantry } from './pantry.js';
import { logEvent } from './game.js';

export function normalizeLine(l) {
  const name = String(l.name || '').trim();
  const cat = l.cat || knownCategory(name, l.productId) || guessCategory(name);
  const qty = Number(l.qty) > 0 ? Number(l.qty) : 1;
  const unitPrice = l.unitPrice == null || l.unitPrice === '' || !isFinite(l.unitPrice) ? null : round2(l.unitPrice);
  const discount = round2(Number(l.discount) || 0);
  return {
    id: l.id || uid('ln'), name, productId: l.productId || productIdFor(name), cat, qty, unitPrice, discount,
    note: l.note || '', format: lineFormat(name, l.note), ...(l.ingredient !== undefined ? { ingredient: l.ingredient } : {}),
    ...(l.flag ? { flag: l.flag } : {}),
  };
}
export const lineTotal = (l) => (l.unitPrice == null ? null : round2(l.qty * l.unitPrice - (l.discount || 0)));
export const linesTotal = (lines) => round2(sum(lines.filter((l) => l.unitPrice != null), lineTotal));

/** Create or update a purchase. Recomputes totals; updates the pantry for confirmed purchases. */
export function savePurchase(p, { pantry = true, event = true } = {}) {
  const isNew = !p.id || !S.purchases[p.id];
  const wasDraft = !isNew && S.purchases[p.id].status === 'draft';
  const lines = (p.lines || []).filter((l) => String(l.name || '').trim()).map(normalizeLine);
  const computed = linesTotal(lines);
  const rec = {
    id: p.id || uid('pu'), store: p.store || 'Súper', channel: p.channel || 'tienda', date: p.date || today(), time: p.time || '',
    month: p.month || ym(p.date || today()), status: p.status || 'confirmed', source: p.source || 'manual',
    lines, linesTotal: computed, total: p.total != null && p.total !== '' ? round2(p.total) : computed,
    subtotal: p.subtotal ?? null, savings: p.savings ?? round2(sum(lines, (l) => l.discount || 0)), coupon: p.coupon || 0,
    payment: p.payment || '', shipping: p.shipping || '', vat: p.vat || [], notes: p.notes || '', ticket: p.ticket || null,
    createdAt: p.createdAt || Date.now(),
  };
  put('purchases', rec);
  // only new (or newly confirmed) purchases refresh the pantry: editing an old ticket must not undo what the user already marked
  if (rec.status === 'confirmed' && pantry && (isNew || wasDraft)) applyPurchaseToPantry(rec);
  if ((isNew || wasDraft) && rec.status === 'confirmed' && event) logEvent('purchase', { ref: rec.id });
  return rec;
}
export function deletePurchase(id) {
  const p = S.purchases[id];
  if (!p) return null;
  const pantryGone = all('pantry').filter((it) => it.purchaseId === id && !it.confirmedAt);
  for (const it of pantryGone) del('pantry', it.id);
  del('purchases', id);
  return { purchase: p, pantry: pantryGone };
}
export function restorePurchase(snapshot) {
  if (!snapshot) return;
  put('purchases', snapshot.purchase);
  if (snapshot.pantry.length) putMany('pantry', snapshot.pantry);
}
export function duplicateLine(purchaseId, lineId) {
  const p = S.purchases[purchaseId];
  if (!p) return;
  const i = p.lines.findIndex((l) => l.id === lineId);
  if (i < 0) return;
  const lines = [...p.lines];
  lines.splice(i + 1, 0, { ...p.lines[i], id: uid('ln') });
  savePurchase({ ...p, lines, total: p.total === p.linesTotal ? null : p.total }, { pantry: false });
}

// ------------------------------------------------------------------ months & budget
const memoBox = { v: -1 };
function cached(key, fn) { const v = getVersion(); if (memoBox.v !== v) { for (const k of Object.keys(memoBox)) delete memoBox[k]; memoBox.v = v; } if (!(key in memoBox)) memoBox[key] = fn(); return memoBox[key]; }

export const purchasesOf = (m) => confirmedPurchases().filter((p) => p.month === m).sort(by((p) => p.date + p.time, -1));
export function monthStats(m = thisMonth()) {
  return cached('ms_' + m, () => {
    const list = purchasesOf(m);
    const spent = round2(sum(list, (p) => p.total));
    const savings = round2(sum(list, (p) => p.savings || 0));
    const coupon = round2(sum(list, (p) => p.coupon || 0));
    const lines = list.flatMap((p) => p.lines.map((l) => ({ ...l, purchase: p })));
    const noPrice = lines.filter((l) => l.unitPrice == null).length;
    const byCat = new Map();
    for (const l of lines) { const t = l.unitPrice == null ? 0 : l.qty * l.unitPrice - (l.discount || 0); byCat.set(l.cat, round2((byCat.get(l.cat) || 0) + t)); }
    const prevM = shiftMonth(m, -1);
    const prevList = purchasesOf(prevM);
    const prevSpent = prevList.length ? round2(sum(prevList, (p) => p.total)) : null;
    const budget = meta().profile.budget || null;
    const isCurrent = m === thisMonth();
    const dim = daysInMonth(m);
    const dom = isCurrent ? fromISO(today()).getDate() : m < thisMonth() ? dim : 0;
    return {
      month: m, purchases: list, spent, savings, coupon, items: lines.length, units: sum(lines, (l) => l.qty), noPrice,
      byCat: [...byCat.entries()].map(([cat, total]) => ({ cat, total, name: (CAT[cat] || CAT.otros).name })).sort(by((x) => x.total, -1)),
      prevMonth: prevM, prevSpent, diff: prevSpent != null ? round2(spent - prevSpent) : null,
      budget, remaining: budget ? round2(budget - spent) : null, pct: budget ? spent / budget : null,
      daysInMonth: dim, dayOfMonth: dom, daysLeft: isCurrent ? dim - dom : 0, isCurrent,
      stockUps: lines.filter((l) => isStockUp(l)).map((l) => ({ name: l.name, total: l.unitPrice == null ? null : round2(l.qty * l.unitPrice - (l.discount || 0)) })),
    };
  });
}
/** Things bought in a size that lasts several months (big oil bottles, detergent, spices…) */
function isStockUp(l) {
  const f = l.format || {};
  if (/aceite/i.test(l.name) && (f.l || 0) >= 3) return true;
  if (/detergente|suavizante/i.test(l.name)) return true;
  if (l.cat === 'salsas' && /piment|comino|cilantro|or[eé]gano|colorante|especia/i.test(l.name)) return true;
  return false;
}
export function monthsWithData() {
  return cached('months', () => [...new Set(confirmedPurchases().map((p) => p.month))].sort());
}
export function spendSeries(n = 6) {
  const out = [];
  let m = thisMonth();
  for (let i = 0; i < n; i++) { const s = monthStats(m); out.unshift({ month: m, spent: s.spent, has: s.purchases.length > 0 }); m = shiftMonth(m, -1); }
  return out;
}
export const lastPurchase = () => { const l = confirmedPurchases(); return l[l.length - 1] || null; };
export const drafts = () => all('purchases').filter((p) => p.status === 'draft').sort(by((p) => p.updatedAt || 0, -1));
export function suggestedBudget() {
  const ms = monthsWithData().slice(-3).map((m) => monthStats(m).spent).filter((x) => x > 0);
  if (!ms.length) return Math.max(1, meta().profile.people || 2) * 120;
  const avg = ms.reduce((a, b) => a + b, 0) / ms.length;
  return Math.ceil((avg * 1.1) / 10) * 10;
}

// ------------------------------------------------------------------ the user's original data
export const seedSummary = () => ({
  tickets: SEED_TICKETS.length,
  lines: sum(SEED_TICKETS, (t) => t.lines.length + t.extras.length),
  total: round2(sum(SEED_TICKETS, (t) => t.total)),
  months: SEED_TICKETS.map((t) => t.month),
});
/** the personal history only ships in the owner's web build; the App Store build carries an empty seed */
export const hasSeed = () => SEED_TICKETS.length > 0;
export function importSeed() {
  if (meta().seedImported) return 0;
  let n = 0;
  for (const t of SEED_TICKETS) {
    const [date, time] = t.datetime.split('T');
    const lines = t.lines.map(([name, c, q, pu, d, note]) => ({ name, cat: recategorize(name, LEGACY_CAT[c]), qty: q, unitPrice: pu, discount: d, note }))
      .concat(t.extras.map(([name, c, q, note]) => ({ name, cat: recategorize(name, LEGACY_CAT[c]), qty: q, unitPrice: null, discount: 0, note, flag: 'no-price' })));
    savePurchase({
      id: 'pu_seed_' + t.key, store: 'Dia', channel: 'online', date, time, month: t.month, status: 'confirmed', source: 'seed',
      lines, total: t.total, subtotal: t.subtotal, savings: t.savings, coupon: t.coupon, payment: t.payment, shipping: t.shipping, vat: t.vat,
      notes: t.coupon ? `Incluye un cupón de primera compra de ${String(t.coupon).replace('.', ',')} €.` : '',
    }, { pantry: false, event: false });
    n++;
  }
  // pantry from oldest to newest so the latest purchase wins
  for (const p of confirmedPurchases().filter((x) => x.source === 'seed')) applyPurchaseToPantry(p);
  // October menu from the original app
  const people = Math.max(meta().profile.people || 2, 1);
  const plan = SEED_MENU.map(([lunch, dinner], i) => {
    const date = `${SEED_MENU_MONTH}-${String(i + 1).padStart(2, '0')}`;
    return { id: date, free: false, meals: { comida: [{ id: uid('me'), recipeId: lunch, servings: people, done: false, addedAt: Date.now() }], cena: [{ id: uid('me'), recipeId: dinner, servings: people, done: false, addedAt: Date.now() }] } };
  }).filter((d) => !S.plan[d.id]);
  if (plan.length) putMany('plan', plan);
  setMeta({ seedImported: true });
  return n;
}
export const sourceLabel = (p) => ({ seed: 'De tu app anterior', manual: 'Añadida a mano', 'ticket-ocr': 'Ticket escaneado', 'ticket-claude': 'Ticket leído con Claude', 'ticket-pdf': 'Factura PDF', 'ticket-text': 'Texto del ticket', list: 'Desde tu lista' }[p.source] || 'Compra');
export const storeLabel = (p) => (p.channel === 'online' ? `${p.store} · online` : p.store);
