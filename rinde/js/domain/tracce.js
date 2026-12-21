// Rinde — reading Tracce answers (catalogue, prices, status) into what the basket engine and the screens use.
// Pure functions: no network, no store. The network client lives in js/core/tracce.js.
//
// What a Tracce price is (and is not):
//  • the online price of the chain's warehouse that delivers to the postal code, not the shelf price of a
//    physical shop; it can differ
//  • on the Sandbox plan it arrives 7 days late (delayDays)
//  • updatedAt is when that price last changed, not when the data was checked: an old date only means the
//    price has not moved. Whether a chain's data is current comes from /v1/status (upToDate, delayed, stale)
import { parseFormat } from './basket.js';

export const SOURCE = 'tracce';
const CHAIN = { mercadona: 'Mercadona', dia: 'Dia', alcampo: 'Alcampo', carrefour: 'Carrefour', eroski: 'Eroski', lidl: 'Lidl', elcorteingles: 'El Corte Inglés', 'el-corte-ingles': 'El Corte Inglés', hipercor: 'Hipercor', hiperdino: 'HiperDino', consum: 'Consum', ahorramas: 'Ahorramás', bonpreu: 'Bonpreu', condis: 'Condis', gadis: 'Gadis' };
export const chainName = (id, names = {}) => names[id] || CHAIN[id] || String(id || '').replace(/(^|-)(\w)/g, (_, s, c) => (s ? ' ' : '') + c.toUpperCase());

// ------------------------------------------------------------------ status
/**
 * /v1/status → { service, checkedAt, chains: [{ id, name, status, lastUpdatedAt }], exclude: { id: 'stale' } }
 * Only chains marked stale are left out of rankings; "delayed" is shown but still compared.
 */
export function readStatus(st) {
  const chains = ((st && st.supermarkets) || []).map((s) => ({ id: s.id, name: s.name || chainName(s.id), status: s.status || 'unknown', lastUpdatedAt: s.lastUpdatedAt || null }));
  const exclude = {};
  for (const c of chains) if (c.status === 'stale') exclude[c.id] = 'stale';
  return { service: (st && st.status) || 'unknown', checkedAt: (st && st.checkedAt) || null, dataCheckedAt: (st && st.dataCheckedAt) || null, chains, exclude };
}
export const STATUS_LABEL = { upToDate: 'al día', delayed: 'con retraso', stale: 'desactualizado', unknown: 'sin estado' };

// ------------------------------------------------------------------ catalogue
const TAGS = [
  [/sin gluten/i, 'sin-gluten'], [/integral/i, 'integral'], [/sin lactosa/i, 'sin-lactosa'], [/\b(ecol[oó]gic[oa]s?|bio)\b/i, 'ecologico'],
  [/\b(light|0 ?%)\b/i, 'light'], [/sin az[uú]car/i, 'sin-azucar'], [/prote[ií]na|protein/i, 'proteina'], [/\bvegan[oa]s?\b/i, 'vegano'],
];
export const tagsOf = (name) => TAGS.filter(([re]) => re.test(name || '')).map(([, t]) => t);

// ------------------------------------------------------------------ suggested links
// For «Buscar coincidencias»: from one catalogue search, the closest product of each chain for a list line.
// Only a suggestion: the person reviews it before it is saved. A product must contain every word of the
// line's name (plural or singular) and no word that makes it another product (frito, zumo, congelado…);
// fewer extra words wins (brand and pack words aside), then the search's own order. Special versions
// (sin lactosa, ecológico…) are only suggested when the line asks for them, and unavailable products never.
const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'con', 'en', 'y', 'al', 'para', 'a', 'un', 'una']);
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const stem = (w) => (w.length < 4 ? w : /[lnrdj]es$/.test(w) ? w.slice(0, -2) : w.replace(/s$/, '')); // limones → limon, tomates → tomate
const UNITS = new Set(['kg', 'ml', 'cl', 'ud', 'uds', 'unidad', 'unidade', 'pack', 'bandeja', 'bolsa', 'botella', 'brik', 'lata', 'tarro', 'malla']);
const wordsOf = (s, skip = []) => fold(s).split(/[^a-z0-9ñ]+/).filter((w) => w.length > 1 && !STOP.has(w) && !UNITS.has(w) && !/^\d/.test(w)).map(stem).filter((w) => !skip.includes(w));
// words that turn a product into another one (tomate → tomate frito, brócoli → brócoli congelado): such a
// product is only suggested when the line itself says so
const CHANGES = new Set(['frito', 'triturado', 'tamizado', 'concentrado', 'salsa', 'zumo', 'rallado', 'cocido', 'seco', 'deshidratado', 'congelado', 'conserva', 'mermelada', 'crema', 'sopa', 'caldo', 'chip', 'galleta', 'batido', 'helado', 'polvo', 'aroma', 'sabor', 'relleno', 'snack'].map(stem));
export function suggestLinks(lineName, products) {
  const want = wordsOf(lineName);
  if (!want.length) return {};
  const wantTags = tagsOf(lineName);
  const best = {};
  (products || []).forEach((p, i) => {
    if (!p || !p.supermarketId || p.isAvailable === false || p.isPack) return;
    if (tagsOf(p.name).some((t) => !wantTags.includes(t))) return;
    const have = wordsOf(p.name, p.brand && p.brand.name ? wordsOf(p.brand.name) : []);
    const fits = (h, w) => h === w || h.startsWith(w) || (w.length >= 5 && h.endsWith(w)); // congelado ~ ultracongelado
    if (!want.every((w) => have.some((h) => fits(h, w)))) return;
    if (have.some((h) => !want.some((w) => fits(h, w)) && [...CHANGES].some((c) => h.includes(c)))) return;
    const score = (have.length - want.length) * 10 + i;
    const cur = best[p.supermarketId];
    if (!cur || score < cur.score) best[p.supermarketId] = { p, score };
  });
  return Object.fromEntries(Object.entries(best).map(([k, v]) => [k, v.p]));
}

const UNIT_OF_REF = { kg: 'g', g: 'g', l: 'ml', ml: 'ml' };
/** The pack size from the product: its name first ("6 x 125 g", "1.5 L"), then unitSize + referenceFormat. */
export function sizeOf(p, price) {
  const name = parseFormat(p.name);
  const ref = String(p.referenceFormat || '').toLowerCase();
  const us = p.unitSize != null ? parseFloat(String(p.unitSize).replace(',', '.')) : null;
  let fromUnit = null;
  if (us != null && !Number.isNaN(us)) {
    if (ref === 'kg' || ref === 'l') {
      // some chains send grams with a kg label ("750 kg" for 750 g); the price per kilo tells which it is
      let v = us;
      const implied = price && price.unitPrice && price.bulkPrice ? price.unitPrice / price.bulkPrice : null;
      if (v >= 20 && (!implied || Math.abs(v / 1000 - implied) / implied < 0.15)) v = v / 1000;
      fromUnit = { qty: Math.round(v * 1000), unit: UNIT_OF_REF[ref], count: 1 };
    } else if (ref === 'dc') fromUnit = { qty: us >= 6 ? Math.round(us) : Math.round(us * 12), unit: 'ud', count: us >= 6 ? Math.round(us) : Math.round(us * 12) };
    else if (ref === 'u' || ref === 'ud' || ref === 'uds') fromUnit = { qty: Math.round(us), unit: 'ud', count: Math.round(us) };
  }
  return { size: name ? { qty: name.qty, unit: name.unit } : fromUnit ? { qty: fromUnit.qty, unit: fromUnit.unit } : null, from: name ? 'nombre' : fromUnit ? 'unitSize' : null, nameSize: name, unitSize: fromUnit };
}

const FRESH = /frutas? y verduras?|^fruta|verdura|hortaliza/i;
/**
 * One product + its /prices answer → a basket offer, or null when there is no usable price.
 * { key, store, productId, name, brand, ean, size, drained?, priceCents, perUnitCents, perUnitRef, kind, approx, tags,
 *   available, source, channel, warehouseId, updatedAt, delayDays, fetchedAt, sizeFrom, notes: [] }
 */
export function toOffer(p, priceResp, { fetchedAt = null } = {}) {
  if (!p || !priceResp) return null;
  const row = (priceResp.data || []).find((r) => r && r.unitPrice != null) || null;
  if (!row) return null;
  const notes = [];
  const s = sizeOf(p, row);
  const ref = String(row.referenceFormat || p.referenceFormat || '').toLowerCase();
  const perUnitCents = row.bulkPrice != null && (ref === 'kg' || ref === 'l') ? Math.round(row.bulkPrice * 100) : null;
  const approx = /\baprox/i.test(p.name || '');
  const granel = /\bgranel\b/i.test(p.name || '');
  const branded = !!(p.brand && p.brand.name);
  const fresh = FRESH.test(((p.category || {}).name || '') + ' ' + ((p.subcategory || {}).name || ''));
  // loose produce priced per piece (no brand, no size in its name) or explicitly sold "a granel": by weight
  const bulk = granel || !!(!branded && !s.nameSize && perUnitCents && fresh && ref === 'kg');
  // canned goods: a price per kilo that is not the net one is per drained kilo
  let drained = null;
  if (row.referencePrice && row.bulkPrice && ref === 'kg' && Math.abs(row.referencePrice - row.bulkPrice) / row.bulkPrice > 0.02 && s.size && s.size.unit === 'g') {
    const g = Math.round((row.unitPrice / row.referencePrice) * 1000);
    if (g > 0 && g < s.size.qty) { drained = { qty: g, unit: 'g' }; notes.push('peso-escurrido'); }
  }
  if (s.from === 'nombre' && s.unitSize && s.unitSize.unit === s.size.unit && Math.abs(s.unitSize.qty - s.size.qty) / s.size.qty > 0.05) notes.push('formato-dudoso');
  if (!s.size) notes.push('sin-formato');
  return {
    key: `${p.supermarketId}:${p.id}`, store: p.supermarketId, productId: p.id, name: p.name, brand: branded ? p.brand.name : null, ean: p.ean || null,
    size: s.size, drained, priceCents: Math.round(row.unitPrice * 100), perUnitCents, perUnitRef: ref || null,
    kind: bulk ? 'bulk' : 'pack', approx, tags: tagsOf(p.name), available: row.isAvailable !== false && p.isAvailable !== false,
    source: SOURCE, channel: 'online', warehouseId: row.warehouseId || null, updatedAt: row.updatedAt || null,
    delayDays: priceResp.delayDays != null ? priceResp.delayDays : null, fetchedAt, sizeFrom: s.from, notes,
  };
}

/** A short, honest description of where a price comes from, for labels under each price */
export function provenance(o, { now = Date.now() } = {}) {
  const d = (iso) => (iso ? new Date(iso) : null);
  const fmt = (dt) => (dt ? `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}` : '—');
  const ago = o.fetchedAt ? Math.max(0, Math.round((now - o.fetchedAt) / 60000)) : null;
  return {
    source: 'Tracce · precio online',
    consulted: ago == null ? null : ago < 1 ? 'consultado ahora' : ago < 60 ? `consultado hace ${ago} min` : `consultado el ${fmt(new Date(o.fetchedAt))}`,
    changed: o.updatedAt ? `último cambio de precio: ${fmt(d(o.updatedAt))}` : null,
    delay: o.delayDays ? `dato con ${o.delayDays} días de retraso` : null,
    channel: 'Precio del almacén que reparte en tu código postal; en la tienda física puede ser otro.',
  };
}

// ------------------------------------------------------------------ errors from the proxy
export const ERROR_TEXT = {
  'not-configured': 'Falta configurar el servidor de precios.',
  offline: 'Sin conexión. Tus precios de tickets siguen disponibles.',
  timeout: 'El servidor de precios no ha respondido a tiempo.',
  unreachable: 'No se puede contactar con el servidor de precios. Tus precios de tickets siguen disponibles.',
  unauthorized: 'El servidor de precios no acepta tu código de acceso.',
  forbidden: 'Esta consulta no está permitida.',
  plan: 'El plan de Tracce no incluye esta consulta.',
  rate: 'Demasiadas consultas seguidas. Prueba en un rato.',
  quota: 'Se ha agotado la cuota de consultas por ahora.',
  'not-found': 'No hay datos para esta búsqueda.',
  'bad-request': 'La consulta no es válida.',
  upstream: 'Tracce no ha respondido bien. Prueba más tarde.',
  'bad-response': 'Respuesta no válida del servidor de precios.',
};
/** problem+json from the proxy (or a network failure) → one of the codes above */
export function errorCode(status, body) {
  const c = body && body.code;
  if (status === 0) return 'offline';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 400) return 'bad-request';
  if (status === 429) return c === 'MonthlyQuotaExceeded' || c === 'daily-limit' || c === 'app-daily-limit' ? 'quota' : 'rate';
  if (status === 503) return c === 'quota-floor' ? 'quota' : c === 'not-configured' ? 'not-configured' : 'upstream';
  if (status === 502 && (c === 'PlanUpgradeRequired')) return 'plan';
  if (status === 502 && (c === 'PermissionRequired' || c === 'upstream-forbidden')) return 'forbidden';
  if (status === 502 && c === 'upstream-timeout') return 'timeout';
  return 'upstream';
}
