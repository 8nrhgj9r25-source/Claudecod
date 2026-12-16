// Datos de partida del modo demo: dos perfiles ficticios (Mar y Leo), sin ningún dato real.
import { addDays, dayKey, zonedToIso } from '../../lib/time';
import type { Level, Need, NoteDoc } from '../types';
import { emptyDb, type DemoDB } from './store';

export const DEMO_MAR = '6f1a3c0e-8a52-4c4e-9a43-2d1f0b7c9e11';
export const DEMO_LEO = '0b7e9d24-3c6f-4a8e-b1d2-5e9f7a6c4d22';
const SPACE = '3d2c1b0a-9f8e-4d7c-8b6a-5f4e3d2c1b33';
const TZ = 'Europe/Madrid';

let n = 0;
const id = (_kind: string) => {
  n += 1;
  return `5eed0000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;
};

export function seedCouple(now = new Date()): DemoDB {
  n = 0;
  const db = emptyDb('pareja');
  const created = new Date(now.getTime() - 40 * 86400e3).toISOString();
  const today = dayKey(now, TZ);

  db.users.push({ id: DEMO_MAR, email: 'mar@demo.lovi', createdAt: created }, { id: DEMO_LEO, email: 'leo@demo.lovi', createdAt: created });
  db.profiles[DEMO_MAR] = { id: DEMO_MAR, displayName: 'Mar', avatarSeed: 120347, avatarPath: null, onboardedAt: created, tipsSeenAt: null };
  db.profiles[DEMO_LEO] = { id: DEMO_LEO, displayName: 'Leo', avatarSeed: 452188, avatarPath: null, onboardedAt: created, tipsSeenAt: null };
  db.spaces.push({
    id: SPACE,
    createdBy: DEMO_MAR,
    status: 'open',
    closedReason: null,
    closedAt: null,
    timezone: TZ,
    relationshipStart: '2023-04-22',
    nextMeetingAt: zonedToIso(addDays(today, 3), '19:30', TZ),
    featuredNoteId: null,
    createdAt: created,
  });
  db.members.push(
    { spaceId: SPACE, userId: DEMO_MAR, joinedAt: created, leftAt: null, thought: null, thoughtAt: null },
    { spaceId: SPACE, userId: DEMO_LEO, joinedAt: created, leftAt: null, thought: null, thoughtAt: null },
  );
  for (const u of [DEMO_MAR, DEMO_LEO]) {
    db.settings[u] = { widgets: ['tiempo', 'encuentro', 'nota'], cityName: null, cityCountry: null, cityLat: null, cityLon: null, shareCity: false };
  }

  // Historial de los últimos días (hoy empieza sin estados).
  const plan: [number, string, string, Level, Need | null][] = [
    [-5, DEMO_MAR, '09:12', 3, null],
    [-5, DEMO_LEO, '21:40', 4, 'rato'],
    [-4, DEMO_LEO, '08:05', 2, 'escucha'],
    [-4, DEMO_MAR, '13:30', 4, null],
    [-4, DEMO_LEO, '19:55', 3, null],
    [-3, DEMO_MAR, '10:20', 5, null],
    [-2, DEMO_MAR, '08:47', 2, 'abrazo'],
    [-2, DEMO_LEO, '12:15', 4, null],
    [-2, DEMO_MAR, '22:02', 4, null],
    [-1, DEMO_LEO, '09:31', 3, 'rato'],
    [-1, DEMO_MAR, '18:44', 4, null],
  ];
  for (const [d, author, hm, level, need] of plan) {
    const createdAt = zonedToIso(addDays(today, d), hm, TZ);
    db.moods.push({ id: id('m'), spaceId: SPACE, authorId: author, level, need, clientId: id('c'), createdAt });
  }
  const hug = db.moods.find((m) => m.need === 'abrazo')!;
  db.gestures.push({ id: id('g'), moodId: hug.id, fromUser: DEMO_LEO, toUser: DEMO_MAR, kind: 'abrazo', createdAt: new Date(new Date(hug.createdAt).getTime() + 25 * 60e3).toISOString() });

  const noteA: NoteDoc = [
    { t: 'h', c: [{ x: 'Plan del finde' }] },
    { t: 'ul', items: [[{ x: 'Mercado el sábado temprano' }], [{ x: 'Probar la receta de ' }, { x: 'arroz meloso', b: true }], [{ x: 'Paseo largo sin móviles' }]] },
  ];
  const noteB: NoteDoc = [{ t: 'p', c: [{ x: 'Gracias por esperarme ayer con la cena. ' }, { x: 'Me alegraste el día.', i: true }] }];
  const t1 = zonedToIso(addDays(today, -2), '20:10', TZ);
  const t2 = zonedToIso(addDays(today, -1), '07:50', TZ);
  const n1 = { id: id('n'), spaceId: SPACE, authorId: DEMO_MAR, color: 'melocoton' as const, doc: noteA, createdAt: t1, updatedAt: t1 };
  const n2 = { id: id('n'), spaceId: SPACE, authorId: DEMO_LEO, color: 'lavanda' as const, doc: noteB, createdAt: t2, updatedAt: t2 };
  db.notes.push(n1, n2);
  db.spaces[0].featuredNoteId = n1.id;
  return db;
}
