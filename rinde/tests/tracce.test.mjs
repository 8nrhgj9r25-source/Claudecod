// Tracce answers → basket offers, status, and the network client against a fake server.
// The products below are short hand transcriptions of the shapes Tracce returns (Sandbox, CP 39003),
// trimmed to the fields Rinde reads. No real response is stored in the repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import { toOffer, sizeOf, readStatus, tagsOf, errorCode, provenance, suggestLinks } from '../js/domain/tracce.js';
import { createClient, TracceError, validPostalCode } from '../js/core/tracce.js';
import { coverLine } from '../js/domain/basket.js';

const P = (o) => ({ brand: null, category: { name: 'Alimentación' }, subcategory: { name: '' }, isPack: false, isAvailable: true, ...o });
const R = (row, delayDays = 7) => ({ currency: 'EUR', delayDays, data: row ? [{ warehouseId: 'w1', isAvailable: true, updatedAt: '2026-04-06T00:00:00Z', ...row }] : [] });

test('size comes from the name first, then from unitSize', () => {
  assert.deepEqual(sizeOf(P({ name: 'Leche entera Dia Láctea botella 1.5 L', unitSize: '1.5', referenceFormat: 'L' })).size, { qty: 1500, unit: 'ml' });
  assert.deepEqual(sizeOf(P({ name: 'Yogur natural 4 x 125 g.', unitSize: '0.500', referenceFormat: 'kg' })).size, { qty: 500, unit: 'g' });
  assert.deepEqual(sizeOf(P({ name: 'Macarrón Hacendado', unitSize: '0.5', referenceFormat: 'kg' })).size, { qty: 500, unit: 'g' });
  // a dozen: 12 with "dc" is 12 eggs, 1 with "dc" is one dozen
  assert.deepEqual(sizeOf(P({ name: 'Huevos medianos M', unitSize: '12.0', referenceFormat: 'dc' })).size, { qty: 12, unit: 'ud' });
  assert.deepEqual(sizeOf(P({ name: 'Huevos medianos', unitSize: '1', referenceFormat: 'dc' })).size, { qty: 12, unit: 'ud' });
});

test('grams sent with a kg label are read as grams when the price per kilo agrees', () => {
  const p = P({ supermarketId: 'dia', id: 'd-pollo', name: 'Pechugas enteras de pollo', unitSize: '750', referenceFormat: 'kg' });
  assert.deepEqual(sizeOf(p, { unitPrice: 5.24, bulkPrice: 6.99 }).size, { qty: 750, unit: 'g' });
});

test('a pack: price in cents, price per kilo, provenance and the 7-day delay', () => {
  const p = P({ supermarketId: 'dia', id: 'dia-77955', name: 'Pan de molde formato familiar 820 g', ean: '8480017000000', unitSize: '0.821', referenceFormat: 'kg', brand: { name: 'Dia' } });
  const o = toOffer(p, R({ unitPrice: 1.15, bulkPrice: 1.4, referencePrice: 1.4, referenceFormat: 'kg' }), { fetchedAt: 1000 });
  assert.equal(o.key, 'dia:dia-77955');
  assert.deepEqual(o.size, { qty: 820, unit: 'g' });
  assert.equal(o.priceCents, 115);
  assert.equal(o.perUnitCents, 140);
  assert.equal(o.kind, 'pack');
  assert.equal(o.delayDays, 7);
  assert.equal(o.channel, 'online');
  assert.equal(o.updatedAt, '2026-04-06T00:00:00Z');
  assert.equal(o.fetchedAt, 1000);
  assert.ok(o.notes.includes('formato-dudoso') === false);
  const pv = provenance(o, { now: 1000 + 5 * 60000 });
  assert.match(pv.delay, /7 días de retraso/);
  assert.match(pv.changed, /último cambio de precio: 06\/04/);
  assert.match(pv.channel, /tienda física/);
});

test('loose produce priced per piece becomes «by weight», and its piece price is kept for the check', () => {
  const p = P({ supermarketId: 'mercadona', id: 'm-broc', name: 'Brócoli', unitSize: '0.5', referenceFormat: 'kg', category: { name: 'Frutas y verduras' } });
  const o = toOffer(p, R({ unitPrice: 1.13, bulkPrice: 2.7, referencePrice: 2.7, referenceFormat: 'kg' }));
  assert.equal(o.kind, 'bulk');
  assert.equal(o.perUnitCents, 270);
  const c = coverLine({ id: 'b', qty: 500, unit: 'g', equivalents: [o.key] }, [o]);
  assert.deepEqual(c.cost, { lo: 113, hi: 135 });
  assert.ok(c.warnings.some((w) => w.type === 'estimacion'));
  assert.ok(c.warnings.some((w) => w.type === 'peso-discrepante'));
});

test('«a granel» and «aprox.» are respected', () => {
  const tom = toOffer(P({ supermarketId: 'dia', id: 'dia-110', name: 'Tomate ensalada granel 1 Kg aprox.', unitSize: '220', referenceFormat: 'kg', category: { name: 'Frutas y verduras' } }), R({ unitPrice: 1.85, bulkPrice: 1.85, referencePrice: 1.85, referenceFormat: 'kg' }));
  assert.equal(tom.kind, 'bulk');
  assert.equal(tom.approx, true);
  const pollo = toOffer(P({ supermarketId: 'dia', id: 'dia-17936', name: 'Pechugas enteras de pollo 750 g aprox.', unitSize: '750', referenceFormat: 'kg', category: { name: 'Carnes y embutidos' } }), R({ unitPrice: 5.24, bulkPrice: 6.99, referencePrice: 6.99, referenceFormat: 'kg' }));
  assert.equal(pollo.kind, 'pack');
  assert.equal(pollo.approx, true);
  assert.deepEqual(pollo.size, { qty: 750, unit: 'g' });
});

test('canned fish: a price per kilo that is not the net one gives the drained weight', () => {
  const o = toOffer(P({ supermarketId: 'mercadona', id: '18018', name: 'Atún claro al natural Hacendado', unitSize: '0.48', referenceFormat: 'kg', isPack: true, brand: { name: 'Hacendado' } }), R({ unitPrice: 4.2, bulkPrice: 8.75, referencePrice: 11.67, referenceFormat: 'kg' }));
  assert.deepEqual(o.size, { qty: 480, unit: 'g' });
  assert.deepEqual(o.drained, { qty: 360, unit: 'g' });
  assert.ok(o.notes.includes('peso-escurrido'));
});

test('special products are tagged from their name', () => {
  assert.deepEqual(tagsOf('Copos de avena sin gluten Hacendado'), ['sin-gluten']);
  assert.deepEqual(tagsOf('Copos de avena integrales 500 g.'), ['integral']);
  assert.deepEqual(tagsOf('Leche entera'), []);
});

test('no price, or an empty answer, is never a zero price', () => {
  const p = P({ supermarketId: 'alcampo', id: 'a-1', name: 'Patatas malla de 2kg.', unitSize: '2.000', referenceFormat: 'kg' });
  assert.equal(toOffer(p, R(null)), null);
  assert.equal(toOffer(p, { data: [{ unitPrice: null }] }), null);
  assert.equal(toOffer(p, null), null);
});

test('status: only chains marked stale are left out; delayed ones stay', () => {
  const s = readStatus({ status: 'degraded', checkedAt: 'x', supermarkets: [{ id: 'mercadona', status: 'upToDate' }, { id: 'dia', status: 'delayed' }, { id: 'el-corte-ingles', status: 'stale' }] });
  assert.deepEqual(s.exclude, { 'el-corte-ingles': 'stale' });
  assert.equal(s.chains.find((c) => c.id === 'dia').status, 'delayed');
  assert.equal(s.service, 'degraded');
});

test('proxy and Tracce errors map to stable codes', () => {
  assert.equal(errorCode(401, { code: 'unauthorized' }), 'unauthorized');
  assert.equal(errorCode(429, { code: 'cooldown' }), 'rate');
  assert.equal(errorCode(429, { code: 'MonthlyQuotaExceeded' }), 'quota');
  assert.equal(errorCode(429, { code: 'daily-limit' }), 'quota');
  assert.equal(errorCode(429, { code: 'app-daily-limit' }), 'quota'); // the server's cap for Rinde alone
  assert.equal(errorCode(503, { code: 'quota-floor' }), 'quota');
  assert.equal(errorCode(502, { code: 'PlanUpgradeRequired' }), 'plan');
  assert.equal(errorCode(502, { code: 'PermissionRequired' }), 'forbidden');
  assert.equal(errorCode(502, { code: 'upstream-timeout' }), 'timeout');
  assert.equal(errorCode(500, null), 'upstream');
});

// ------------------------------------------------------------------ client against a fake server
function fakeServer(routes) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    const u = new URL(url);
    const h = routes[u.pathname];
    if (!h) return res(404, { code: 'not-found' });
    return h(u, init);
  };
  return { fetchImpl, calls };
}
const res = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: new Map(Object.entries(headers)), json: async () => { if (body === undefined) throw new Error('no json'); return body; } });

test('client: bearer token only to the configured server, results cached in memory, quota read', async () => {
  const s = fakeServer({ '/v1/products': () => res(200, { data: [{ id: '1', supermarketId: 'dia', name: 'Arroz 1 kg' }] }, { 'X-Rinde-Quota-Remaining': '905', 'X-Rinde-Cache': 'miss', 'X-Rinde-Fetched-At': '2026-12-21T10:00:00Z' }) });
  const c = createClient({ endpoint: 'https://precios.example/', token: 'abc', fetchImpl: s.fetchImpl });
  const a = await c.search('arroz');
  const b = await c.search('arroz');
  assert.equal(a.items.length, 1);
  assert.equal(b.items.length, 1);
  assert.equal(s.calls.length, 1);
  assert.equal(s.calls[0].init.headers.Authorization, 'Bearer abc');
  assert.equal(s.calls[0].init.credentials, 'omit');
  assert.equal(c.usage.quotaRemaining, 905);
  assert.equal(c.usage.upstream, 1);
  assert.equal(c.usage.fromMemory, 1);
  assert.equal(a.fetchedAt, Date.parse('2026-12-21T10:00:00Z'));
});

test('client: errors are not retried and keep their code', async () => {
  let n = 0;
  const s = fakeServer({ '/v1/status': () => { n++; return res(429, { code: 'cooldown' }, { 'Retry-After': '30' }); } });
  const c = createClient({ endpoint: 'https://precios.example', token: 't', fetchImpl: s.fetchImpl });
  await assert.rejects(c.status(), (e) => e instanceof TracceError && e.code === 'rate' && e.retryAfter === 30);
  assert.equal(n, 1);
});

test('client: offline, timeout, bad JSON, not configured and bad input fail fast', async () => {
  const off = createClient({ endpoint: 'https://precios.example', token: 't', fetchImpl: async () => { throw new TypeError('Failed to fetch'); } });
  await assert.rejects(off.status(), (e) => e.code === 'unreachable');
  const noNet = createClient({ endpoint: 'https://precios.example', token: 't', fetchImpl: async () => res(200, {}), online: () => false });
  await assert.rejects(noNet.status(), (e) => e.code === 'offline');
  const slow = createClient({ endpoint: 'https://precios.example', token: 't', timeoutMs: 20, fetchImpl: (url, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' })))) });
  await assert.rejects(slow.status(), (e) => e.code === 'timeout');
  const bad = createClient({ endpoint: 'https://precios.example', token: 't', fetchImpl: async () => res(200, undefined) });
  await assert.rejects(bad.status(), (e) => e.code === 'bad-response');
  const none = createClient({ endpoint: '', token: 't', fetchImpl: async () => res(200, {}) });
  await assert.rejects(none.status(), (e) => e.code === 'not-configured');
  const insecure = createClient({ endpoint: 'http://precios.example', token: 't', fetchImpl: async () => res(200, {}) });
  await assert.rejects(insecure.status(), (e) => e.code === 'not-configured');
  const c = createClient({ endpoint: 'https://precios.example', token: 't', fetchImpl: async () => res(200, {}) });
  assert.throws(() => c.search('a'), (e) => e.code === 'bad-request');
  assert.throws(() => c.prices('1', '9999'), (e) => e.code === 'bad-request');
  assert.equal(validPostalCode('39003'), true);
  assert.equal(validPostalCode('53000'), false);
});

test('client: a product without a price at the postal code is pending, not an error', async () => {
  const s = fakeServer({ '/v1/products/a-1/prices': () => res(200, { delayDays: 7, data: [] }) });
  const c = createClient({ endpoint: 'https://precios.example', token: 't', fetchImpl: s.fetchImpl });
  assert.equal(await c.offerFor({ id: 'a-1', supermarketId: 'alcampo', name: 'Patatas 2 kg' }, '39003'), null);
  assert.ok(s.calls[0].url.includes('postalCode=39003'));
});

test('suggested links: every word of the line, never a changed product unless asked, no specials or packs', () => {
  const items = [
    P({ id: 'm1', supermarketId: 'mercadona', name: 'Tomate frito Hacendado 400 g', brand: { name: 'Hacendado' } }),
    P({ id: 'm2', supermarketId: 'mercadona', name: 'Tomates pera 1 kg' }),
    P({ id: 'd1', supermarketId: 'dia', name: 'Leche entera sin lactosa Dia 1 L' }),
    P({ id: 'd2', supermarketId: 'dia', name: 'Leche entera Dia botella 1,5 L', brand: { name: 'Dia' } }),
    P({ id: 'd3', supermarketId: 'dia', name: 'Tomate rama', isAvailable: false }),
    P({ id: 'a1', supermarketId: 'alcampo', name: 'Pack 6 leche entera', isPack: true }),
    P({ id: 'a2', supermarketId: 'alcampo', name: 'Limones malla 1 kg' }),
    P({ id: 'a3', supermarketId: 'alcampo', name: 'FINDUS Floretes de brócoli ultracongelados 360 g.' }),
    P({ id: 'h1', supermarketId: 'hiperdino', name: 'Brocoli bandeja 450 g' }),
  ];
  const ids = (name) => Object.fromEntries(Object.entries(suggestLinks(name, items)).map(([k, v]) => [k, v.id]));
  assert.deepEqual(ids('Tomate'), { mercadona: 'm2' });
  assert.deepEqual(ids('Tomate frito'), { mercadona: 'm1' });
  assert.deepEqual(ids('Leche entera'), { dia: 'd2' });
  assert.deepEqual(ids('Leche sin lactosa'), { dia: 'd1' });
  assert.deepEqual(ids('Limón'), { alcampo: 'a2' });
  assert.deepEqual(ids('Brócoli'), { hiperdino: 'h1' });
  assert.deepEqual(ids('Brócoli congelado'), { alcampo: 'a3' });
  assert.deepEqual(ids('Aguacate'), {});
  assert.deepEqual(ids(''), {});
});

test('wake: the first call waits for a sleeping server once, without a code and without quota', async () => {
  let n = 0;
  const s = fakeServer({ '/health': () => { n++; return res(200, { ok: true, configured: true }); } });
  const c = createClient({ endpoint: 'https://precios.example', token: 't', fetchImpl: s.fetchImpl });
  assert.equal(c.awake, false);
  await c.wake();
  await c.wake();
  assert.equal(n, 1);
  assert.equal(c.awake, true);
  assert.equal(s.calls[0].init.headers.Authorization, undefined);
});
