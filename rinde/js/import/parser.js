// Rinde — turns the text of a Spanish supermarket receipt into a purchase draft.
// Works on text from OCR, from a PDF invoice or pasted by the user. Every value carries a
// confidence; anything doubtful is flagged for review and never saved silently.
import { round2, today, toISO, fromISO, daysBetween, cap, stripAccents } from '../core/util.js';
import { guessCategory } from '../data/catalog.js';

const CHAINS = [
  ['Mercadona', /mercadona/], ['Dia', /\bdia\b|distribuidora internacional de alimentacion|dia retail/], ['Carrefour', /carrefour/], ['Lidl', /\blidl\b/],
  ['Aldi', /\baldi\b/], ['Eroski', /eroski/], ['Alcampo', /alcampo|auchan/], ['Consum', /consum/], ['Ahorramás', /ahorramas/],
  ['El Corte Inglés', /hipercor|supercor|corte ingles/], ['BM', /\bbm\b|uvesco/], ['Gadis', /gadis/], ['Froiz', /froiz/], ['Covirán', /coviran/],
  ['Spar', /\bspar\b/], ['Caprabo', /caprabo/], ['Bonpreu', /bon ?preu/], ['Condis', /condis/], ['HiperDino', /hiperdino/], ['Lupa', /\blupa\b/],
  ['Alimerka', /alimerka/], ['E.Leclerc', /leclerc/], ['Simply', /simply/], ['Masymas', /masymas|mas y mas/], ['Family Cash', /family cash/],
];
const SKIP = /\b(cif|nif|n\.i\.f|c\.i\.f|tel[eé]fono|tlf|telf|www\.|https?:|factura|simplificada|ticket n|n[ºo°] ?(ticket|op|fact)|operaci[oó]n|terminal|comercio|aut\.?|autorizaci|tarjeta|visa|mastercard|contactless|entregado|entrega|cambio|efectivo|gracias|visita|horario|atendido|cajer|caja ?\d|base imponible|cuota|i\.?v\.?a\.?|subtotal|total|art[ií]culos|unidades|puntos|socio|club|saldo|devoluci|c\/|avda|avenida|calle|plaza|pol[ií]gono|s\.a\.|s\.l\.|sociedad|domicilio|cp ?\d{5}|\d{5} [a-z]+)\b/;
const MONEY = /(-?\d{1,4}(?:[.,]\d{3})*[.,]\d{2})(?!\d)/g;

function toNum(s) {
  let t = String(s).replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+,\d{2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else t = t.replace(',', '.');
  return Number(t);
}
/** Fix typical OCR confusions inside numbers: O→0, l/I→1, S→5, B→8 next to digits */
function fixDigits(line) {
  return line
    .replace(/(\d|[.,])[oO](?=\d|[.,]|\b)/g, (m, a) => a + '0')
    .replace(/\b[oO](?=[.,]\d)/g, '0')
    .replace(/(\d|[.,])[lI|](?=\d)/g, (m, a) => a + '1')
    .replace(/(\d[.,]\d)S\b/g, (m, a) => a + '5')
    .replace(/(\d)\s+([.,])\s*(\d{2})\b/g, '$1$2$3')
    .replace(/(\d)[.,]\s(\d{2})\b/g, '$1,$2');
}
/**
 * OCR often drops or mangles the decimal comma of the price column: "175" (1,75), "2785" (2,85).
 * When an item line ends with a bare 3–4 digit number after a column gap, rebuild the price
 * and report it as a guess so the line is flagged for review.
 */
function recoverPrice(line) {
  const m = /^(.*[a-záéíóúñ].*?)(\s{2,}|\s)(\d{3,4})\s*[A-E]?$/i.exec(line);
  if (!m || /[.,]\d{2}\s*[A-E]?$/.test(line)) return null;
  const d = m[3];
  let price;
  if (d.length === 3) price = d[0] + ',' + d.slice(1);
  else if ('71|4'.includes(d[1])) price = d[0] + ',' + d.slice(2);
  else price = d.slice(0, 2) + ',' + d.slice(2);
  return m[1] + m[2] + price;
}
function niceName(raw) {
  let s = raw.replace(/^\d{6,14}\s+/, '').replace(/\s+[A-E]$/, '').replace(/[*_|#~^`"]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  s = s.replace(/^[-.:,;]+|[-.:,;]+$/g, '').trim();
  if (s === s.toUpperCase()) s = cap(s.toLowerCase());
  return s;
}
function letterRatio(s) { const l = (s.match(/[a-záéíóúñü]/gi) || []).length; return s.length ? l / s.length : 0; }

export function detectStore(lines) {
  const head = stripAccents(lines.slice(0, 14).join(' ')).toLowerCase();
  for (const [name, re] of CHAINS) if (re.test(head)) return { value: name, confidence: 0.9 };
  const all = stripAccents(lines.join(' ')).toLowerCase();
  for (const [name, re] of CHAINS) if (re.test(all)) return { value: name, confidence: 0.7 };
  // not a known chain: the first readable line is usually the shop's name
  const HEAD = /ticket|factura|cif|nif|c\/|producto|descripci|cant\.?|precio|importe|fecha|total|art[ií]culo|unidades|^tel/i;
  for (const l of lines.slice(0, 5)) {
    const seg = l.split(/\s[·|\-–]\s|\s{2,}/)[0].trim();
    if (seg.length >= 3 && seg.length <= 32 && letterRatio(seg) > 0.6 && !HEAD.test(seg)) {
      const name = seg.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(De|Del|La|El|Los|Las|Y)\b/g, (m) => m.toLowerCase());
      return { value: name, confidence: 0.4 };
    }
  }
  return { value: '', confidence: 0 };
}
export function detectDate(text) {
  const t = today();
  const re = /(\d{1,2})\s*[/.\-]\s*(\d{1,2})\s*[/.\-]\s*(\d{2,4})/g;
  let m, best = null;
  while ((m = re.exec(text))) {
    let [, d, mo, y] = m.map(Number);
    if (y < 100) y += 2000;
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 2015) continue;
    const iso = toISO(new Date(y, mo - 1, d));
    const age = daysBetween(iso, t);
    if (age < -1 || age > 800) continue;
    if (!best || age < best.age) best = { iso, age };
  }
  const time = /\b([01]?\d|2[0-3])[:h]([0-5]\d)(?::[0-5]\d)?\b/.exec(text);
  return best ? { value: best.iso, confidence: best.age <= 120 ? 0.9 : 0.6, time: time ? `${time[1].padStart(2, '0')}:${time[2]}` : '' } : { value: t, confidence: 0, time: '' };
}
export function detectTotal(lines) {
  const cands = [];
  lines.forEach((ln, i) => {
    const n = stripAccents(ln).toLowerCase();
    if (!/total|a pagar|importe|tarjeta|efectivo/.test(n)) return;
    if (/iva|base|cuota|ahorro|descuento|articulos|unidades|puntos|imponible|sin promo/.test(n)) return;
    const am = [...fixDigits(ln).matchAll(MONEY)].map((x) => toNum(x[1])).filter((x) => x > 0);
    if (!am.length) return;
    const v = am[am.length - 1];
    const w = /total (a pagar|compra|ticket|factura)|importe total|total\b.*€|^total\b/.test(n) ? 3 : /a pagar|total/.test(n) ? 2 : 1;
    cands.push({ v, w, i });
  });
  if (!cands.length) return { value: null, confidence: 0 };
  cands.sort((a, b) => b.w - a.w || b.v - a.v);
  return { value: round2(cands[0].v), confidence: cands[0].w >= 2 ? 0.85 : 0.6, line: cands[0].i };
}

/** Main entry: text → { store, date, time, total, lines, linesTotal, warnings } */
export function parseReceipt(text, { source = 'text' } = {}) {
  const raw = String(text || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/\t/g, ' ').replace(/\s{2,}/g, '  ').trim()).filter(Boolean);
  const store = detectStore(raw);
  const date = detectDate(raw.join('\n'));
  const total = detectTotal(raw);
  const items = [];
  let pendingName = null;
  const endAt = total.line != null ? total.line : raw.length;
  for (let i = 0; i < endAt; i++) {
    const original = raw[i];
    let ln = fixDigits(original);
    let guessed = false;
    const rec = recoverPrice(ln);
    if (rec && !/total|iva|base|cuota|tarjeta|cambio|entregado/i.test(ln)) { ln = rec; guessed = true; }
    const n = stripAccents(ln).toLowerCase();
    const fixed = ln !== original;
    // weight line: "0,815 kg x 1,55 €/kg   1,26"
    const wt = /(\d+[.,]\d{2,3})\s*kg\s*(?:[x×*]\s*)?(\d+[.,]\d{2})\s*(?:€|eur)?\s*\/\s*kg/.exec(n);
    if (wt) {
      const kg = toNum(wt[1]), perKg = toNum(wt[2]);
      const after = [...ln.slice(wt.index + wt[0].length).matchAll(MONEY)].map((x) => toNum(x[1]));
      const pos = after.filter((x) => x >= 0), neg = after.filter((x) => x < 0);
      const tot = pos.length ? pos[0] : round2(kg * perKg);
      const disc = neg.length ? Math.abs(neg[0]) : 0;
      const before = ln.slice(0, wt.index).trim();
      const sameLine = letterRatio(before) >= 0.4 && before.replace(/[^a-záéíóúñ]/gi, '').length >= 3;
      const target = items[items.length - 1];
      const name = sameLine ? niceName(before) : pendingName || (target && target.weighed == null && !target.qtyFromLine ? target.name : null);
      if (name) {
        if (!sameLine && !pendingName && target) items.pop();
        items.push(mk(name, 1, tot, disc, `${String(kg).replace('.', ',')} kg × ${String(perKg).replace('.', ',')} €/kg`, fixed, { weighed: kg, perKg }));
        pendingName = null;
        continue;
      }
    }
    // quantity line under a name: "6 x 0,96   5,76"
    const qx = /^(\d{1,3})\s*[x×*]\s*(\d+[.,]\d{2})(?:\s+(\d+[.,]\d{2}))?/.exec(n);
    if (qx && (pendingName || items.length)) {
      const qty = Number(qx[1]), unit = toNum(qx[2]);
      const tot = qx[3] ? toNum(qx[3]) : round2(qty * unit);
      if (pendingName) { items.push(mk(pendingName, qty, tot, 0, '', fixed, { qtyFromLine: true, unit })); pendingName = null; continue; }
      const prev = items[items.length - 1];
      if (prev && Math.abs(prev.total - tot) < 0.02) { prev.qty = qty; prev.unitPrice = round2(tot / qty); prev.qtyFromLine = true; continue; }
    }
    // discount line
    if (/^(dto|descuento|desc\b|promo|oferta|ahorro|cupon|rebaja|2a ud|2ª|segunda unidad|3x2|2x1|bonif)/.test(n) || /^-\s?\d/.test(n)) {
      const am = [...ln.matchAll(MONEY)].map((x) => Math.abs(toNum(x[1])));
      const words = n.replace(/[^a-zñ ]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !/^(descuento|promo|oferta|ahorro|cupon|rebaja|unidad|segunda)$/.test(w));
      const target = [...items].reverse().find((it) => words.some((w) => stripAccents(it.name).toLowerCase().includes(w))) || items[items.length - 1];
      if (am.length && target) { target.discount = round2((target.discount || 0) + am[am.length - 1]); target.flags.push('descuento'); }
      continue;
    }
    if (SKIP.test(n) || /^[-=*_.\s]+$/.test(n) || letterRatio(n) < 0.25 && !/\d+[.,]\d{2}/.test(n)) { if (!/\d+[.,]\d{2}/.test(n) && letterRatio(n) >= 0.5 && n.length >= 3 && !SKIP.test(n)) pendingName = niceName(original); continue; }
    const amounts = [...ln.matchAll(MONEY)].map((x) => ({ v: toNum(x[1]), at: x.index }));
    if (!amounts.length) {
      if (letterRatio(n) >= 0.5 && n.length >= 3) pendingName = niceName(original);
      continue;
    }
    // line with name and amounts
    const first = amounts[0];
    let namePart = ln.slice(0, first.at).trim();
    let qty = 1;
    const lead = /^(\d{1,3})\s+(?=[a-záéíóúñ])/i.exec(namePart);
    if (lead) { qty = Number(lead[1]); namePart = namePart.slice(lead[0].length); }
    const qtyX = /(\d{1,3})\s*(?:ud|uds|u)?\s*[x×*]\s*$/i.exec(namePart);
    if (qtyX) { qty = Number(qtyX[1]); namePart = namePart.slice(0, qtyX.index); }
    const qtyCol = /\s{2,}(\d{1,3})\s*$/.exec(namePart);
    if (!qtyX && qtyCol) { qty = Number(qtyCol[1]) || 1; namePart = namePart.slice(0, qtyCol.index); }
    if (letterRatio(namePart) < 0.4 || namePart.replace(/[^a-záéíóúñ]/gi, '').length < 3) {
      if (pendingName) namePart = pendingName; else continue;
    }
    const neg = amounts.filter((a) => a.v < 0);
    const pos = amounts.filter((a) => a.v >= 0);
    if (!pos.length) continue;
    const tot = pos[pos.length - 1].v;
    let unit = pos.length >= 2 ? pos[pos.length - 2].v : null;
    if (unit != null && qty === 1 && unit > 0 && Math.abs(Math.round(tot / unit) * unit - tot) < 0.02 && Math.round(tot / unit) > 1) qty = Math.round(tot / unit);
    const disc = neg.length ? Math.abs(neg[neg.length - 1].v) : 0;
    const extra = /(\d+(?:[.,]\d+)?\s*(?:kg|g|ml|cl|l)\b)/i.exec(ln.slice(first.at - 12 < 0 ? 0 : first.at - 12));
    items.push(mk(niceName(namePart), qty, tot, disc, extra ? extra[1] : '', fixed, { unit, guessed }));
    pendingName = null;
  }
  const lines = items.map(finish);
  const linesTotal = round2(lines.reduce((s, l) => s + (l.unitPrice == null ? 0 : l.qty * l.unitPrice - (l.discount || 0)), 0));
  const warnings = [];
  if (!lines.length) warnings.push('No he encontrado productos en el texto. Puedes añadirlos a mano.');
  if (total.value != null && lines.length && Math.abs(total.value - linesTotal) > 0.05) warnings.push(`Los productos suman ${linesTotal.toFixed(2).replace('.', ',')} € y el total leído es ${total.value.toFixed(2).replace('.', ',')} €. Revisa las líneas marcadas o si falta alguna.`);
  if (!store.value) warnings.push('No he reconocido el supermercado.');
  if (!date.confidence) warnings.push('No he encontrado la fecha: he puesto la de hoy.');
  return { source, store, date: { value: date.value, confidence: date.confidence }, time: date.time, total, lines, linesTotal, warnings, rawText: raw.join('\n') };
}

function mk(name, qty, total, discount, note, fixed, extra = {}) {
  return { name, qty, total: round2(total), discount: round2(discount || 0), note, fixed, flags: [], ...extra };
}
function finish(it) {
  let conf = 0.92;
  const flags = [...it.flags];
  if (it.fixed) { conf -= 0.15; flags.push('ocr-corregido'); }
  if (it.guessed) { conf -= 0.4; flags.push('precio-reconstruido'); }
  if (letterRatio(it.name) < 0.6 || it.name.length < 4) { conf -= 0.3; flags.push('nombre-dudoso'); }
  if (/[^\wáéíóúñü%.,()/+\- ]/i.test(it.name)) { conf -= 0.15; flags.push('caracteres-raros'); }
  if (it.total > 60 || it.total < 0.05) { conf -= 0.3; flags.push('precio-raro'); }
  const gross = it.total; // receipts print the line amount before line discounts
  let unitPrice = it.qty ? round2(gross / it.qty) : gross;
  if (it.unit != null && it.qty > 1 && Math.abs(it.unit * it.qty - gross) > 0.03) { conf -= 0.25; flags.push('cantidad-dudosa'); }
  if (it.weighed) unitPrice = round2(gross);
  const note = it.weighed ? it.note : it.note;
  return {
    name: it.name, qty: it.weighed ? 1 : it.qty, unitPrice, discount: it.discount || 0, note,
    cat: guessCategory(it.name), confidence: Math.max(0.05, Math.min(1, conf)), flags, review: conf < 0.6,
  };
}

/** Map Claude's structured reading to the same shape */
export function fromStructured(j) {
  const lines = (Array.isArray(j.lines) ? j.lines : []).map((l) => {
    const qty = Number(l.qty) > 0 ? Number(l.qty) : 1;
    const weighed = Number(l.weightKg) > 0;
    const tot = Number(l.total);
    const unitPrice = weighed ? (isFinite(tot) ? round2(tot) : null) : Number(l.unitPrice) > 0 ? round2(Number(l.unitPrice)) : isFinite(tot) && tot > 0 ? round2(tot / qty) : null;
    const note = weighed ? `${String(l.weightKg).replace('.', ',')} kg × ${String(l.pricePerKg || '').replace('.', ',')} €/kg` : (l.size || '');
    const uncertain = !!l.uncertain || unitPrice == null;
    const name = niceName(String(l.name || '').trim() || 'Producto');
    return { name, qty: weighed ? 1 : qty, unitPrice, discount: Math.abs(Number(l.discount) || 0), note, cat: guessCategory(name), confidence: uncertain ? 0.45 : 0.9, flags: uncertain ? ['dudoso'] : [], review: uncertain };
  });
  const linesTotal = round2(lines.reduce((s, l) => s + (l.unitPrice == null ? 0 : l.qty * l.unitPrice - (l.discount || 0)), 0));
  const total = Number(j.total) > 0 ? round2(Number(j.total)) : null;
  const dateOk = typeof j.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(j.date) && daysBetween(j.date, today()) >= -1 && daysBetween(j.date, today()) < 800;
  const warnings = [];
  if (total != null && lines.length && Math.abs(total - linesTotal) > 0.05) warnings.push(`Los productos suman ${linesTotal.toFixed(2).replace('.', ',')} € y el total leído es ${total.toFixed(2).replace('.', ',')} €.`);
  if (!dateOk) warnings.push('No se ha podido leer la fecha: he puesto la de hoy.');
  return {
    source: 'claude', store: { value: String(j.store || '').trim(), confidence: j.store ? 0.85 : 0 }, date: { value: dateOk ? j.date : today(), confidence: dateOk ? 0.85 : 0 },
    time: typeof j.time === 'string' ? j.time.slice(0, 5) : '', total: { value: total, confidence: total != null ? 0.85 : 0 }, lines, linesTotal, warnings, rawText: '',
  };
}
export { fromISO };
