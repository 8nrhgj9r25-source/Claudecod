// node --test tests/ — regression tests for the basket engine (js/domain/basket.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFormat, coverLine, bestCombo, compareBasket, excludeReason, weightMismatch, rangeText } from '../js/domain/basket.js';
import { BASKET, STORES } from './fixtures/cesta-39003.mjs';

const L = (id) => BASKET.find((l) => l.id === id);
const at = (id, store) => coverLine(L(id), L(id).offers[store]);

test('formats are parsed into g, ml or ud', () => {
  assert.deepEqual(parseFormat('Pan de molde 460 g'), { qty: 460, unit: 'g', count: 1 });
  assert.deepEqual(parseFormat('Leche botella 1,5 L'), { qty: 1500, unit: 'ml', count: 1 });
  assert.deepEqual(parseFormat('Yogur natural 6 x 125 g'), { qty: 750, unit: 'g', count: 6, each: 125 });
  assert.deepEqual(parseFormat('Atún claro al natural pack 3 latas de 56 g.'), { qty: 168, unit: 'g', count: 3, each: 56 });
  assert.deepEqual(parseFormat('Patatas para cocer 2 Kg'), { qty: 2000, unit: 'g', count: 1 });
  assert.equal(parseFormat('Huevos M 12 unidades').qty, 12);
  assert.equal(parseFormat('Huevos 1 docena').unit, 'ud');
  assert.equal(parseFormat('Brócoli'), null);
});

test('bread 500 g: a 460 g bag does not cover it, two bags do', () => {
  const m = at('pan', 'mercadona');
  assert.equal(m.ok, true);
  assert.equal(m.picks[0].n, 2);
  assert.deepEqual(m.cost, { lo: 160, hi: 160 });
  assert.equal(m.bought, 920);
  assert.equal(m.leftover, 420);
  assert.deepEqual(at('pan', 'dia').cost, { lo: 115, hi: 115 });
  assert.equal(at('pan', 'dia').leftover, 320);
  assert.deepEqual(at('pan', 'alcampo').cost, { lo: 104, hi: 104 });
});

test('milk 2 L in 1,5 L bottles: two bottles, 3 L bought, 2 L used', () => {
  const d = at('leche', 'dia');
  assert.equal(d.picks[0].n, 2);
  assert.deepEqual(d.cost, { lo: 312, hi: 312 });
  assert.equal(d.bought, 3000);
  assert.equal(d.used, 2000);
  assert.equal(d.leftover, 1000);
  assert.deepEqual(at('leche', 'mercadona').cost, { lo: 192, hi: 192 });
});

test('pack combinations: the cheapest mix that covers the demand', () => {
  // 2 L with 1 L at 0,96 and 1,5 L at 1,30: 1,5 + 1 (2,26) beats 2 × 1,5 (2,60) and 2 × 1 (1,92)? no: 2 × 1 L is cheapest
  assert.deepEqual(bestCombo([{ size: 1000, price: 96 }, { size: 1500, price: 130 }], 2000).counts, [2, 0]);
  // 2,5 L: 1 L + 1,5 L (2,26) beats 3 × 1 L (2,88) and 2 × 1,5 L (2,60)
  assert.deepEqual(bestCombo([{ size: 1000, price: 96 }, { size: 1500, price: 130 }], 2500).counts, [1, 1]);
  // a single format rounds up
  assert.deepEqual(bestCombo([{ size: 460, price: 80 }], 500).counts, [2]);
});

test('broccoli 500 g sold by weight: 2,70 €/kg → 1,35 € estimated, flagged against the 1,13 € piece price', () => {
  const m = at('brocoli', 'mercadona');
  assert.equal(m.ok, true);
  assert.equal(m.estimate, true);
  assert.equal(m.mid, 135);
  assert.deepEqual(m.cost, { lo: 113, hi: 135 });
  const w = m.warnings.find((x) => x.type === 'peso-discrepante');
  assert.ok(w, 'weight warning');
  assert.equal(w.pieceCents, 113);
  assert.equal(rangeText(m.cost), '1,13–1,35 €');
  // Alcampo's 500 g pack agrees with its price per kilo: no warning
  assert.equal(weightMismatch(L('brocoli').offers.alcampo[0]), null);
});

test('tuna is compared by drained weight', () => {
  assert.deepEqual(at('atun', 'mercadona').cost, { lo: 420, hi: 420 });
  assert.equal(at('atun', 'mercadona').leftover, 192);
  assert.deepEqual(at('atun', 'dia').cost, { lo: 196, hi: 196 });
});

test('special products never replace the standard one without confirmation; diets are respected', () => {
  assert.equal(at('avena', 'mercadona').ok, false);
  assert.match(at('avena', 'mercadona').reason, /especial-sin-confirmar:sin-gluten/);
  assert.match(at('avena', 'alcampo').reason, /especial-sin-confirmar:integral/);
  assert.equal(at('avena', 'dia').ok, true);
  // a gluten-free household requires it: only Mercadona's qualifies
  const celiac = { ...L('avena'), require: ['sin-gluten'] };
  assert.equal(coverLine(celiac, celiac.offers.mercadona).ok, true);
  assert.equal(coverLine(celiac, celiac.offers.dia).ok, false);
  // accepting integral makes Alcampo's eligible
  const ok = { ...L('avena'), accept: ['integral'] };
  assert.equal(coverLine(ok, ok.offers.alcampo).ok, true);
  // no reviewed equivalence and no EAN: not compared
  assert.equal(excludeReason({ equivalents: [] }, { key: 'dia:x' }), 'sin-equivalencia-revisada');
  assert.equal(excludeReason({ ean: '8480000180186', equivalents: [] }, { key: 'mercadona:18018', ean: '8480000180186' }), null);
});

test('8 of 15 lines are comparable in the three stores; the other 7 stay pending, never as zero', () => {
  const r = compareBasket(BASKET, { stores: STORES });
  assert.equal(r.common.count, 8);
  assert.deepEqual(r.common.ids, ['leche', 'arroz', 'aove', 'macarrones', 'yogur', 'atun', 'pan', 'brocoli']);
  assert.equal(r.pending.length, 7);
  assert.deepEqual(r.pending.map((p) => p.id), ['pollo', 'huevos', 'avena', 'platano', 'patatas', 'tomate', 'lentejas']);
  for (const p of r.pending) assert.ok(p.missing.length > 0 && p.missing.every((m) => m.reason));
  // the single-store totals only add the 8 common lines
  const tot = Object.fromEntries(r.common.single.map((p) => [p.stores[0], p.total]));
  assert.deepEqual(tot.alcampo, { lo: 1363, hi: 1363 });
  assert.deepEqual(tot.dia, { lo: 1477, hi: 1477 });
  assert.deepEqual(tot.mercadona, { lo: 1590, hi: 1612 });
});

test('best single store, up to two and up to three, with ties going to fewer stops', () => {
  const r = compareBasket(BASKET, { stores: STORES });
  const t = r.common.tiers;
  assert.deepEqual(t[1].winner.stores, ['alcampo']);
  assert.equal(t[1].robust, true);
  assert.deepEqual([...t[2].winner.stores].sort(), ['alcampo', 'dia']);
  assert.deepEqual(t[2].winner.total, { lo: 1313, hi: 1313 });
  assert.equal(t[2].robust, true);
  assert.deepEqual(t[2].vsBestSingle, { lo: 50, hi: 50, pctLo: 3.7, pctHi: 3.7 });
  // three stops would only help if Mercadona's broccoli really costs 1,13 €: no winner is declared
  assert.equal(t[3].robust, false);
  assert.equal(t[3].dependsOnRanges, true);
  assert.deepEqual(t[3].winner.total, { lo: 1291, hi: 1313 });
  assert.deepEqual([...t[3].alternative.stores].sort(), ['alcampo', 'dia']);
  // breakdown per store: lines, units and leftovers
  const ad = t[2].winner.byStore;
  const dia = ad.find((b) => b.store === 'dia');
  assert.deepEqual(dia.lines.map((l) => l.id), ['atun']);
  const alc = ad.find((b) => b.store === 'alcampo');
  assert.ok(alc.lines.find((l) => l.id === 'pan').leftover === 100);
  // delivery and travel costs are unknown unless given
  assert.ok(r.notes.includes('gastos-desconocidos'));
  assert.equal(t[2].winner.travel.known, false);
});

test('a tie between equal plans goes to the one with fewer stops', () => {
  const lines = [
    { id: 'a', name: 'A', qty: 1000, unit: 'g', equivalents: ['x:1', 'y:1'], offers: { x: [{ key: 'x:1', size: { qty: 1000, unit: 'g' }, priceCents: 100, kind: 'pack' }], y: [{ key: 'y:1', size: { qty: 1000, unit: 'g' }, priceCents: 100, kind: 'pack' }] } },
    { id: 'b', name: 'B', qty: 1000, unit: 'g', equivalents: ['x:2', 'y:2'], offers: { x: [{ key: 'x:2', size: { qty: 1000, unit: 'g' }, priceCents: 200, kind: 'pack' }], y: [{ key: 'y:2', size: { qty: 1000, unit: 'g' }, priceCents: 200, kind: 'pack' }] } },
  ];
  const r = compareBasket(lines, { stores: ['x', 'y'] });
  assert.equal(r.common.tiers[2].winner.stops, 1);
});

test('a combination may cover more lines, shown apart and without a saving %', () => {
  const r = compareBasket(BASKET, { stores: STORES });
  assert.ok(r.extended);
  assert.equal(r.extended.coverage, 15);
  assert.equal(r.extended.vsBestSingle, undefined);
  // each extra line is priced on its own: chicken at Alcampo shows its weight warning, eggs only at Mercadona
  const lines = r.extended.byStore.flatMap((b) => b.lines.map((l) => ({ ...l, store: b.store })));
  assert.equal(lines.find((l) => l.id === 'huevos').store, 'mercadona');
  assert.ok(at('pollo', 'alcampo').warnings.some((w) => w.type === 'peso-discrepante'));
  assert.deepEqual(at('pollo', 'alcampo').cost, { lo: 469, hi: 626 });
  assert.ok(at('pollo', 'dia').warnings.some((w) => w.type === 'peso-aproximado'));
});

test('stale chains are left out of the ranking', () => {
  const r = compareBasket(BASKET, { stores: [...STORES, 'elcorteingles'], exclude: { elcorteingles: 'stale' } });
  assert.deepEqual(r.stores, STORES);
  assert.equal(r.excluded.elcorteingles, 'stale');
  assert.equal(r.common.count, 8);
});

test('everything is in whole cents', () => {
  const r = compareBasket(BASKET, { stores: STORES });
  const walk = (x) => { if (x && typeof x === 'object') { for (const [k, v] of Object.entries(x)) { if (/cost|total|Cents$/.test(k) && typeof v === 'object' && v) { assert.ok(Number.isInteger(v.lo) && Number.isInteger(v.hi), k); } walk(v); } } };
  walk(r);
});
