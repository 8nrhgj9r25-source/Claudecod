// The contract for client apps (docs/) stays in step with the server: every documented path is a route the
// server accepts, every route is documented, examples parse, and every error code exists in the server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { ROUTES, checkRoute } from '../server.mjs';

const dir = new URL('../docs/', import.meta.url);
const read = (f) => readFileSync(new URL(f, dir), 'utf8');
const oas = read('openapi.yaml');
const md = read('CONTRATO.md');
const server = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
const paths = [...oas.matchAll(/^ {2}(\/\S*):\s*$/gm)].map((m) => m[1]);
const SAMPLE = { postalCode: '28001', productId: 'dia-105429', ean: '8411700026139' };

test('documented paths are exactly the routes the server allows', () => {
  const v1 = paths.filter((p) => p.startsWith('/v1/'));
  assert.ok(paths.includes('/health'));
  for (const p of v1) {
    const real = p.replace(/\{(\w+)\}/g, (_, k) => SAMPLE[k]);
    const r = checkRoute(real, new URLSearchParams(real === '/v1/products' ? 'q=leche' : ''));
    assert.ok(r.path, `${p} → ${JSON.stringify(r.error)}`);
  }
  for (const [re] of ROUTES) assert.ok(v1.some((p) => re.test(p.replace(/\{(\w+)\}/g, (_, k) => SAMPLE[k]))), `route ${re} is not documented`);
});

test('examples exist, parse and are referenced', () => {
  const files = readdirSync(new URL('ejemplos/', dir)).filter((f) => f.endsWith('.json'));
  const refs = [...oas.matchAll(/externalValue: '\.\/ejemplos\/([^']+)'/g)].map((m) => m[1]);
  for (const f of refs) assert.ok(existsSync(new URL('ejemplos/' + f, dir)), f);
  for (const f of files) {
    JSON.parse(read('ejemplos/' + f));
    assert.ok(refs.includes(f) || md.includes(f), `${f} is not referenced`);
  }
  // anonymized: no real warehouse ids, trace ids or keys
  for (const f of files) assert.doesNotMatch(read('ejemplos/' + f), /traceId|X-Api-Key|trc_|"dia-\d*[1-9]\d*"(?=,?\s*"unitPrice")/, f);
});

test('every documented error code exists in the server and in the guide', () => {
  const errs = JSON.parse(read('ejemplos/errores.json'));
  for (const [code, e] of Object.entries(errs)) {
    assert.equal(e.body.code, code);
    assert.equal(e.body.status, e.http);
    if (/^[a-z-]+$/.test(code)) assert.ok(server.includes(`'${code}'`), `${code} not in server.mjs`);
    assert.ok(md.includes('`' + code + '`'), `${code} not explained in CONTRATO.md`);
  }
});
