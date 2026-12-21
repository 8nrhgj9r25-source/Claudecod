// Rinde — client for the optional Tracce price source, through Rinde's own price server (rinde-proxy/).
// The app never talks to Tracce directly and never holds a Tracce key: it calls the server the person
// configured, with a personal access code. Off by default; everything else in Rinde works without it.
//
//  • one request at a time per URL, a timeout, no automatic retries, no background sync
//  • answers are kept in memory for this session only (no persistent cache until Tracce's terms allow it)
//  • errors come back as TracceError with a stable code (see ERROR_TEXT in js/domain/tracce.js)
import { readStatus, toOffer, errorCode } from '../domain/tracce.js';

export class TracceError extends Error {
  constructor(code, info = {}) { super(code); this.name = 'TracceError'; this.code = code; Object.assign(this, info); }
}
export const validPostalCode = (cp) => /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(String(cp || ''));
export const validEndpoint = (u) => { try { const x = new URL(u); return x.protocol === 'https:' || x.hostname === 'localhost' || x.hostname === '127.0.0.1'; } catch (_) { return false; } };

const TTL = { status: 300, chains: 86400, search: 21600, prices: 21600 };

/**
 * createClient({ endpoint, token, fetchImpl?, timeoutMs?, now?, online? })
 * → { status, chainsFor, search, prices, pricesByEan, offerFor, health, wake, usage }
 */
export function createClient({ endpoint, token, fetchImpl, timeoutMs = 10000, now = () => Date.now(), online } = {}) {
  const base = String(endpoint || '').replace(/\/+$/, '');
  const doFetch = fetchImpl || ((...a) => globalThis.fetch(...a));
  const isOnline = online || (() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  const cache = new Map();
  const inflight = new Map();
  const usage = { requests: 0, upstream: 0, fromMemory: 0, quotaRemaining: null };
  let awake = false;

  async function get(path, params = {}, ttl = 0, { auth = true, wait = timeoutMs } = {}) {
    if (!base || !validEndpoint(base)) throw new TracceError('not-configured');
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '')).toString();
    const url = base + path + (qs ? '?' + qs : '');
    const hit = cache.get(url);
    if (hit && hit.until > now()) { usage.fromMemory++; return hit.value; }
    if (inflight.has(url)) return inflight.get(url);
    if (!isOnline()) throw new TracceError('offline');
    const run = (async () => {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctl ? setTimeout(() => ctl.abort(), wait) : null;
      let r;
      try {
        r = await doFetch(url, { method: 'GET', headers: { Accept: 'application/json', ...(auth && token ? { Authorization: 'Bearer ' + token } : {}) }, credentials: 'omit', cache: 'no-store', signal: ctl ? ctl.signal : undefined });
      } catch (e) {
        throw new TracceError(e && e.name === 'AbortError' ? 'timeout' : isOnline() ? 'unreachable' : 'offline');
      } finally { if (timer) clearTimeout(timer); }
      usage.requests++;
      const h = (k) => (r.headers && r.headers.get ? r.headers.get(k) : null);
      const q = h('X-Rinde-Quota-Remaining');
      if (q != null && q !== '' && !Number.isNaN(+q)) usage.quotaRemaining = +q;
      if (h('X-Rinde-Cache') === 'miss') usage.upstream++;
      let body = null;
      try { body = await r.json(); } catch (_) { if (r.ok) throw new TracceError('bad-response'); }
      if (!r.ok) throw new TracceError(errorCode(r.status, body), { status: r.status, retryAfter: +h('Retry-After') || null });
      const fetchedAt = Date.parse(h('X-Rinde-Fetched-At') || '') || now();
      const value = { body, fetchedAt };
      if (ttl) cache.set(url, { until: now() + ttl * 1000, value });
      return value;
    })();
    inflight.set(url, run);
    try { return await run; } finally { inflight.delete(url); }
  }
  const needCp = (cp) => { if (!validPostalCode(cp)) throw new TracceError('bad-request', { field: 'postalCode' }); };

  return {
    usage,
    /** the server answers and says whether it has a Tracce key; no quota used */
    health: () => get('/health', {}, 0, { auth: false }).then((r) => r.body),
    /** a free server can be asleep: the first call of a session waits up to a minute for it (no quota used) */
    wake: async () => {
      if (awake) return true;
      const r = await get('/health', {}, 0, { auth: false, wait: 60000 });
      if (!r.body || !r.body.ok) throw new TracceError('upstream');
      awake = true;
      return true;
    },
    get awake() { return awake; },
    /** chains and how current their data is (does not use Tracce quota) */
    status: () => get('/v1/status', {}, TTL.status).then((r) => ({ ...readStatus(r.body), fetchedAt: r.fetchedAt })),
    /** chains that deliver to a postal code, with their warehouse */
    chainsFor: (cp) => { needCp(cp); return get(`/v1/postal-codes/${cp}/supermarkets`, {}, TTL.chains).then((r) => (r.body && r.body.data) || []); },
    /** catalogue search: one request; results are products of every chain unless one is given */
    search: (q, { supermarket, limit = 20 } = {}) => {
      const t = String(q || '').trim();
      if (t.length < 2 || t.length > 60) throw new TracceError('bad-request', { field: 'q' });
      return get('/v1/products', { q: t, supermarket, limit: Math.min(50, Math.max(1, limit)) }, TTL.search).then((r) => ({ items: (r.body && r.body.data) || [], fetchedAt: r.fetchedAt }));
    },
    prices: (id, cp) => { needCp(cp); return get(`/v1/products/${encodeURIComponent(id)}/prices`, { postalCode: cp }, TTL.prices); },
    pricesByEan: (ean, cp) => { needCp(cp); if (!/^\d{8}(\d{5})?$/.test(String(ean))) throw new TracceError('bad-request', { field: 'ean' }); return get(`/v1/products/by-ean/${ean}/prices`, { postalCode: cp }, TTL.prices); },
    /** a product's price where the person lives, as a basket offer (null when there is no price) */
    offerFor: async (product, cp) => { const r = await (async () => { try { return await get(`/v1/products/${encodeURIComponent(product.id)}/prices`, { postalCode: cp }, TTL.prices); } catch (e) { if (e.code === 'not-found') return null; throw e; } })(); return r ? toOffer(product, r.body, { fetchedAt: r.fetchedAt }) : null; },
  };
}

// ------------------------------------------------------------------ the app's session (one client per config)
const TOKEN_KEY = 'rinde.tracce.token';
/** The access code stays on this device: not in the synced profile, not in exported copies. */
export function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (_) { return ''; } }
export function setToken(v) { try { if (v) localStorage.setItem(TOKEN_KEY, v); else localStorage.removeItem(TOKEN_KEY); } catch (_) { /* private mode: kept for this session only */ memToken = v; } }
let memToken = '';
let current = { sig: '', client: null };
export const session = { status: null, lastComparison: null };
export function clientFor(cfg) {
  const token = getToken() || memToken;
  const sig = [cfg && cfg.endpoint, token].join('|');
  if (current.sig !== sig) current = { sig, client: createClient({ endpoint: cfg && cfg.endpoint, token }) };
  return current.client;
}
export const isOn = (cfg) => !!(cfg && cfg.enabled && validEndpoint(cfg.endpoint) && validPostalCode(cfg.postalCode));
