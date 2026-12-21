// Rinde · Tracce proxy — a small server between the app and the Tracce B2B API.
//
// Why: the Tracce key must never reach the PWA, GitHub Pages or the iPhone app. The app talks to this
// proxy with its own access token; the proxy adds the key (from a server secret) and forwards only a
// short list of read-only routes, one request at a time, with global limits.
//
//  • routes: status, supermarkets, supermarkets of a postal code, product search, product, product by
//    EAN, current price (by id or EAN) — GET only, every parameter validated; nothing paid (batch,
//    statistics, price changes, exports) and no history
//  • access: Bearer token from RINDE_TOKENS (the Rinde app), TAPER_TOKENS (the Táper app) or
//    CLIENT_TOKENS (app:token pairs for any other app), and CORS only for ALLOWED_ORIGINS
//  • limits: one upstream request at a time, at least MIN_INTERVAL_MS apart; a daily cap for all
//    clients together and, optionally, one per app (APP_DAILY_LIMITS); a per-token cap per minute; a
//    small queue; stops when Tracce reports that the remaining monthly quota is at QUOTA_FLOOR or below,
//    or that this month has used more than DAILY_LIMIT × days so far (holds even if the server restarts)
//  • contract for client apps: docs/CONTRATO.md and docs/openapi.yaml
//  • errors: 429 from Tracce pauses everything until Retry-After (no retries, no loops); 401/403 and
//    upstream failures are answered once as problem+json
//  • cache: in memory only, short lifetimes; nothing is written to disk
//
// Node 18+, no dependencies. Deployment (Render, free plan): README.md and ../render.yaml.
import http from 'node:http';
import { timingSafeEqual, createHash } from 'node:crypto';

const env = (k, d) => (process.env[k] != null && process.env[k] !== '' ? process.env[k] : d);
const APP = /^[a-z][a-z0-9-]{1,23}$/;
const list = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);
/** "taper:code1,taper:code2" → [{ app, token }]; entries that do not fit are counted, never echoed */
export function parseClients(v) {
  const out = [], bad = [];
  for (const e of list(v)) {
    const i = e.indexOf(':');
    const app = i > 0 ? e.slice(0, i) : '', token = i > 0 ? e.slice(i + 1) : '';
    if (APP.test(app) && token.length >= 8 && token.length <= 200 && !/\s/.test(token)) out.push({ app, token }); else bad.push(app || '?');
  }
  return { clients: out, bad };
}
/** "rinde:20,taper:10" → { rinde: 20, taper: 10 } */
export function parseAppLimits(v) {
  const out = {};
  for (const e of list(v)) { const [app, n] = e.split(':'); if (APP.test(app || '') && /^\d{1,6}$/.test(n || '')) out[app] = +n; }
  return out;
}
export function configFromEnv() {
  // TAPER_TOKENS is CLIENT_TOKENS "taper:…" in a variable of its own, so a host can generate it
  const cl = parseClients([env('CLIENT_TOKENS', ''), ...list(env('TAPER_TOKENS', '')).map((t) => 'taper:' + t)].join(','));
  return {
    port: +env('PORT', 8787),
    host: env('HOST', '127.0.0.1'),
    base: env('TRACCE_BASE_URL', 'https://api-b2b.tracce.es'),
    key: env('TRACCE_API_KEY', ''),
    // only for trying it inside an environment whose network adds the key by itself
    keyInjected: env('TRACCE_KEY_INJECTED', '') === '1',
    tokens: list(env('RINDE_TOKENS', '')), // the Rinde app (same as CLIENT_TOKENS entries "rinde:…")
    clients: cl.clients, badClients: cl.bad.length,
    appDailyLimits: parseAppLimits(env('APP_DAILY_LIMITS', '')),
    origins: env('ALLOWED_ORIGINS', '').split(',').map((s) => s.trim()).filter(Boolean),
    minInterval: +env('MIN_INTERVAL_MS', 1200),
    dailyLimit: +env('DAILY_LIMIT', 300),
    perTokenPerMin: +env('PER_TOKEN_PER_MIN', 60),
    queueMax: +env('QUEUE_MAX', 10),
    quotaFloor: +env('QUOTA_FLOOR', 100),
    timeout: +env('TIMEOUT_MS', 8000),
  };
}

// ------------------------------------------------------------------ routes
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/i;
const EAN = /^\d{8,14}$/;
const CP = /^\d{5}$/;
const SLUG = /^[a-z0-9][a-z0-9.-]{0,63}$/;
/** GTIN check digit (EAN-8, EAN-13…): Tracce rejects a wrong one anyway, this saves the query */
export function eanOk(e) {
  if (!EAN.test(e)) return false;
  const d = [...e].map(Number), last = d.pop();
  const sum = d.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === last;
}
const CURSOR = /^[A-Za-z0-9_=+/-]{1,200}$/;
const q = {
  q: (v) => typeof v === 'string' && v.trim().length >= 2 && v.length <= 60 && !/[<>{}\\]/.test(v),
  supermarket: (v) => SLUG.test(v),
  category: (v) => SLUG.test(v),
  brand: (v) => SLUG.test(v),
  cursor: (v) => CURSOR.test(v),
  limit: (v) => /^\d{1,3}$/.test(v) && +v >= 1 && +v <= 50,
  postalCode: (v) => CP.test(v),
};
// [pattern, allowed query params, required query params, cache seconds]
export const ROUTES = [
  [/^\/v1\/status$/, [], [], 300],
  [/^\/v1\/supermarkets$/, [], [], 86400],
  [/^\/v1\/postal-codes\/(\d{5})\/supermarkets$/, [], [], 86400],
  [/^\/v1\/products$/, ['q', 'supermarket', 'category', 'brand', 'cursor', 'limit'], ['q'], 21600],
  [/^\/v1\/products\/by-ean\/(\d{8,14})$/, [], [], 86400],
  [/^\/v1\/products\/by-ean\/(\d{8,14})\/prices$/, ['postalCode'], [], 21600],
  [/^\/v1\/products\/([^/]+)\/prices$/, ['postalCode'], [], 21600],
  [/^\/v1\/products\/([^/]+)$/, [], [], 86400],
];
/** Check a request path and query. Returns { path, ttl } to forward, or { error } */
export function checkRoute(pathname, params) {
  const r = ROUTES.find(([re]) => re.test(pathname));
  if (!r) return { error: [404, 'route-not-allowed', 'Ruta no permitida'] };
  const [re, allowed, required, ttl] = r;
  const m = pathname.match(re);
  if (m[1] && (m[1] === 'by-ean' || !(ID.test(m[1]) || EAN.test(m[1]) || CP.test(m[1])))) return { error: [400, 'bad-id', 'Identificador no válido'] };
  if (pathname.includes('/by-ean/') && !eanOk(m[1])) return { error: [400, 'bad-ean', 'EAN no válido: revisa el dígito de control'] };
  const out = new URLSearchParams();
  for (const [k, v] of params) {
    if (!allowed.includes(k)) return { error: [400, 'param-not-allowed', `Parámetro no permitido: ${k}`] };
    if (!q[k](v)) return { error: [400, 'bad-param', `Valor no válido para ${k}`] };
    out.set(k, k === 'q' ? v.trim() : v);
  }
  for (const k of required) if (!out.has(k)) return { error: [400, 'missing-param', `Falta ${k}`] };
  out.sort();
  const qs = out.toString();
  return { path: pathname + (qs ? '?' + qs : ''), ttl };
}

// ------------------------------------------------------------------ the proxy
export function createProxy(cfg = configFromEnv(), { fetchImpl = globalThis.fetch, now = () => Date.now() } = {}) {
  const st = {
    last: 0, chain: Promise.resolve(), queued: 0, cooldownUntil: 0,
    day: '', dayCount: 0, quotaRemaining: null, quotaLimit: null, quotaMonth: '', quotaReset: null, upstreamCalls: 0,
    perToken: new Map(), cache: new Map(), appCount: new Map(),
  };
  const configured = () => !!(cfg.key || cfg.keyInjected);
  // every access code with the app it belongs to: RINDE_TOKENS are Rinde's, CLIENT_TOKENS say whose
  const access = [...(cfg.tokens || []).map((token) => ({ app: 'rinde', token })), ...(cfg.clients || [])]
    .map(({ app, token }) => ({ app, hash: createHash('sha256').update(token).digest() }));
  const tokenOk = (auth) => {
    const m = /^Bearer (.{8,200})$/.exec(auth || '');
    if (!m) return null;
    const got = createHash('sha256').update(m[1]).digest();
    let who = null;
    for (const a of access) if (timingSafeEqual(got, a.hash) && !who) who = { id: a.hash.toString('hex').slice(0, 12), app: a.app };
    return who;
  };
  const appLimit = (app) => (cfg.appDailyLimits && cfg.appDailyLimits[app] != null ? cfg.appDailyLimits[app] : null);
  const problem = (res, status, code, title, extra = {}, headers = {}) => {
    res.writeHead(status, { 'Content-Type': 'application/problem+json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
    res.end(JSON.stringify({ type: 'about:blank', status, code, title, ...extra }));
  };
  const cors = (req, res) => {
    const o = req.headers.origin;
    if (o && cfg.origins.includes(o)) {
      res.setHeader('Access-Control-Allow-Origin', o);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Expose-Headers', 'X-Rinde-Source, X-Rinde-Fetched-At, X-Rinde-Cache, X-Rinde-Quota-Remaining, Retry-After');
      res.setHeader('Access-Control-Max-Age', '600');
    }
    return !o || cfg.origins.includes(o);
  };
  const today = () => new Date(now()).toISOString().slice(0, 10);
  const untilMidnight = () => { const d = new Date(now()); return Math.max(60, Math.ceil((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - d) / 1000)); };
  // Tracce's monthly counter resets on day 1 (UTC): what it said last month no longer applies
  const quotaFresh = () => { if (st.quotaMonth && st.quotaMonth !== today().slice(0, 7)) { st.quotaRemaining = null; st.quotaLimit = null; st.quotaMonth = ''; } };
  // the daily counters live in memory and start again when a free server wakes up; Tracce's own monthly
  // counter does not, so this month may not have used more than DAILY_LIMIT for each day so far
  const overPace = () => st.quotaLimit != null && st.quotaRemaining != null &&
    st.quotaLimit - st.quotaRemaining >= cfg.dailyLimit * new Date(now()).getUTCDate();
  const rateToken = (id) => {
    const t = now(), list = (st.perToken.get(id) || []).filter((x) => t - x < 60000);
    if (list.length >= cfg.perTokenPerMin) { st.perToken.set(id, list); return false; }
    list.push(t); st.perToken.set(id, list); return true;
  };

  /** One upstream call, serialized and spaced. Resolves { status, headers, body } or throws */
  function upstream(path) {
    st.queued++;
    const run = st.chain.then(async () => {
      const wait = st.last + cfg.minInterval - now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      st.last = now();
      st.upstreamCalls++; st.dayCount++;
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), cfg.timeout);
      try {
        const headers = { Accept: 'application/json', 'User-Agent': 'rinde-proxy/1' };
        if (cfg.key) headers['X-Api-Key'] = cfg.key;
        const r = await fetchImpl(cfg.base + path, { headers, signal: ctl.signal, redirect: 'error' });
        const body = await r.text();
        return { status: r.status, headers: r.headers, body };
      } finally { clearTimeout(timer); st.last = now(); }
    });
    st.chain = run.catch(() => {}).finally(() => { st.queued--; });
    return run;
  }

  async function handle(req, res) {
    const url = new URL(req.url, 'http://local');
    if (!cors(req, res)) return problem(res, 403, 'origin-not-allowed', 'Origen no permitido');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    if (req.method !== 'GET') return problem(res, 405, 'method-not-allowed', 'Solo GET', {}, { Allow: 'GET, OPTIONS' });
    if (url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ ok: true, configured: configured(), queue: st.queued, cooldownUntil: st.cooldownUntil ? new Date(st.cooldownUntil).toISOString() : null, quotaRemaining: st.quotaRemaining, todayUpstream: st.day === today() ? st.dayCount : 0, dailyLimit: cfg.dailyLimit }));
    }
    const who = tokenOk(req.headers.authorization);
    if (!who) return problem(res, 401, 'unauthorized', 'Falta el token de acceso o no es válido', {}, { 'WWW-Authenticate': 'Bearer' });
    const chk = checkRoute(url.pathname, url.searchParams);
    if (chk.error) return problem(res, chk.error[0], chk.error[1], chk.error[2]);
    if (!configured()) return problem(res, 503, 'not-configured', 'El servidor no tiene configurada la clave de Tracce');

    const hit = st.cache.get(chk.path);
    if (hit && hit.until > now()) return send(res, hit, 'hit');
    if (hit) st.cache.delete(chk.path);

    if (!rateToken(who.id)) return problem(res, 429, 'client-rate', 'Demasiadas consultas seguidas; espera un minuto', {}, { 'Retry-After': '60' });
    if (st.cooldownUntil > now()) return problem(res, 429, 'cooldown', 'Tracce ha pedido esperar', {}, { 'Retry-After': String(Math.ceil((st.cooldownUntil - now()) / 1000)) });
    if (st.day !== today()) { st.day = today(); st.dayCount = 0; st.appCount.clear(); }
    quotaFresh();
    if (st.dayCount >= cfg.dailyLimit || overPace()) return problem(res, 429, 'daily-limit', 'Se ha alcanzado el límite diario del servidor', {}, { 'Retry-After': String(untilMidnight()) });
    const lim = appLimit(who.app);
    if (lim != null && (st.appCount.get(who.app) || 0) >= lim) return problem(res, 429, 'app-daily-limit', 'Esta app ha alcanzado su límite diario de consultas', {}, { 'Retry-After': String(untilMidnight()) });
    if (st.quotaRemaining != null && st.quotaRemaining <= cfg.quotaFloor) return problem(res, 503, 'quota-floor', 'Queda poca cuota mensual; consultas en pausa');
    if (st.queued >= cfg.queueMax) return problem(res, 503, 'busy', 'Servidor ocupado; prueba en unos segundos', {}, { 'Retry-After': '5' });

    let r;
    st.appCount.set(who.app, (st.appCount.get(who.app) || 0) + 1);
    try { r = await upstream(chk.path); }
    catch (e) { return problem(res, 502, e && e.name === 'AbortError' ? 'upstream-timeout' : 'upstream-unreachable', 'No se ha podido consultar Tracce'); }
    const rem = r.headers.get('x-quota-remaining'), lmt = r.headers.get('x-quota-limit');
    if (rem != null && /^\d+$/.test(rem)) { st.quotaRemaining = +rem; st.quotaMonth = today().slice(0, 7); }
    if (lmt != null && /^\d+$/.test(lmt)) st.quotaLimit = +lmt;
    if (r.headers.get('x-quota-reset')) st.quotaReset = r.headers.get('x-quota-reset');
    if (r.status === 429) {
      const ra = r.headers.get('retry-after');
      const secs = ra && /^\d+$/.test(ra) ? +ra : ra && !isNaN(Date.parse(ra)) ? Math.max(1, Math.ceil((Date.parse(ra) - now()) / 1000)) : 60;
      st.cooldownUntil = now() + Math.min(secs, 86400) * 1000;
      return problem(res, 429, upstreamCode(r.body) || 'upstream-rate', 'Tracce ha pedido esperar', {}, { 'Retry-After': String(Math.min(secs, 86400)) });
    }
    if (r.status === 401 || r.status === 403) return problem(res, 502, upstreamCode(r.body) || 'upstream-forbidden', 'Tracce no permite esta consulta con la clave del servidor', { upstreamStatus: r.status });
    if (r.status === 404) return problem(res, 404, 'not-found', 'No encontrado');
    if (r.status !== 200) return problem(res, 502, 'upstream-error', 'Tracce ha respondido con un error', { upstreamStatus: r.status });
    let json;
    try { json = JSON.parse(r.body); } catch (_) { return problem(res, 502, 'upstream-bad-json', 'Respuesta no válida de Tracce'); }
    const entry = { body: JSON.stringify(json), fetchedAt: new Date(now()).toISOString(), until: now() + chk.ttl * 1000 };
    if (st.cache.size > 500) st.cache.delete(st.cache.keys().next().value);
    st.cache.set(chk.path, entry);
    return send(res, entry, 'miss');
  }
  function send(res, entry, cache) {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
      'X-Rinde-Source': 'tracce-sandbox', 'X-Rinde-Fetched-At': entry.fetchedAt, 'X-Rinde-Cache': cache,
      ...(st.quotaRemaining != null ? { 'X-Rinde-Quota-Remaining': String(st.quotaRemaining) } : {}),
    });
    res.end(entry.body);
  }
  const server = http.createServer((req, res) => { handle(req, res).catch(() => { if (!res.headersSent) problem(res, 500, 'internal', 'Error interno'); else res.end(); }); });
  return { server, state: st, cfg };
}
function upstreamCode(body) { try { const j = JSON.parse(body); return typeof j.code === 'string' && /^[A-Za-z]{2,40}$/.test(j.code) ? j.code : null; } catch (_) { return null; } }

// ------------------------------------------------------------------ CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  const cfg = configFromEnv();
  if (!cfg.tokens.length && !cfg.clients.length) { console.error('Faltan códigos de acceso: RINDE_TOKENS (Rinde), TAPER_TOKENS (Táper) o CLIENT_TOKENS (app:código, separados por comas).'); process.exit(1); }
  if (cfg.badClients) console.warn(`Aviso: ${cfg.badClients} códigos de CLIENT_TOKENS o TAPER_TOKENS no son válidos (app:código, código de 8 a 200 caracteres sin espacios) y se ignoran.`);
  if (!cfg.key && !cfg.keyInjected) console.warn('Aviso: sin TRACCE_API_KEY; las consultas responderán 503 not-configured.');
  const { server } = createProxy(cfg);
  const apps = [...new Set([...(cfg.tokens.length ? ['rinde'] : []), ...cfg.clients.map((c) => c.app)])];
  const perApp = apps.map((a) => `${a}${cfg.appDailyLimits[a] != null ? ' ' + cfg.appDailyLimits[a] + '/día' : ''}`).join(', ');
  server.listen(cfg.port, cfg.host, () => console.log(`rinde-proxy en http://${cfg.host}:${cfg.port} · apps: ${perApp} · orígenes: ${cfg.origins.join(', ') || '(ninguno)'} · ${cfg.minInterval} ms entre consultas · ${cfg.dailyLimit}/día en total`));
}
