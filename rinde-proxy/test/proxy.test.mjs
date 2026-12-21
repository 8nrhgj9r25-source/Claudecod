// npm test (node --test test/*.test.mjs) — the proxy against a fake Tracce (no network, no real key)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createProxy, checkRoute, parseClients, parseAppLimits, eanOk, configFromEnv } from '../server.mjs';

const KEY = 'test-key-not-real';
function fakeTracce(handler) {
  const seen = [];
  const srv = http.createServer((req, res) => { seen.push({ url: req.url, headers: req.headers, at: Date.now() }); handler(req, res, seen); });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r({ srv, seen, base: `http://127.0.0.1:${srv.address().port}` })));
}
const ok = (res, body, extra = {}) => { res.writeHead(200, { 'Content-Type': 'application/json', 'X-Quota-Remaining': '900', ...extra }); res.end(JSON.stringify(body)); };
async function start(cfg, handler = (req, res) => ok(res, { data: [] }), opts = {}) {
  const up = await fakeTracce(handler);
  const p = createProxy({ port: 0, host: '127.0.0.1', base: up.base, key: KEY, keyInjected: false, tokens: ['tok-123456789'], origins: ['https://app.example'], minInterval: 50, dailyLimit: 100, perTokenPerMin: 50, queueMax: 10, quotaFloor: 10, timeout: 2000, ...cfg }, opts);
  await new Promise((r) => p.server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${p.server.address().port}`;
  const get = (path, headers = {}) => fetch(url + path, { headers: { Authorization: 'Bearer tok-123456789', ...headers } });
  const stop = () => { p.server.close(); up.srv.close(); };
  return { ...p, up, url, get, stop };
}

test('route allowlist and parameter validation', () => {
  assert.equal(checkRoute('/v1/status', new URLSearchParams()).path, '/v1/status');
  assert.equal(checkRoute('/v1/products', new URLSearchParams('q=leche&supermarket=dia&limit=20')).path, '/v1/products?limit=20&q=leche&supermarket=dia');
  assert.equal(checkRoute('/v1/products/13810/prices', new URLSearchParams('postalCode=39003')).path, '/v1/products/13810/prices?postalCode=39003');
  assert.equal(checkRoute('/v1/products/by-ean/8411700026139/prices', new URLSearchParams('postalCode=39003')).path, '/v1/products/by-ean/8411700026139/prices?postalCode=39003');
  assert.equal(checkRoute('/v1/postal-codes/39003/supermarkets', new URLSearchParams()).path, '/v1/postal-codes/39003/supermarkets');
  // paid, history and unknown routes are refused
  for (const p of ['/v1/prices/batch', '/v1/price-changes', '/v1/exports', '/v1/products/13810/history', '/v1/products/13810/statistics', '/v2/status', '/v1/products/by-ean']) assert.ok(checkRoute(p, new URLSearchParams()).error, p);
  // parameters
  assert.equal(checkRoute('/v1/products', new URLSearchParams('supermarket=dia')).error[1], 'missing-param');
  assert.equal(checkRoute('/v1/products', new URLSearchParams('q=a')).error[1], 'bad-param');
  assert.equal(checkRoute('/v1/products', new URLSearchParams('q=leche&limit=500')).error[1], 'bad-param');
  assert.equal(checkRoute('/v1/products', new URLSearchParams('q=leche&supermarketId=dia')).error[1], 'param-not-allowed');
  assert.equal(checkRoute('/v1/products/13810/prices', new URLSearchParams('postalCode=3900')).error[1], 'bad-param');
  assert.equal(checkRoute('/v1/products/..%2Fexports', new URLSearchParams()).error[1], 'bad-id');
});

test('access token, CORS and methods', async () => {
  const p = await start({});
  try {
    assert.equal((await fetch(p.url + '/v1/status')).status, 401);
    assert.equal((await p.get('/v1/status', { Authorization: 'Bearer wrong-token-xx' })).status, 401);
    assert.equal((await p.get('/v1/status', { Origin: 'https://evil.example' })).status, 403);
    const r = await p.get('/v1/status', { Origin: 'https://app.example' });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('access-control-allow-origin'), 'https://app.example');
    assert.equal((await fetch(p.url + '/v1/status', { method: 'POST', headers: { Authorization: 'Bearer tok-123456789' } })).status, 405);
    const pre = await fetch(p.url + '/v1/status', { method: 'OPTIONS', headers: { Origin: 'https://app.example' } });
    assert.equal(pre.status, 204);
  } finally { p.stop(); }
});

test('the key goes upstream only, never back; client headers are not forwarded', async () => {
  const p = await start({});
  try {
    const r = await p.get('/v1/products?q=leche', { Cookie: 'a=b', 'X-Api-Key': 'client-tries' });
    const text = await r.text();
    assert.equal(r.status, 200);
    assert.ok(!text.includes(KEY));
    for (const [, v] of r.headers) assert.ok(!String(v).includes(KEY));
    const h = p.up.seen[0].headers;
    assert.equal(h['x-api-key'], KEY);
    assert.equal(h.cookie, undefined);
    assert.equal(h.authorization, undefined);
    assert.equal(r.headers.get('x-rinde-source'), 'tracce-sandbox');
    assert.ok(r.headers.get('x-rinde-fetched-at'));
    assert.equal(r.headers.get('x-rinde-quota-remaining'), '900');
    // health never shows the key
    const hl = await (await fetch(p.url + '/health')).text();
    assert.ok(!hl.includes(KEY));
  } finally { p.stop(); }
});

test('one request at a time, spaced, and cached', async () => {
  const p = await start({ minInterval: 120 });
  try {
    const rs = await Promise.all(['a1', 'b2', 'c3'].map((x) => p.get('/v1/products/' + x)));
    assert.deepEqual(rs.map((r) => r.status), [200, 200, 200]);
    const at = p.up.seen.map((s) => s.at);
    for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= 110, `gap ${at[i] - at[i - 1]} ms`);
    const again = await p.get('/v1/products/a1');
    assert.equal(again.headers.get('x-rinde-cache'), 'hit');
    assert.equal(p.up.seen.length, 3);
  } finally { p.stop(); }
});

test('429 from Tracce pauses everything until Retry-After, without retrying', async () => {
  const p = await start({}, (req, res) => { res.writeHead(429, { 'Content-Type': 'application/problem+json', 'Retry-After': '30' }); res.end(JSON.stringify({ code: 'RequestsPerSecondExceeded' })); });
  try {
    const r = await p.get('/v1/products/x1');
    assert.equal(r.status, 429);
    assert.equal(r.headers.get('retry-after'), '30');
    assert.equal((await r.json()).code, 'RequestsPerSecondExceeded');
    const r2 = await p.get('/v1/products/x2');
    assert.equal(r2.status, 429);
    assert.equal((await r2.json()).code, 'cooldown');
    assert.equal(p.up.seen.length, 1);
  } finally { p.stop(); }
});

test('403 PlanUpgradeRequired, upstream errors, timeouts and bad JSON are answered once', async () => {
  let mode = '403';
  const p = await start({ timeout: 150 }, (req, res) => {
    if (mode === '403') { res.writeHead(403, { 'Content-Type': 'application/problem+json' }); return res.end(JSON.stringify({ code: 'PlanUpgradeRequired' })); }
    if (mode === '500') { res.writeHead(500); return res.end('x'); }
    if (mode === 'slow') return setTimeout(() => ok(res, {}), 400);
    if (mode === 'bad') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end('{not json'); }
  });
  try {
    let r = await p.get('/v1/products/a1'); assert.equal(r.status, 502); assert.equal((await r.json()).code, 'PlanUpgradeRequired');
    mode = '500'; r = await p.get('/v1/products/a2'); assert.equal(r.status, 502); assert.equal((await r.json()).code, 'upstream-error');
    mode = 'slow'; r = await p.get('/v1/products/a3'); assert.equal(r.status, 502); assert.equal((await r.json()).code, 'upstream-timeout');
    mode = 'bad'; r = await p.get('/v1/products/a4'); assert.equal(r.status, 502); assert.equal((await r.json()).code, 'upstream-bad-json');
    assert.equal(p.up.seen.length, 4);
  } finally { p.stop(); }
});

test('daily limit, per-token limit and quota floor', async () => {
  let p = await start({ dailyLimit: 2 });
  try {
    assert.equal((await p.get('/v1/products/d1')).status, 200);
    assert.equal((await p.get('/v1/products/d2')).status, 200);
    const r = await p.get('/v1/products/d3'); assert.equal(r.status, 429); assert.equal((await r.json()).code, 'daily-limit');
  } finally { p.stop(); }
  p = await start({ perTokenPerMin: 1 });
  try {
    assert.equal((await p.get('/v1/products/t1')).status, 200);
    const r = await p.get('/v1/products/t2'); assert.equal(r.status, 429); assert.equal((await r.json()).code, 'client-rate');
  } finally { p.stop(); }
  p = await start({ quotaFloor: 950 });
  try {
    assert.equal((await p.get('/v1/products/q1')).status, 200); // learns 900 remaining
    const r = await p.get('/v1/products/q2'); assert.equal(r.status, 503); assert.equal((await r.json()).code, 'quota-floor');
    assert.equal(p.up.seen.length, 1);
  } finally { p.stop(); }
});

test('without a key the proxy refuses to call Tracce', async () => {
  const p = await start({ key: '', keyInjected: false });
  try {
    const r = await p.get('/v1/status');
    assert.equal(r.status, 503);
    assert.equal((await r.json()).code, 'not-configured');
    assert.equal(p.up.seen.length, 0);
  } finally { p.stop(); }
});

test('the iPhone app (capacitor://localhost) passes the preflight and reads the answer', async () => {
  const p = await start({ origins: ['capacitor://localhost'] });
  try {
    const pre = await fetch(p.url + '/v1/status', { method: 'OPTIONS', headers: { Origin: 'capacitor://localhost', 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' } });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('access-control-allow-origin'), 'capacitor://localhost');
    assert.match(pre.headers.get('access-control-allow-headers'), /authorization/i);
    const r = await p.get('/v1/status', { Origin: 'capacitor://localhost' });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('access-control-allow-origin'), 'capacitor://localhost');
    const other = await p.get('/v1/status', { Origin: 'https://otra.example' });
    assert.equal(other.status, 403);
  } finally { p.stop(); }
});

test('client apps: own access codes and an optional daily cap per app', async () => {
  // parsing: app:code pairs; bad entries are counted, never kept
  const pc = parseClients('taper:taper-code-1234, rinde:rinde-code-5678 ,nocolon, Taper:upper-case-app, taper:short, :empty-app-123');
  assert.deepEqual(pc.clients, [{ app: 'taper', token: 'taper-code-1234' }, { app: 'rinde', token: 'rinde-code-5678' }]);
  assert.equal(pc.bad.length, 4);
  assert.deepEqual(parseAppLimits('rinde:3, taper:1, bad, taper2:x'), { rinde: 3, taper: 1 });

  const p = await start({ clients: [{ app: 'taper', token: 'taper-code-1234' }], appDailyLimits: { taper: 1 } });
  const taper = (path) => p.get(path, { Authorization: 'Bearer taper-code-1234' });
  try {
    assert.equal((await taper('/v1/products?q=leche')).status, 200); // 1st upstream call for Táper
    assert.equal((await taper('/v1/products?q=leche')).headers.get('x-rinde-cache'), 'hit'); // cache hits are free
    const over = await taper('/v1/products?q=arroz');
    assert.equal(over.status, 429);
    assert.equal((await over.json()).code, 'app-daily-limit');
    // Rinde (RINDE_TOKENS) has no cap of its own here and keeps working
    assert.equal((await p.get('/v1/products?q=arroz')).status, 200);
    assert.equal(p.up.seen.length, 2);
    // the Táper code does not open anything else
    assert.equal((await taper('/v1/prices/batch')).status, 404);
  } finally { p.stop(); }
});

test('EAN check digit is checked before spending a query', () => {
  for (const e of ['8411700026139', '8410297112041', '96385074', '8480017316394']) assert.ok(eanOk(e), e);
  for (const e of ['8411700026138', '1234567', 'abc', '84117000261390000']) assert.equal(eanOk(e), false, e);
  assert.equal(checkRoute('/v1/products/by-ean/8411700026138', new URLSearchParams()).error[1], 'bad-ean');
  assert.equal(checkRoute('/v1/products/by-ean/8411700026138/prices', new URLSearchParams('postalCode=28001')).error[1], 'bad-ean');
  assert.equal(checkRoute('/v1/products/by-ean/8411700026139', new URLSearchParams()).path, '/v1/products/by-ean/8411700026139');
});

test('TAPER_TOKENS: Táper gets its own codes from a variable of its own (as Render generates them)', () => {
  const keys = ['RINDE_TOKENS', 'TAPER_TOKENS', 'CLIENT_TOKENS', 'APP_DAILY_LIMITS', 'DAILY_LIMIT'];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  try {
    // Render's generateValue gives 256-bit base64 values (with + / =)
    Object.assign(process.env, { RINDE_TOKENS: 'r1Zx+AbC/0123456789abcdefghijklmnopqrstuv=', TAPER_TOKENS: 'T4p3r+Xyz/0123456789abcdefghijklmnopqrstu=', CLIENT_TOKENS: 'otra:otra-app-code-1', APP_DAILY_LIMITS: 'rinde:15,taper:15', DAILY_LIMIT: '30' });
    const c = configFromEnv();
    assert.deepEqual(c.tokens, ['r1Zx+AbC/0123456789abcdefghijklmnopqrstuv=']);
    assert.deepEqual(c.clients, [{ app: 'otra', token: 'otra-app-code-1' }, { app: 'taper', token: 'T4p3r+Xyz/0123456789abcdefghijklmnopqrstu=' }]);
    assert.deepEqual(c.appDailyLimits, { rinde: 15, taper: 15 });
    assert.equal(c.dailyLimit, 30);
    process.env.TAPER_TOKENS = 'short';
    assert.equal(configFromEnv().badClients, 1);
  } finally { for (const k of keys) { if (saved[k] == null) delete process.env[k]; else process.env[k] = saved[k]; } }
});

test('render.yaml: free plan, the key typed only in Render, one generated code per app, 15/15/30', () => {
  const y = readFileSync(new URL('../../render.yaml', import.meta.url), 'utf8');
  const v = (k) => { const m = y.match(new RegExp(`- key: ${k}\\n\\s+(\\w+): ?(.*)`)); return m ? [m[1], m[2].replace(/^"|"$/g, '')] : null; };
  assert.match(y, /^\s+plan: free$/m);
  assert.doesNotMatch(y, /plan: (starter|standard|pro)/);
  assert.match(y, /^\s+rootDir: rinde-proxy$/m);
  assert.match(y, /^\s+branch: claude\/relaxed-davinci-sda0s3$/m);
  assert.deepEqual(v('TRACCE_API_KEY'), ['sync', 'false']);
  assert.deepEqual(v('RINDE_TOKENS'), ['generateValue', 'true']);
  assert.deepEqual(v('TAPER_TOKENS'), ['generateValue', 'true']);
  assert.deepEqual(v('DAILY_LIMIT'), ['value', '30']);
  assert.deepEqual(v('APP_DAILY_LIMITS'), ['value', 'rinde:15,taper:15']);
  assert.deepEqual(v('HOST'), ['value', '0.0.0.0']);
  assert.doesNotMatch(y, /trc_|X-Api-Key:/i);
});

test('the daily cap holds when a free server wakes up with empty counters (Tracce monthly counter)', async () => {
  let t = Date.parse('2026-12-03T10:00:00Z'); // day 3: at most 3 × 30 = 90 queries this month
  let remaining = 909;
  const p = await start({ dailyLimit: 30, quotaFloor: 100 }, (req, res) => ok(res, { data: [] }, { 'X-Quota-Limit': '1000', 'X-Quota-Remaining': String(remaining) }), { now: () => t });
  try {
    assert.equal((await p.get('/v1/products/w1')).status, 200); // learns: 91 used this month
    const r = await p.get('/v1/products/w2');
    assert.equal(r.status, 429);
    assert.equal((await r.json()).code, 'daily-limit');
    assert.equal(r.headers.get('retry-after'), String(14 * 3600)); // until midnight UTC
    assert.equal(p.up.seen.length, 1);
    // next month Tracce starts again from 1000: what it said in December no longer blocks
    t = Date.parse('2027-01-01T00:30:00Z'); remaining = 999;
    assert.equal((await p.get('/v1/products/w3')).status, 200);
    assert.equal(p.state.quotaRemaining, 999);
  } finally { p.stop(); }
});
