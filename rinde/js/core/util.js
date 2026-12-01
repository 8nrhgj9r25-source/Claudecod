// Rinde — shared helpers: money, dates, text, ids.

const EUR = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const NUM = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const NUM1 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

export const money = (n) => (n == null || !isFinite(n) ? '—' : EUR.format(n));
/** Money with explicit sign: +0,10 € / −0,25 € */
export const moneySigned = (n) => {
  if (n == null || !isFinite(n)) return '—';
  if (Math.abs(n) < 0.005) return EUR.format(0);
  return (n > 0 ? '+' : '−') + EUR.format(Math.abs(n));
};
export const num = (n) => NUM.format(n);
export const num1 = (n) => NUM1.format(n);
export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const sum = (arr, f = (x) => x) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

/** Parse a user-typed amount: "1,25", "1.25 €", "  3 " → number | null (empty) | undefined (invalid) */
export function parseAmount(v) {
  const s = String(v ?? '').trim().replace(/\s|€/g, '').replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return isFinite(n) && n >= 0 ? round2(n) : undefined;
}
export const amountInput = (n) => (n == null || !isFinite(n) ? '' : Number(n).toFixed(2).replace('.', ','));

export function plural(n, one, many) { return `${num(n)} ${n === 1 ? one : many}`; }

// ---------- text ----------
export const stripAccents = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '');
export const norm = (s) => stripAccents(s).toLowerCase().replace(/[^a-z0-9ñ%.,+\-× ]+/g, ' ').replace(/\s+/g, ' ').trim();
export const slug = (s) => stripAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
export function similarity(a, b) {
  // token Dice coefficient on normalized words — cheap fuzzy match for product names
  const ta = new Set(norm(a).split(' ').filter((w) => w.length > 1));
  const tb = new Set(norm(b).split(' ').filter((w) => w.length > 1));
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  ta.forEach((w) => { if (tb.has(w)) inter++; });
  return (2 * inter) / (ta.size + tb.size);
}

// ---------- ids ----------
let seq = 0;
export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}${(seq++ % 1296).toString(36).padStart(2, '0')}${Math.random().toString(36).slice(2, 6)}`;

// ---------- dates (local, ISO yyyy-mm-dd) ----------
const pad = (n) => String(n).padStart(2, '0');
let TODAY_OVERRIDE = null;
try {
  const q = new URLSearchParams(location.search).get('hoy');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) TODAY_OVERRIDE = q;
} catch (_) { /* no location */ }
export const now = () => {
  if (!TODAY_OVERRIDE) return new Date();
  const d = new Date();
  const [y, m, dd] = TODAY_OVERRIDE.split('-').map(Number);
  d.setFullYear(y, m - 1, dd);
  return d;
};
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toISO(now());
export const fromISO = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const ym = (iso) => String(iso).slice(0, 7);
export const thisMonth = () => ym(today());
export const addDays = (iso, n) => { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
export const daysBetween = (a, b) => Math.round((fromISO(b) - fromISO(a)) / 86400000);
export const shiftMonth = (m, delta) => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + delta, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
export const daysInMonth = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate(); };
export const monthName = (m) => fromISO(m + '-01').toLocaleDateString('es-ES', { month: 'long' });
export const monthLabel = (m) => cap(fromISO(m + '-01').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }));
export const weekday = (iso, style = 'long') => fromISO(iso).toLocaleDateString('es-ES', { weekday: style });
export const dateLong = (iso) => fromISO(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
export const dateMed = (iso) => fromISO(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
export const dateShort = (iso) => fromISO(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
export const startOfWeek = (iso) => { const d = fromISO(iso); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return toISO(d); };
export const weekDays = (startIso) => Array.from({ length: 7 }, (_, i) => addDays(startIso, i));
export function relDays(iso) {
  const d = daysBetween(iso, today());
  if (d === 0) return 'hoy';
  if (d === 1) return 'ayer';
  if (d === -1) return 'mañana';
  if (d > 1 && d < 7) return `hace ${d} días`;
  if (d >= 7 && d < 14) return 'hace una semana';
  if (d >= 14 && d < 31) return `hace ${Math.round(d / 7)} semanas`;
  if (d >= 31 && d < 60) return 'hace un mes';
  if (d >= 60) return `hace ${Math.round(d / 30)} meses`;
  return `en ${-d} días`;
}
export const hour = () => now().getHours();
/** Spanish greeting by the device's local hour: días until lunch (14 h), tardes until 21 h, noches after. */
export function greeting(h = hour()) {
  if (h >= 6 && h < 14) return 'Buenos días';
  if (h >= 14 && h < 21) return 'Buenas tardes';
  return 'Buenas noches';
}
/** "¡Buenas noches, Alex!" — or without a name */
export const greetingFor = (name, h) => `¡${greeting(h)}${name ? ', ' + name : ''}!`;

// ---------- misc ----------
export function debounce(fn, ms = 250) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}
export function groupBy(arr, key) {
  const m = new Map();
  for (const x of arr) { const k = typeof key === 'function' ? key(x) : x[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
  return m;
}
export const uniq = (arr) => [...new Set(arr)];
export const by = (f, dir = 1) => (a, b) => { const x = f(a), y = f(b); return x < y ? -dir : x > y ? dir : 0; };
/** Deterministic PRNG for shuffles that should be stable within a session */
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
export function vibrate(ms = 8) { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} }
