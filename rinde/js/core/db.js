// Rinde — persistence.
// 1) IndexedDB on the device (always, works offline and in the installed iPhone app).
// 2) When the page runs inside a Claude viewer with the `db` capability, the same records are
//    mirrored to the viewer's private subtree (data/users/<id>/rinde/...) so they survive and follow
//    the person across devices. Newest record wins; deletions travel as tombstones.

export const COLLECTIONS = ['meta', 'purchases', 'pantry', 'list', 'plan', 'recipeState', 'events', 'challenges', 'prices', 'products', 'userRecipes', 'notices'];
const DB_NAME = 'rinde';
const DB_VERSION = 1;

let idb = null;
let memoryOnly = false;

export function openLocal() {
  return new Promise((resolve) => {
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (_) { memoryOnly = true; return resolve(null); }
    req.onupgradeneeded = () => {
      const d = req.result;
      for (const c of [...COLLECTIONS, 'tombstones']) if (!d.objectStoreNames.contains(c)) d.createObjectStore(c, { keyPath: 'id' });
    };
    req.onsuccess = () => { idb = req.result; resolve(idb); };
    req.onerror = () => { memoryOnly = true; resolve(null); };
    req.onblocked = () => { memoryOnly = true; resolve(null); };
  });
}
export const isMemoryOnly = () => memoryOnly || !idb;

function tx(store, mode = 'readonly') { return idb.transaction(store, mode).objectStore(store); }
const done = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

export async function loadLocal() {
  const out = {};
  for (const c of COLLECTIONS) out[c] = [];
  out.tombstones = [];
  if (!idb) return out;
  for (const c of [...COLLECTIONS, 'tombstones']) {
    try { out[c] = await done(tx(c).getAll()); } catch (_) { out[c] = []; }
  }
  return out;
}
export function localPut(coll, rec) {
  if (!idb) return;
  try { tx(coll, 'readwrite').put(rec); } catch (e) { console.warn('[rinde] local write failed', e); }
}
export function localDel(coll, id) {
  if (!idb) return;
  try {
    tx(coll, 'readwrite').delete(id);
    tx('tombstones', 'readwrite').put({ id: coll + '/' + id, at: Date.now() });
  } catch (e) { console.warn('[rinde] local delete failed', e); }
}
export async function localClearAll() {
  if (!idb) return;
  for (const c of [...COLLECTIONS, 'tombstones']) { try { await done(tx(c, 'readwrite').clear()); } catch (_) {} }
}

// ------------------------------------------------------------------ Claude viewer sync (optional)
let cloud = null; // { base, uid }
const chains = new Map();
const pending = new Map();
let cloudListeners = new Set();
let cloudState = 'off'; // off | connecting | on | error
export const cloudStatus = () => cloudState;
export function onCloudStatus(fn) { cloudListeners.add(fn); return () => cloudListeners.delete(fn); }
function setCloud(s) { cloudState = s; cloudListeners.forEach((f) => f(s)); }

export async function connectCloud() {
  const c = typeof window !== 'undefined' ? window.claude : null;
  if (!c || typeof c.use !== 'function') return null;
  setCloud('connecting');
  try {
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
    if (!db || !user) { setCloud('off'); return null; }
    const uid = await user.id();
    if (!uid) { setCloud('off'); return null; }
    cloud = { base: db.doc(`data/users/${uid}/rinde`), uid };
    return cloud;
  } catch (e) { console.warn('[rinde] cloud unavailable', e); setCloud('off'); return null; }
}

/** Read everything from the viewer's store. Returns null if it cannot be reached in ~10 s. */
export async function cloudLoadAll() {
  if (!cloud) return null;
  const out = {};
  const timeout = new Promise((r) => setTimeout(() => r('timeout'), 10000));
  const work = (async () => {
    for (const c of COLLECTIONS) {
      const snap = await cloud.base.collection(c).get();
      out[c] = snap.docs.filter((d) => d.exists).map((d) => ({ ...d.data(), id: d.id }));
    }
    return out;
  })();
  try {
    const r = await Promise.race([work, timeout]);
    if (r === 'timeout') { setCloud('error'); return null; }
    setCloud('on');
    return r;
  } catch (e) { console.warn('[rinde] cloud read failed', e); setCloud('error'); return null; }
}

const clean = (rec) => JSON.parse(JSON.stringify(rec));
async function write(key, fn) {
  const prev = chains.get(key) || Promise.resolve();
  const next = prev.catch(() => {}).then(fn).catch((e) => {
    const code = e && e.code;
    if (code === 'revoked' || code === 'not_granted' || code === 'capability_disabled') { cloud = null; setCloud('off'); }
    else if (code === 'quota_exceeded') { setCloud('error'); }
    else console.warn('[rinde] cloud write failed', code || e);
  });
  chains.set(key, next);
  return next;
}
export function cloudPut(coll, rec) {
  if (!cloud) return;
  const key = coll + '/' + rec.id;
  const had = pending.has(key);
  pending.set(key, rec);
  if (had) return; // a write is queued: it will pick up the newest version
  write(key, async () => {
    const latest = pending.get(key); pending.delete(key);
    if (!cloud || !latest) return;
    await cloud.base.collection(coll).doc(String(latest.id)).set(clean(latest));
  });
}
export function cloudDel(coll, id) {
  if (!cloud) return;
  const key = coll + '/' + id;
  pending.delete(key);
  write(key, async () => { if (cloud) await cloud.base.collection(coll).doc(String(id)).set({ _deleted: true, updatedAt: Date.now() }); });
}
export const cloudOn = () => !!cloud;
