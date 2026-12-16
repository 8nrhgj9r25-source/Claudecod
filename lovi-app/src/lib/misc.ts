export function uuid(): string {
  // randomUUID solo existe en contextos seguros (https o localhost); getRandomValues, siempre.
  const c = globalThis.crypto as Crypto & { randomUUID?: () => string };
  if (typeof c.randomUUID === 'function' && globalThis.isSecureContext !== false) return c.randomUUID();
  const b = new Uint8Array(16);
  c.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = (x: number) => (x * Math.PI) / 180;
  const h =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function roundKm(km: number) {
  if (km < 1) return 0;
  if (km < 50) return Math.round(km);
  return Math.round(km / 10) * 10;
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function classes(...xs: (string | false | null | undefined)[]) {
  return xs.filter(Boolean).join(' ');
}

const store = typeof window !== 'undefined' ? window.localStorage : null;

/** Borradores locales: sobreviven a recargas y fallos de red. */
export const drafts = {
  get<T>(key: string): T | null {
    try {
      const v = store?.getItem(`lovi-draft:${key}`);
      return v ? (JSON.parse(v) as T) : null;
    } catch {
      return null;
    }
  },
  set(key: string, value: unknown) {
    try {
      store?.setItem(`lovi-draft:${key}`, JSON.stringify(value));
    } catch {
      /* almacenamiento lleno o privado */
    }
  },
  clear(key: string) {
    try {
      store?.removeItem(`lovi-draft:${key}`);
    } catch {
      /* nada */
    }
  },
  clearAll() {
    if (!store) return;
    for (const k of Object.keys(store)) if (k.startsWith('lovi-draft:')) store.removeItem(k);
  },
};

export function vibrate(ms = 8) {
  try {
    if (store?.getItem('lovi-vibrate') === 'off') return;
    navigator.vibrate?.(ms);
  } catch {
    /* sin soporte */
  }
}
