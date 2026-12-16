// Almacén del modo demo: vive solo en este navegador (localStorage + IndexedDB).
// Varias pestañas comparten los datos y se avisan con BroadcastChannel, como dos móviles.
import type {
  AlertNeed,
  Answer,
  Gesture,
  Memory,
  MoodEntry,
  Note,
  Notice,
  NoticeKind,
  RealtimeTable,
  Settings,
} from '../types';

export const DB_KEY = 'lovi-demo-v1';
export const UID_KEY = 'lovi-demo-uid';
export const OFFLINE_KEY = 'lovi-demo-offline';
export const CHANNEL = 'lovi-demo';

export interface DUser {
  id: string;
  email: string | null;
  createdAt: string;
}
export interface DProfile {
  id: string;
  displayName: string;
  avatarSeed: number;
  avatarPath: string | null;
  onboardedAt: string | null;
  tipsSeenAt: string | null;
}
export interface DSpace {
  id: string;
  createdBy: string;
  status: 'open' | 'closed';
  closedReason: 'unlinked' | 'archived' | null;
  closedAt: string | null;
  timezone: string;
  relationshipStart: string | null;
  nextMeetingAt: string | null;
  featuredNoteId: string | null;
  createdAt: string;
}
export interface DMember {
  spaceId: string;
  userId: string;
  joinedAt: string;
  leftAt: string | null;
  thought: string | null;
  thoughtAt: string | null;
}
export interface DInvite {
  id: string;
  spaceId: string;
  createdBy: string;
  tokenHash: string;
  codeHash: string;
  linkExpiresAt: string;
  codeExpiresAt: string;
  status: 'pending' | 'accepted' | 'revoked';
  acceptedBy: string | null;
  createdAt: string;
}
export interface DAlert {
  id: string;
  spaceId: string;
  authorId: string;
  need: AlertNeed;
  clientId: string;
  createdAt: string;
  acknowledgedBy: string | null;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
}
export interface DActivity {
  id: string;
  spaceId: string;
  promptId: string;
  day: string | null;
  slot: 'conversacion' | 'juego' | null;
  startedBy: string | null;
  createdAt: string;
  completedAt: string | null;
}
export interface DAnswer extends Answer {
  activityId: string;
  spaceId: string;
}
export interface DNotice extends Notice {
  spaceId: string;
  userId: string;
}
export interface DFile {
  bucket: 'lovi-privado' | 'avatares';
  path: string;
  owner: string;
  createdAt: string;
}

export interface DemoDB {
  v: 1;
  seededAs: 'pareja' | 'vacio';
  users: DUser[];
  profiles: Record<string, DProfile>;
  spaces: DSpace[];
  members: DMember[];
  invites: DInvite[];
  attempts: { userId: string; succeeded: boolean; at: string }[];
  moods: MoodEntry[];
  gestures: Gesture[];
  alerts: DAlert[];
  topicPrefs: { userId: string; topic: string; enabled: boolean }[];
  settings: Record<string, Settings>;
  activities: DActivity[];
  answers: DAnswer[];
  notes: Note[];
  memories: Memory[];
  notices: DNotice[];
  files: DFile[];
}

export function emptyDb(seededAs: DemoDB['seededAs'] = 'vacio'): DemoDB {
  return {
    v: 1,
    seededAs,
    users: [],
    profiles: {},
    spaces: [],
    members: [],
    invites: [],
    attempts: [],
    moods: [],
    gestures: [],
    alerts: [],
    topicPrefs: [],
    settings: {},
    activities: [],
    answers: [],
    notes: [],
    memories: [],
    notices: [],
    files: [],
  };
}

export function loadDb(): DemoDB | null {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return null;
    const db = JSON.parse(raw) as DemoDB;
    return db && db.v === 1 ? db : null;
  } catch {
    return null;
  }
}

export function saveDb(db: DemoDB) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    throw new Error('storage_full');
  }
}

/** Serializa las transacciones entre pestañas cuando el navegador lo permite. */
export async function withLock<T>(fn: () => T | Promise<T>): Promise<T> {
  const locks = (typeof navigator !== 'undefined' ? (navigator as Navigator & { locks?: LockManager }).locks : undefined);
  if (locks?.request) return locks.request('lovi-demo-db', async () => fn()) as Promise<T>;
  return fn();
}

// ───────── Eventos entre pestañas (sin contenido: solo qué tabla cambió) ─────────
export interface DemoEvent {
  table: RealtimeTable;
  kind?: NoticeKind;
  spaceIds: string[];
  userIds: string[];
}

let channel: BroadcastChannel | null = null;
const localListeners = new Set<(e: DemoEvent) => void>();

function getChannel() {
  if (channel || typeof BroadcastChannel === 'undefined') return channel;
  channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (m) => localListeners.forEach((l) => l(m.data as DemoEvent));
  return channel;
}

export function emit(events: DemoEvent[]) {
  if (!events.length) return;
  const ch = getChannel();
  for (const e of events) {
    ch?.postMessage(e);
    // La propia pestaña también se entera (otra vista abierta en la misma pestaña).
    queueMicrotask(() => localListeners.forEach((l) => l(e)));
  }
}

export function listen(fn: (e: DemoEvent) => void) {
  getChannel();
  localListeners.add(fn);
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === DB_KEY && !channel) fn({ table: 'notifications', spaceIds: [], userIds: [] });
  };
  window.addEventListener('storage', onStorage);
  return () => {
    localListeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

// ───────── Archivos (IndexedDB, con respaldo en memoria) ─────────
const memFiles = new Map<string, Blob>();
let idbPromise: Promise<IDBDatabase | null> | null = null;

function idb(): Promise<IDBDatabase | null> {
  if (idbPromise) return idbPromise;
  idbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    try {
      const req = indexedDB.open('lovi-demo-files', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('files');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

export async function putFile(key: string, blob: Blob) {
  const db = await idb();
  if (!db) {
    memFiles.set(key, blob);
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getFile(key: string): Promise<Blob | null> {
  const db = await idb();
  if (!db) return memFiles.get(key) ?? null;
  return new Promise((resolve) => {
    const tx = db.transaction('files', 'readonly');
    const req = tx.objectStore('files').get(key);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => resolve(null);
  });
}

export async function clearFiles() {
  memFiles.clear();
  const db = await idb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

// ───────── Hash para invitaciones del modo demo ─────────
export async function sha256Hex(s: string): Promise<string> {
  const subtle = typeof crypto !== 'undefined' ? crypto.subtle : undefined;
  if (subtle) {
    const buf = await subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Contexto no seguro (p. ej. IP local por http): hash no criptográfico, solo para la demo.
  let h1 = 0xdeadbeef ^ s.length;
  let h2 = 0x41c6ce57 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}
