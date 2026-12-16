// Utilidades de fecha. Los instantes viajan en UTC (ISO); el «día» se calcula en la zona de la pareja.

const dayFmtCache = new Map<string, Intl.DateTimeFormat>();
const timeFmtCache = new Map<string, Intl.DateTimeFormat>();

function dayFmt(tz: string) {
  let f = dayFmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
    dayFmtCache.set(tz, f);
  }
  return f;
}

export function localTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';
  } catch {
    return 'Europe/Madrid';
  }
}

export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Clave de día 'AAAA-MM-DD' de un instante en una zona horaria. */
export function dayKey(at: Date | string | number, tz: string): string {
  const d = at instanceof Date ? at : new Date(at);
  return dayFmt(tz).format(d);
}

export function timeHM(at: Date | string, tz: string): string {
  const d = at instanceof Date ? at : new Date(at);
  let f = timeFmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('es-ES', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false });
    timeFmtCache.set(tz, f);
  }
  return f.format(d);
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

export function daysBetween(fromKey: string, toKey: string): number {
  const a = Date.UTC(+fromKey.slice(0, 4), +fromKey.slice(5, 7) - 1, +fromKey.slice(8, 10));
  const b = Date.UTC(+toKey.slice(0, 4), +toKey.slice(5, 7) - 1, +toKey.slice(8, 10));
  return Math.round((b - a) / 86400000);
}

const longDay = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const longDayYear = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortDay = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function keyToUtcDate(key: string) {
  return new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10), 12));
}

/** «Hoy», «Ayer» o «lunes, 14 de diciembre». */
export function dayLabel(key: string, todayKey: string): string {
  const diff = daysBetween(key, todayKey);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Ayer';
  const s = diff < 300 ? longDay.format(keyToUtcDate(key)) : longDayYear.format(keyToUtcDate(key));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function shortDate(key: string): string {
  return shortDay.format(keyToUtcDate(key)).replace('.', '');
}

export function longDate(key: string): string {
  return longDayYear.format(keyToUtcDate(key));
}

export function durationParts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(total / 86400),
    h: Math.floor((total % 86400) / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** Convierte 'AAAA-MM-DD' + 'HH:MM' en la zona indicada a instante ISO (UTC). */
export function zonedToIso(key: string, hm: string, tz: string): string {
  const [y, mo, d] = key.split('-').map(Number);
  const [h, mi] = hm.split(':').map(Number);
  // Primera aproximación tratando la hora como UTC y corrigiendo por el desfase de la zona.
  let guess = Date.UTC(y, mo - 1, d, h, mi);
  for (let i = 0; i < 2; i++) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date(guess));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'));
    const want = Date.UTC(y, mo - 1, d, h, mi);
    guess += want - asUtc;
  }
  return new Date(guess).toISOString();
}
