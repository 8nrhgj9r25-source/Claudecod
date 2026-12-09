// Rinde — optional, gentle gamification. Leaves (hojas) reward useful habits — cooking, using what's
// about to spoil, planning, organising — never spending more. Progress is never lost; no penalties.
import { S, all, put, del, meta, getVersion } from '../core/store.js';
import { uid, today, sum, by, daysBetween, toISO } from '../core/util.js';

const DAY = 86400000;
const POINTS = { cook: 10, 'cook-first': 5, 'use-soon': 5, plan: 2, 'meal-done': 3, purchase: 10, 'pantry-review': 5, 'save-recipe': 1, 'list-done': 5, saving: 5, discover: 1 };
// caps per period so nothing can be farmed
const CAPS = { plan: [14, 7], purchase: [2, 7], 'pantry-review': [1, 1], 'save-recipe': [5, 1], 'list-done': [1, 1], saving: [2, 1], discover: [5, 1], 'use-soon': [6, 1] };

const listeners = new Set();
export function onGame(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const emit = (e) => listeners.forEach((f) => { try { f(e); } catch (_) {} });

export const LEVELS = [0, 40, 110, 220, 380, 600, 900, 1300, 1800, 2400, 3100, 4000];
export function leaves() { return sum(all('events'), (e) => e.pts || 0); }
export function levelFor(pts) { let l = 1; for (let i = 0; i < LEVELS.length; i++) if (pts >= LEVELS[i]) l = i + 1; return l; }
export function levelInfo(pts = leaves()) {
  const level = levelFor(pts);
  const from = LEVELS[level - 1] ?? 0, to = LEVELS[level] ?? from + 1000;
  return { pts, level, from, to, progress: Math.min(1, (pts - from) / (to - from)), toNext: Math.max(0, to - pts) };
}
export const gameOn = () => meta().game.enabled !== false;

function countInWindow(type, days) {
  const since = Date.now() - days * DAY;
  return all('events').filter((e) => e.type === type && e.at >= since && e.pts > 0).length;
}

/** Record something the user did. Returns {pts, level, levelUp} */
export function logEvent(type, { ref = null, pts, info } = {}) {
  const before = leaves();
  let p = pts != null ? pts : POINTS[type] || 0;
  const cap = CAPS[type];
  if (cap && countInWindow(type, cap[1]) >= cap[0]) p = 0;
  const ev = { id: uid('ev'), type, at: Date.now(), date: today(), pts: p, ref, ...(info ? { info } : {}) };
  put('events', ev);
  pruneEvents();
  const after = before + p;
  const lvBefore = levelFor(before), lvAfter = levelFor(after);
  const res = { type, pts: p, level: lvAfter, levelUp: lvAfter > lvBefore ? lvAfter : null, info };
  if (type !== 'challenge') checkChallenges();
  emit(res);
  return res;
}
function pruneEvents() {
  const evs = all('events');
  if (evs.length < 2500) return;
  evs.sort(by((e) => e.at)).slice(0, evs.length - 2000).forEach((e) => del('events', e.id));
}

// ---------------------------------------------------------------- unlockables
export const WEARABLES = [
  { id: 'bufanda', name: 'Bufanda de punto', level: 2 },
  { id: 'delantal', name: 'Delantal', level: 3 },
  { id: 'gorro-chef', name: 'Gorro de cocina', level: 4 },
  { id: 'gafas', name: 'Gafas redondas', level: 5 },
  { id: 'gorro-lana', name: 'Gorro de lana', level: 6 },
  { id: 'pajarita', name: 'Pajarita', level: 7 },
  { id: 'corona', name: 'Corona de flores', level: 8 },
  { id: 'gorro-dormir', name: 'Gorro de dormir', challenge: 'no-improvises' },
];
export const DECOR = {
  copito: [
    { id: 'hueso', emoji: 'hueso', name: 'Hueso de juguete', level: 2, x: 12, y: 70, s: 12 },
    { id: 'globo', emoji: 'globo', name: 'Globo', level: 3, x: 78, y: 14, s: 12 },
    { id: 'girasol', emoji: 'girasol', name: 'Girasol', level: 4, x: 8, y: 48, s: 16 },
    { id: 'mariposa', emoji: 'mariposa', name: 'Mariposa', level: 5, x: 22, y: 18, s: 10 },
    { id: 'flor', emoji: 'flor', name: 'Flores', level: 6, x: 82, y: 70, s: 11 },
    { id: 'trofeo', emoji: 'trofeo', name: 'Trofeo', level: 7, x: 70, y: 50, s: 12 },
    { id: 'arcoiris', emoji: 'arcoiris', name: 'Arcoíris', level: 9, x: 40, y: 2, s: 26 },
    { id: 'medalla', emoji: 'medalla', name: 'Medalla', challenge: 'sin-desperdicio', x: 58, y: 82, s: 8 },
    { id: 'trebol', emoji: 'trebol', name: 'Trébol', challenge: 'verduras', x: 4, y: 84, s: 9 },
  ],
  pocholo: [
    { id: 'tetera', emoji: 'tetera', name: 'Tetera', level: 2, x: 10, y: 44, s: 14 },
    { id: 'croissant', emoji: 'croissant', name: 'Cruasanes', level: 3, x: 78, y: 46, s: 12 },
    { id: 'cupcake', emoji: 'cupcake', name: 'Magdalena', level: 4, x: 86, y: 70, s: 10 },
    { id: 'olla', emoji: 'olla', name: 'Olla de guiso', level: 5, x: 14, y: 72, s: 13 },
    { id: 'tulipan', emoji: 'tulipan', name: 'Tulipanes', level: 6, x: 66, y: 14, s: 11 },
    { id: 'tarta', emoji: 'tarta', name: 'Tarta', level: 7, x: 30, y: 16, s: 12 },
    { id: 'luna', emoji: 'luna', name: 'Luna', level: 9, x: 48, y: 2, s: 11 },
    { id: 'tomate', emoji: 'tomate', name: 'Tomates', challenge: 'cinco-nuevas', x: 58, y: 82, s: 9 },
    { id: 'cesta', emoji: 'cesta', name: 'Cesta', challenge: 'despensa', x: 4, y: 84, s: 11 },
  ],
  robin: [
    { id: 'mapa', emoji: 'mapa', name: 'Mapa', level: 2, x: 72, y: 16, s: 15 },
    { id: 'lupa', emoji: 'lupa', name: 'Lupa', level: 3, x: 12, y: 66, s: 11 },
    { id: 'farol', emoji: 'farol', name: 'Farol', level: 4, x: 14, y: 22, s: 12 },
    { id: 'mochila', emoji: 'mochila', name: 'Mochila', level: 5, x: 80, y: 62, s: 13 },
    { id: 'moneda', emoji: 'moneda', name: 'Monedas', level: 6, x: 34, y: 80, s: 9 },
    { id: 'hojas', emoji: 'hoja-otono', name: 'Hojas de otoño', level: 7, x: 62, y: 82, s: 9 },
    { id: 'luna', emoji: 'luna', name: 'Luna', level: 9, x: 44, y: 2, s: 12 },
    { id: 'hucha', emoji: 'cerdito', name: 'Hucha', challenge: 'semana-ahorro', x: 88, y: 84, s: 9 },
    { id: 'linterna', emoji: 'linterna', name: 'Linterna', challenge: 'mundo', x: 4, y: 84, s: 10 },
  ],
  chapi: [
    { id: 'naranja', emoji: 'naranja', name: 'Mandarinas', level: 2, x: 12, y: 70, s: 12 },
    { id: 'te', emoji: 'te', name: 'Té caliente', level: 3, x: 80, y: 62, s: 11 },
    { id: 'maceta', emoji: 'maceta', name: 'Maceta', level: 4, x: 8, y: 44, s: 14 },
    { id: 'flor', emoji: 'flor', name: 'Flor de loto', level: 5, x: 70, y: 82, s: 10 },
    { id: 'vela', emoji: 'vela', name: 'Vela', level: 6, x: 84, y: 40, s: 10 },
    { id: 'arce', emoji: 'arce', name: 'Hoja de arce', level: 7, x: 22, y: 16, s: 10 },
    { id: 'sol', emoji: 'sol', name: 'Sol de tarde', level: 9, x: 66, y: 4, s: 16 },
    { id: 'mariquita', emoji: 'mariquita', name: 'Mariquita', challenge: 'sin-desperdicio', x: 46, y: 84, s: 8 },
    { id: 'cesta', emoji: 'cesta', name: 'Cesta', challenge: 'despensa', x: 4, y: 84, s: 11 },
  ],
  chipas: [
    { id: 'globo', emoji: 'globo', name: 'Globo', level: 2, x: 80, y: 14, s: 12 },
    { id: 'mundo', emoji: 'mundo', name: 'Bola del mundo', level: 3, x: 10, y: 66, s: 12 },
    { id: 'pina', emoji: 'pina', name: 'Piña', level: 4, x: 84, y: 64, s: 11 },
    { id: 'cohete', emoji: 'cohete', name: 'Cohete', level: 5, x: 14, y: 20, s: 11 },
    { id: 'helado', emoji: 'helado', name: 'Helado', level: 6, x: 30, y: 80, s: 9 },
    { id: 'confeti', emoji: 'confeti', name: 'Confeti', level: 7, x: 62, y: 18, s: 11 },
    { id: 'arcoiris', emoji: 'arcoiris', name: 'Arcoíris', level: 9, x: 40, y: 2, s: 26 },
    { id: 'tomate', emoji: 'tomate', name: 'Tomates', challenge: 'cinco-nuevas', x: 58, y: 82, s: 9 },
    { id: 'linterna', emoji: 'linterna', name: 'Linterna', challenge: 'mundo', x: 4, y: 84, s: 10 },
  ],
  pingu: [
    { id: 'copo', emoji: 'copo', name: 'Copo de nieve', level: 2, x: 16, y: 18, s: 10 },
    { id: 'calendario', emoji: 'calendario', name: 'Calendario', level: 3, x: 80, y: 46, s: 12 },
    { id: 'portapapeles', emoji: 'portapapeles', name: 'Lista', level: 4, x: 10, y: 60, s: 12 },
    { id: 'hielo', emoji: 'hielo', name: 'Cubitos', level: 5, x: 84, y: 74, s: 10 },
    { id: 'pino', emoji: 'pino', name: 'Abeto', level: 6, x: 70, y: 12, s: 14 },
    { id: 'despertador', emoji: 'despertador', name: 'Despertador', level: 7, x: 28, y: 80, s: 9 },
    { id: 'luna', emoji: 'luna', name: 'Luna', level: 9, x: 46, y: 2, s: 12 },
    { id: 'medalla', emoji: 'medalla', name: 'Medalla', challenge: 'no-improvises', x: 58, y: 84, s: 8 },
    { id: 'cesta', emoji: 'cesta', name: 'Cesta', challenge: 'despensa', x: 4, y: 84, s: 11 },
  ],
};
export function completedChallengeIds() { return new Set(all('challenges').filter((c) => c.completions > 0 || c.status === 'completed').map((c) => c.id)); }
export function isUnlocked(item, level = levelInfo().level, done = completedChallengeIds()) {
  if (item.level) return level >= item.level;
  if (item.challenge) return done.has(item.challenge);
  return true;
}

// ---------------------------------------------------------------- challenges
// Exactly twelve, each with one clear goal. Simple to understand, no penalties, can be paused or left.
export const CHALLENGES = [
  { id: 'despensa', name: 'Despensa al rescate', desc: 'Cocina 3 recetas sin comprar nada: solo con lo que ya tienes.', goalText: '3 recetas sin comprar nada', goal: 3, unit: 'recetas', days: 7, pts: 50, emoji: ['tarro', 'lata', 'pasta'], tint: 'sand', count: (e) => e.type === 'cook' && e.info && e.info.canCook, tip: '«Hoy puedes cocinar», en Mi mes, te dice cuáles puedes hacer solo con lo que tienes.', related: 'sin-compras' },
  { id: 'sin-desperdicio', name: 'Cero desperdicio', desc: 'Usa 5 ingredientes que estaban a punto de pasarse.', goalText: '5 ingredientes salvados', goal: 5, unit: 'aprovechados', days: 7, pts: 60, emoji: ['reciclar', 'verdura', 'hoja'], tint: 'sage', count: (e) => e.type === 'use-soon', tip: 'En Compra → Despensa verás lo que conviene usar pronto, con recetas que lo aprovechan.', related: 'aprovecha' },
  { id: 'rapidas', name: 'Semana exprés', desc: 'Cocina 4 recetas de 20 minutos o menos.', goalText: '4 recetas rápidas', goal: 4, unit: 'recetas', days: 7, pts: 40, emoji: ['cronometro', 'sarten', 'fuego'], tint: 'sand', count: (e) => e.type === 'cook' && e.info && e.info.time <= 20, tip: 'Busca la categoría «En 20 minutos».', related: 'rapidas' },
  { id: 'cinco-nuevas', name: 'Recetas nuevas', desc: 'Prueba 5 recetas que no habías cocinado nunca.', goalText: '5 recetas por primera vez', goal: 5, unit: 'recetas', days: 30, pts: 80, emoji: ['libro', 'cocinero', 'chispas'], tint: 'terra', count: (e) => e.type === 'cook' && e.info && e.info.first, tip: 'Al terminar, toca «Hecha» en la receta para que cuente.' },
  { id: 'cinco-ingredientes', name: 'Con 5 ingredientes', desc: 'Cocina 3 recetas que lleven 5 ingredientes o menos.', goalText: '3 recetas sencillas', goal: 3, unit: 'recetas', days: 7, pts: 40, emoji: ['huevo', 'patata', 'aceite'], tint: 'sage', count: (e) => e.type === 'cook' && e.info && e.info.core <= 5, related: 'pocos' },
  { id: 'menu-economico', name: 'Menú económico', desc: 'Planifica 5 comidas que salgan a menos de 1,20 € por ración.', goalText: '5 comidas baratas en el menú', goal: 5, unit: 'comidas', days: 7, pts: 50, emoji: ['hucha', 'moneda', 'olla'], tint: 'sand', count: (e) => e.type === 'plan' && e.info && e.info.perServing != null && e.info.perServing <= 1.2, related: 'poco' },
  { id: 'no-improvises', name: 'Sin improvisar', desc: 'Cumple 6 comidas de tu menú planificado.', goalText: '6 comidas del menú cumplidas', goal: 6, unit: 'comidas', days: 7, pts: 50, emoji: ['calendario', 'check', 'portapapeles'], tint: 'water', count: (e) => e.type === 'meal-done', tip: 'Marca cada comida del menú como hecha con el círculo de la derecha.' },
  { id: 'verduras', name: 'Más verde', desc: 'Cocina 4 recetas con verdura fresca.', goalText: '4 recetas con verdura', goal: 4, unit: 'recetas', days: 7, pts: 45, emoji: ['brocoli', 'calabacin', 'tomate'], tint: 'sage', count: (e) => e.type === 'cook' && e.info && e.info.veg },
  { id: 'mundo', name: 'Vuelta al mundo', desc: 'Cocina 3 recetas de otros países.', goalText: '3 recetas internacionales', goal: 3, unit: 'recetas', days: 14, pts: 50, emoji: ['mundo', 'taco', 'curry'], tint: 'terra', count: (e) => e.type === 'cook' && e.info && e.info.intl, related: 'mundo' },
  { id: 'congelador', name: 'Operación congelador', desc: 'Cocina 3 recetas con algo que tengas congelado.', goalText: '3 recetas del congelador', goal: 3, unit: 'recetas', days: 14, pts: 40, emoji: ['copo', 'hielo', 'croqueta'], tint: 'water', count: (e) => e.type === 'cook' && e.info && e.info.frozen },
  { id: 'organiza-compra', name: 'Compra organizada', desc: 'Revisa la despensa, prepara la lista y registra la compra.', goalText: '3 pasos antes de comprar', goal: 3, unit: 'pasos', days: 14, pts: 60, emoji: ['cesta', 'ticket', 'lapiz'], tint: 'terra', steps: [['pantry-review', 'Revisa tu despensa'], ['list-ready', 'Prepara una lista de 8 o más cosas'], ['purchase', 'Registra la compra']] },
  { id: 'semana-ahorro', name: 'Semana de ahorro', desc: 'Pasa 7 días gastando menos de tu presupuesto semanal.', goalText: '7 días dentro del presupuesto', goal: 1, unit: 'semana', days: 7, pts: 70, emoji: ['cerdito', 'moneda', 'grafica-baja'], tint: 'sand', budget: true },
];
export const CH = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));

function activeMs(state, at) {
  // was the challenge running (not paused) at timestamp `at`?
  if (at < state.startedAt) return false;
  for (const [a, b] of state.pauses || []) if (at >= a && at < (b || Infinity)) return false;
  return at <= state.endsAt;
}
export function progressOf(def, state) {
  if (!state) return { value: 0, goal: def.goal, pct: 0 };
  const evs = all('events').filter((e) => activeMs(state, e.at));
  if (def.steps) {
    const done = def.steps.map(([t]) => evs.some((e) => e.type === t));
    const value = done.filter(Boolean).length;
    return { value, goal: def.steps.length, pct: value / def.steps.length, steps: done };
  }
  if (def.budget) {
    const budget = meta().profile.budget;
    const limit = budget ? Math.round((budget / 4.33) * 100) / 100 : null;
    const from = toISO(new Date(state.startedAt));
    const spent = sum(all('purchases').filter((p) => p.status !== 'draft' && p.date >= from), (p) => p.total);
    const elapsed = Math.min(def.days, Math.max(0, daysBetween(from, today())));
    return { value: elapsed >= def.days && limit != null && spent <= limit ? 1 : 0, goal: 1, pct: Math.min(1, elapsed / def.days), spent, limit };
  }
  const value = evs.filter(def.count).length;
  return { value: Math.min(value, def.goal), goal: def.goal, pct: Math.min(1, value / def.goal) };
}
export function challengeState(id) { return S.challenges[id] || null; }
export function startChallenge(id) {
  const def = CH[id];
  const prev = S.challenges[id];
  const now = Date.now();
  put('challenges', { id, status: 'active', startedAt: now, endsAt: now + def.days * DAY, pauses: [], completions: prev ? prev.completions || 0 : 0, lastResult: prev ? prev.lastResult : null });
}
export function pauseChallenge(id) { const s = S.challenges[id]; if (s && s.status === 'active') put('challenges', { ...s, status: 'paused', pauses: [...(s.pauses || []), [Date.now(), null]] }); }
export function resumeChallenge(id) {
  const s = S.challenges[id];
  if (!s || s.status !== 'paused') return;
  const pauses = [...(s.pauses || [])];
  const last = pauses[pauses.length - 1];
  const now = Date.now();
  if (last && !last[1]) last[1] = now;
  put('challenges', { ...s, status: 'active', pauses, endsAt: s.endsAt + (last ? now - last[0] : 0) });
}
export function abandonChallenge(id) {
  const s = S.challenges[id];
  if (!s) return;
  if (s.completions) put('challenges', { ...s, status: 'available' }); else del('challenges', id);
}
/** Called after events: completes reached challenges, ends expired ones (kindly, no penalty) */
export function checkChallenges() {
  const now = Date.now();
  for (const s of all('challenges')) {
    if (s.status !== 'active') continue;
    const def = CH[s.id];
    if (!def) continue;
    const pr = progressOf(def, s);
    if (pr.value >= pr.goal) {
      put('challenges', { ...s, status: 'completed', completedAt: now, completions: (s.completions || 0) + 1, lastResult: { value: pr.value, goal: pr.goal } });
      logEvent('challenge', { ref: s.id, pts: def.pts, info: { name: def.name } });
    } else if (now > s.endsAt) {
      put('challenges', { ...s, status: 'ended', endedAt: now, lastResult: { value: pr.value, goal: pr.goal } });
    }
  }
}
export const activeChallenges = () => all('challenges').filter((c) => c.status === 'active' || c.status === 'paused').map((s) => ({ s, def: CH[s.id], pr: progressOf(CH[s.id], s) })).filter((x) => x.def);
export const daysLeftOf = (s) => Math.max(0, Math.ceil((s.endsAt - Date.now()) / DAY));
export const recentEvents = (n = 30) => all('events').filter((e) => e.pts > 0).sort(by((e) => e.at, -1)).slice(0, n);
export const EVENT_LABEL = { cook: 'Cocinaste una receta', 'use-soon': 'Aprovechaste un ingrediente', plan: 'Planificaste una comida', 'meal-done': 'Cumpliste una comida del menú', purchase: 'Registraste una compra', 'pantry-review': 'Revisaste la despensa', 'save-recipe': 'Guardaste una receta', 'list-done': 'Terminaste la lista', saving: 'Encontraste un ahorro', discover: 'Descubriste una receta', challenge: 'Completaste un reto', 'list-ready': 'Preparaste tu lista' };
export { getVersion };
