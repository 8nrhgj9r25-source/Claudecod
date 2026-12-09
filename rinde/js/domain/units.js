// Rinde — formats, units and comparable unit prices (€/kg, €/l, €/ud).
import { round2, num } from '../core/util.js';

const n = (s) => Number(String(s).replace(',', '.'));
const TO_KG = { g: 0.001, kg: 1 };
const TO_L = { ml: 0.001, cl: 0.01, l: 1 };

/**
 * Parse a ticket note or product name into a format.
 * "0,495 kg × 5,99 €/kg · IVA 10 %" → { weighedKg: .495, perKg: 5.99, vat: 10 }
 * "6 × 125 g" → { packUnits: 6, kg: .75 }   "2 × 2 L" → { packUnits: 2, l: 4 }   "malla 250 g" → { kg: .25 }
 * "8 unidades" → { packUnits: 8 }
 */
export function parseFormat(text) {
  const t = String(text || '').toLowerCase().replace(/€\s*\/\s*(kg|l)/g, ' per$1');
  const f = {};
  const vat = /iva\s*(\d+(?:[.,]\d+)?)\s*%/.exec(t);
  if (vat) f.vat = n(vat[1]);
  const weighed = /(\d+[.,]\d+)\s*kg\s*[x×]\s*(\d+[.,]\d+)\s*perkg/.exec(t);
  if (weighed) { f.weighedKg = n(weighed[1]); f.perKg = n(weighed[2]); return f; }
  const pack = /(\d+)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/.exec(t);
  if (pack) {
    const u = pack[3], c = Number(pack[1]), each = n(pack[2]);
    f.packUnits = c;
    if (TO_KG[u]) f.kg = round3(c * each * TO_KG[u]); else f.l = round3(c * each * TO_L[u]);
    return f;
  }
  const plus = /(\d+(?:[.,]\d+)?)\s*\+\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/.exec(t);
  if (plus) { // "25 + 5 L" style offers are ambiguous (often washes, not litres): keep as note only
    return f;
  }
  const one = /(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/.exec(t);
  if (one) {
    const u = one[2], v = n(one[1]);
    if (TO_KG[u]) f.kg = round3(v * TO_KG[u]); else f.l = round3(v * TO_L[u]);
  }
  const units = /(\d+)\s*(unidades|uds?\.?|piezas|latas|huevos)\b/.exec(t);
  if (units) f.packUnits = Number(units[1]);
  return f;
}
const round3 = (x) => Math.round(x * 1000) / 1000;

/** Merge the format read from the note with the one in the product name (name wins only if note says nothing) */
export function lineFormat(name, note) {
  const a = parseFormat(note);
  if (a.weighedKg || a.kg || a.l) return a;
  const b = parseFormat(name);
  return { ...b, ...a, kg: a.kg ?? b.kg, l: a.l ?? b.l, packUnits: a.packUnits ?? b.packUnits };
}

/**
 * Comparable unit price for a purchase line.
 * Returns { value, unit: 'kg'|'l'|'ud', paid } where paid = after discounts.
 */
export function unitPrice(line) {
  const qty = Number(line.qty) || 0;
  if (line.unitPrice == null || !qty) return null;
  const gross = qty * line.unitPrice;
  const net = gross - (Number(line.discount) || 0);
  const f = line.format || {};
  if (f.weighedKg) {
    const kg = f.weighedKg * qty;
    return { unit: 'kg', shelf: f.perKg || round2(gross / kg), paid: round2(net / kg) };
  }
  if (f.kg) { const kg = f.kg * qty; return { unit: 'kg', shelf: round2(gross / kg), paid: round2(net / kg) }; }
  if (f.l) { const l = f.l * qty; return { unit: 'l', shelf: round2(gross / l), paid: round2(net / l) }; }
  if (f.packUnits && f.packUnits > 1) { const u = f.packUnits * qty; return { unit: 'ud', shelf: round2(gross / u), paid: round2(net / u) }; }
  return { unit: 'ud', shelf: round2(line.unitPrice), paid: round2(net / qty) };
}
/** Pack sizes that are standard enough to assume when the ticket does not say it (flagged as assumed) */
const DEFAULT_PACK = { leche: { l: 1 } };
export function assumeFormat(f, ingredient) {
  if (f && (f.weighedKg || f.kg || f.l)) return f;
  const d = DEFAULT_PACK[ingredient];
  return d ? { ...(f || {}), ...d, assumed: true } : f;
}
export const unitLabel = (u) => (u === 'kg' ? '€/kg' : u === 'l' ? '€/l' : '€/ud');

/** Human format of a pack: "500 g", "1,5 l", "6 × 125 g", "0,495 kg" */
export function formatLabel(f) {
  if (!f) return '';
  if (f.weighedKg) return `${num(f.weighedKg)} kg`;
  if (f.packUnits && f.kg) return `${f.packUnits} × ${grams(f.kg / f.packUnits)}`;
  if (f.packUnits && f.l) return `${f.packUnits} × ${litres(f.l / f.packUnits)}`;
  if (f.kg) return grams(f.kg);
  if (f.l) return litres(f.l);
  if (f.packUnits) return `${f.packUnits} ud`;
  return '';
}
const grams = (kg) => (kg >= 1 ? `${num(kg)} kg` : `${Math.round(kg * 1000)} g`);
const litres = (l) => (l >= 1 ? `${num(l)} l` : `${Math.round(l * 1000)} ml`);

// ---------------------------------------------------------------- recipe quantities
export const UNIT_LABEL = { g: 'g', ml: 'ml', ud: '', diente: 'diente', cda: 'cda', cdta: 'cdta', pizca: 'pizca', rebanada: 'rebanada', loncha: 'loncha', lata: 'lata', pastilla: 'pastilla', sobre: 'sobre', hoja: 'hoja', rama: 'rama' };
const PLURAL = { diente: 'dientes', rebanada: 'rebanadas', loncha: 'lonchas', lata: 'latas', pastilla: 'pastillas', sobre: 'sobres', pizca: 'pizcas', hoja: 'hojas', rama: 'ramas' };
const FRACTIONS = [[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [0.33, '⅓'], [0.66, '⅔']];

/** Nice quantity for display: 0.5 ud → "½", 270 g → "270 g", 1 diente → "1 diente" */
export function qtyLabel(qty, unit) {
  if (qty == null) return unit === 'pizca' ? 'una pizca' : 'al gusto';
  let q = qty;
  if (unit === 'g' || unit === 'ml') {
    if (q >= 1000) return `${num(round2(q / 1000))} ${unit === 'g' ? 'kg' : 'l'}`;
    q = q >= 100 ? Math.round(q / 5) * 5 : Math.round(q);
    return `${q} ${unit}`;
  }
  let s;
  const whole = Math.floor(q + 1e-9), frac = q - whole;
  const fr = FRACTIONS.find(([v]) => Math.abs(frac - v) < 0.04);
  if (frac < 0.04) s = String(whole);
  else if (fr) s = (whole ? whole + ' ' : '') + fr[1];
  else s = num(Math.round(q * 10) / 10);
  if (!unit || unit === 'ud') return s;
  const lbl = q > 1 && PLURAL[unit] ? PLURAL[unit] : UNIT_LABEL[unit] || unit;
  return `${s} ${lbl}`;
}

/** Scale a recipe quantity; keeps count-like units sensible (rounds up halves of eggs etc.) */
export function scaleQty(qty, unit, factor) {
  if (qty == null) return null;
  const v = qty * factor;
  if (unit === 'g' || unit === 'ml') return v;
  if (unit === 'ud' || unit === 'diente' || unit === 'rebanada' || unit === 'loncha' || unit === 'lata' || unit === 'hoja') {
    if (qty < 1) return Math.max(0.25, Math.round(v * 4) / 4);
    return Math.max(1, Math.round(v * 2) / 2);
  }
  return Math.round(v * 4) / 4;
}

/** Convert a recipe amount to kg / l / ud for cost estimates (uses ingredient grams-per-unit) */
export function toBase(qty, unit, ing) {
  if (qty == null) return null;
  switch (unit) {
    case 'g': return { kg: qty / 1000 };
    case 'ml': return { l: qty / 1000 };
    case 'cda': return { kg: (qty * 12) / 1000, l: (qty * 15) / 1000 };
    case 'cdta': return { kg: (qty * 4) / 1000, l: (qty * 5) / 1000 };
    case 'pizca': return { kg: 0.0005 };
    default: {
      const g = ing && ing.g;
      return { ud: qty, kg: g ? (qty * g) / 1000 : undefined };
    }
  }
}

/** List quantities: only purchasable units are summed (g, ml, ud). */
export function listUnit(unit) { return unit === 'g' || unit === 'ml' || unit === 'ud' || unit === 'lata' ? unit : null; }
export function addQty(a, b) {
  if (!a || a.qty == null) return b && b.qty != null ? { ...b } : a;
  if (!b || b.qty == null) return a;
  if (a.unit === b.unit) return { qty: a.qty + b.qty, unit: a.unit };
  if (a.unit === 'kg' && b.unit === 'g') return { qty: a.qty * 1000 + b.qty, unit: 'g' };
  if (a.unit === 'g' && b.unit === 'kg') return { qty: a.qty + b.qty * 1000, unit: 'g' };
  if (a.unit === 'l' && b.unit === 'ml') return { qty: a.qty * 1000 + b.qty, unit: 'ml' };
  if (a.unit === 'ml' && b.unit === 'l') return { qty: a.qty + b.qty * 1000, unit: 'ml' };
  return a; // incompatible: keep the first, the note keeps track of the rest
}
