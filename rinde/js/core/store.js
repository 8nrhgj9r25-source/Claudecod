// Rinde — in-memory state with write-through persistence and change notifications.
import * as db from './db.js';
import { DEFAULT_STAPLES, DEFAULT_AISLES, recategorize, migrateAisles } from '../data/catalog.js';
import { today } from './util.js';
import { isCompanion } from '../mascot/art.js';

export const S = { ready: false, storage: 'local' };
for (const c of db.COLLECTIONS) S[c] = {};

let version = 0;
const subs = new Set();
let scheduled = false;
export const getVersion = () => version;
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
export function notify() {
  version++;
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(() => { scheduled = false; subs.forEach((f) => { try { f(version); } catch (e) { console.error(e); } }); });
}

const stamp = (rec) => ({ ...rec, updatedAt: Date.now() });
export function put(coll, rec) {
  const r = stamp(rec);
  S[coll][r.id] = r;
  db.localPut(coll, r);
  db.cloudPut(coll, r);
  notify();
  return r;
}
export function putMany(coll, recs) {
  for (const rec of recs) {
    const r = stamp(rec);
    S[coll][r.id] = r;
    db.localPut(coll, r);
    db.cloudPut(coll, r);
  }
  notify();
}
export function patch(coll, id, p) {
  const cur = S[coll][id];
  if (!cur) return null;
  return put(coll, { ...cur, ...p });
}
export function del(coll, id) {
  if (!S[coll][id]) return null;
  const old = S[coll][id];
  delete S[coll][id];
  db.localDel(coll, id);
  db.cloudDel(coll, id);
  notify();
  return old;
}
export const all = (coll) => Object.values(S[coll]);
export const get = (coll, id) => S[coll][id];

// ------------------------------------------------------------------ meta (profile, settings, mascot…)
export function defaultMeta() {
  return {
    id: 'main', schema: 1, onboarded: false, createdAt: Date.now(),
    profile: {
      name: '', gender: null, people: 2, budget: null, stores: [], diet: 'omnivora', diets: [], dislikes: [], avoidCustom: [], cuisines: [], cookTime: 'normal',
      goals: [], staples: DEFAULT_STAPLES.slice(),
      slots: { desayuno: false, media: false, comida: true, merienda: false, cena: true },
    },
    settings: {
      theme: 'system', aisles: DEFAULT_AISLES.slice(), minSaving: 2, travelCost: 0, sound: true,
      // optional online prices (Tracce through the person's own price server); the access code lives on the device only
      tracce: { enabled: false, endpoint: '', postalCode: '' },
      notifications: { enabled: true, frequency: 'normal', quietFrom: 22, quietTo: 8, types: { recetas: true, ahorro: true, aprovechar: true, menu: true, retos: true } },
    },
    mascot: { kind: null, visible: true, messages: true, animations: true, wear: [], decor: [] },
    game: { enabled: true },
    lastOpen: null, prevOpen: null, seedImported: false, dismissed: {}, listMode: 'aisle',
    // first-run flow (resumes where it was left) · account (only when a sign-in provider is connected) · plan
    onboarding: { step: 'welcome' }, account: null, plan: 'free', reacted: {},
    // list item → the Tracce product chosen in each chain (reviewed by the person; catalogue fields only, never prices)
    tracceLinks: {},
  };
}
export const meta = () => S.meta.main || defaultMeta();
export function setMeta(p) { return put('meta', { ...meta(), ...p, id: 'main' }); }
export function setProfile(p) { const m = meta(); return setMeta({ profile: { ...m.profile, ...p } }); }
export function setSettings(p) { const m = meta(); return setMeta({ settings: { ...m.settings, ...p } }); }
export function setMascot(p) { const m = meta(); return setMeta({ mascot: { ...m.mascot, ...p } }); }
export function setGame(p) { const m = meta(); return setMeta({ game: { ...m.game, ...p } }); }

// ------------------------------------------------------------------ boot
function absorb(data) {
  for (const c of db.COLLECTIONS) {
    S[c] = {};
    for (const r of data[c] || []) if (r && r.id != null && !r._deleted) S[c][r.id] = r;
  }
}
export async function init() {
  await db.openLocal();
  const local = await db.loadLocal();
  absorb(local);
  if (!S.meta.main) S.meta.main = defaultMeta();
  else S.meta.main = mergeDefaults(S.meta.main);
  S.storage = db.isMemoryOnly() ? 'memory' : 'local';
  const m = S.meta.main;
  const t = today();
  if (m.lastOpen !== t) { S.meta.main = { ...m, prevOpen: m.lastOpen, lastOpen: t }; db.localPut('meta', S.meta.main); }
  migrateSections();
  S.ready = true;
  notify();
  syncCloud(local);
}
function mergeDefaults(m) {
  const d = defaultMeta();
  return {
    ...d, ...m,
    profile: { ...d.profile, ...(m.profile || {}), slots: { ...d.profile.slots, ...((m.profile || {}).slots || {}) } },
    settings: { ...d.settings, ...(m.settings || {}), notifications: { ...d.settings.notifications, ...((m.settings || {}).notifications || {}), types: { ...d.settings.notifications.types, ...(((m.settings || {}).notifications || {}).types || {}) } } },
    mascot: migrateMascot({ ...d.mascot, ...(m.mascot || {}) }), game: { ...d.game, ...(m.game || {}) },
  };
}
// the first three companions (Oli, Monchi, Brote) were replaced by six new ones: people who had one chosen
// are asked once to pick their new companion; everything else they had (wearables, decor, levels) is kept
function migrateMascot(mc) {
  if (mc.kind && !isCompanion(mc.kind)) return { ...mc, legacyKind: mc.kind, kind: null, repick: true };
  return mc;
}

// The sections became 17 (Frutas, Verduras… Limpieza, Aseo personal): older records are re-filed once, by
// product name. A record keeps the section the user chose when it still exists; only a section that was split
// or removed is re-guessed. Changed records are stamped so that synced copies are updated too.
const OLD_SECTIONS = new Set(['fruta-verdura', 'despensa', 'dulces']);
const SPLIT_SECTIONS = new Set(['lacteos', 'panaderia', 'conservas']); // eggs, cereals and pulses used to live here
function migrateSections() {
  const m = S.meta.main;
  const first = !(m.sectionsV >= 2);
  const fix = (cat, name) => (OLD_SECTIONS.has(cat) || (first && SPLIT_SECTIONS.has(cat)) ? recategorize(name, cat) : cat);
  let n = 0;
  for (const p of Object.values(S.purchases)) {
    let ch = false;
    const lines = (p.lines || []).map((l) => { const c = fix(l.cat, l.name); if (c !== l.cat) { ch = true; return { ...l, cat: c }; } return l; });
    if (ch) { const r = stamp({ ...p, lines }); S.purchases[r.id] = r; db.localPut('purchases', r); n++; }
  }
  for (const coll of ['products', 'list', 'pantry', 'prices']) {
    for (const rec of Object.values(S[coll])) {
      if (!rec.cat || rec.catSet) continue;
      const c = fix(rec.cat, rec.name || '');
      if (c !== rec.cat) { const r = stamp({ ...rec, cat: c }); S[coll][r.id] = r; db.localPut(coll, r); n++; }
    }
  }
  if (first || n) {
    S.meta.main = stamp({ ...S.meta.main, sectionsV: 2, settings: { ...S.meta.main.settings, aisles: migrateAisles(S.meta.main.settings.aisles) } });
    db.localPut('meta', S.meta.main);
  }
}

/** Mirror with the Claude viewer's store when available: newest record wins, tombstones delete. */
async function syncCloud(local) {
  const c = await db.connectCloud();
  if (!c) return;
  const remote = await db.cloudLoadAll();
  if (!remote) return;
  const localTomb = new Map((local.tombstones || []).map((t) => [t.id, t.at]));
  let changed = false;
  for (const coll of db.COLLECTIONS) {
    const rmap = new Map((remote[coll] || []).map((r) => [String(r.id), r]));
    // remote → local
    for (const [id, r] of rmap) {
      const l = S[coll][id];
      const tomb = localTomb.get(coll + '/' + id);
      if (r._deleted) { if (l && (l.updatedAt || 0) <= (r.updatedAt || 0)) { delete S[coll][id]; db.localDel(coll, id); changed = true; } continue; }
      if (tomb && tomb >= (r.updatedAt || 0)) { db.cloudDel(coll, id); continue; }
      if (!l || (r.updatedAt || 0) > (l.updatedAt || 0)) { S[coll][id] = r; db.localPut(coll, r); changed = true; }
    }
    // local → remote
    for (const [id, l] of Object.entries(S[coll])) {
      const r = rmap.get(String(id));
      if (!r || (!r._deleted && (l.updatedAt || 0) > (r.updatedAt || 0))) db.cloudPut(coll, l);
    }
  }
  if (S.meta.main) { S.meta.main = mergeDefaults(S.meta.main); migrateSections(); }
  S.storage = 'cloud';
  if (changed) notify(); else notify();
}

// ------------------------------------------------------------------ backup
export function exportData() {
  const out = { app: 'rinde', schema: 1, exportedAt: new Date().toISOString(), data: {} };
  for (const c of db.COLLECTIONS) out.data[c] = Object.values(S[c]);
  return out;
}
export async function importData(json) {
  if (!json || json.app !== 'rinde' || !json.data) throw new Error('El archivo no es una copia de Rinde.');
  await resetAll(false);
  for (const c of db.COLLECTIONS) putMany(c, (json.data[c] || []).filter((r) => r && r.id != null));
  if (!S.meta.main) S.meta.main = defaultMeta();
  S.meta.main = mergeDefaults(S.meta.main);
  migrateSections();
  notify();
}
export async function resetAll(keepNothing = true) {
  for (const c of db.COLLECTIONS) for (const id of Object.keys(S[c])) db.cloudDel(c, id);
  await db.localClearAll();
  for (const c of db.COLLECTIONS) S[c] = {};
  if (keepNothing) { S.meta.main = defaultMeta(); db.localPut('meta', S.meta.main); }
  notify();
}
