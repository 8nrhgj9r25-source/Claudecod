// Rinde — the companion reacts to what happens in the app (a purchase saved, a ticket read, a recipe opened,
// a month closed under budget, a budget exceeded, a week planned, coming back after a few days).
// A reaction is a small pop-in above the tab bar: the companion, one line in its voice and its little sound.
// Rules so it never becomes noise: one reaction at a time, at least 15 s between two, some only once a day,
// and "viewing a recipe" only now and then.
import { nav, emit } from '../ui/nav.js';
import { meta, setMeta } from '../core/store.js';
import { today } from '../core/util.js';
import { play } from '../core/sound.js';
import { say, messagesOn } from './voice.js';

const RULES = {
  purchase: {}, saved: {}, scan: {}, plan: {}, cooked: {},
  recipe: { gap: 5 * 60e3, chance: 0.4 },
  goal: { daily: true }, over: { daily: true }, back: { daily: true }, open: { daily: true },
};
let lastAt = 0, seq = 0;
const lastOf = {};

/** Show a reaction. Returns true when it was shown. opts: { force, ms, expr } */
export function companionReacts(ctx, data = {}, opts = {}) {
  try {
    if (!messagesOn()) return false;
    const now = Date.now();
    const r = RULES[ctx] || {};
    if (!opts.force && now - lastAt < 15000) return false;
    if (r.gap && now - (lastOf[ctx] || 0) < r.gap) return false;
    if (r.chance && !opts.force && Math.random() > r.chance) return false;
    if (r.daily) {
      const seen = meta().reacted || {};
      if (seen[ctx] === today()) return false;
      setMeta({ reacted: { ...seen, [ctx]: today() } });
    }
    const s = say(ctx, data);
    const id = ++seq;
    nav.pop = { id, ctx, text: s.text, expr: opts.expr || s.expr, kind: s.kind };
    lastAt = now; lastOf[ctx] = now;
    emit();
    play('voice', { kind: s.kind, mood: nav.pop.expr, delay: 0.15 });
    setTimeout(() => dismissPop(id), opts.ms || 5600);
    return true;
  } catch (e) { return false; }
}
export function dismissPop(id) {
  if (!nav.pop || (id && nav.pop.id !== id)) return;
  nav.pop = { ...nav.pop, closing: true };
  emit();
  const cur = nav.pop.id;
  setTimeout(() => { if (nav.pop && nav.pop.id === cur) { nav.pop = null; emit(); } }, 260);
}

/** After a purchase is saved: did this month just go over the budget? (once a day at most) */
export function budgetCheck(before, after) {
  if (!after || !after.budget || !after.isCurrent) return false;
  if (before && before.remaining < 0) return false;
  if (after.remaining < 0) return companionReacts('over', { over: -after.remaining }, { force: true, ms: 7000 });
  return false;
}
/** On the first open of a month: the month before closed within the budget? Celebrate it once. */
export function monthClosedCheck(prev) {
  const m = meta();
  if (!prev || !prev.budget || !prev.purchases.length || m.goalMonth === prev.month) return false;
  setMeta({ goalMonth: prev.month });
  if (prev.spent > prev.budget) return false;
  // the budget has to have existed during that month (it may have been set later, e.g. in the welcome)
  const since = m.profile.budgetAt;
  if (since && since.slice(0, 7) > prev.month) return false;
  const name = new Date(prev.month + '-15').toLocaleDateString('es-ES', { month: 'long' });
  return companionReacts('goal', { month: name, left: prev.budget - prev.spent }, { force: true, ms: 7000 });
}
