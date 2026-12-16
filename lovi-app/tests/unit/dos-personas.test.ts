// Historias de dos personas contra el modo demo (mismas reglas que el servidor: ver tests/sql).
// Cada prueba parte de la pareja ficticia Mar y Leo, o de cuentas ficticias nuevas.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DemoApi } from '../../src/data/demo/DemoApi';
import { DB_KEY } from '../../src/data/demo/store';
import { DEMO_LEO, DEMO_MAR } from '../../src/data/demo/seed';

let api: DemoApi;
const as = (uid: string) => api.signInAs(uid);
const code = (p: Promise<unknown>) => p.then(() => 'ok', (e: { code?: string }) => e.code ?? String(e));

function patchDb(fn: (db: Record<string, any>) => void) {
  const db = JSON.parse(localStorage.getItem(DB_KEY)!);
  fn(db);
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

async function newAccount(email: string, name: string) {
  await api.sendMagicLink(email);
  await api.ensureAccount('Europe/Madrid');
  await api.updateProfile({ displayName: name, onboarded: true });
  return (await api.currentUserId())!;
}

beforeAll(() => {
  // En Node no hace falta avisar a otras pestañas ni crear URL de blobs reales.
  vi.stubGlobal('BroadcastChannel', undefined);
  URL.createObjectURL = () => 'blob:prueba';
  URL.revokeObjectURL = () => {};
});

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  api = new DemoApi();
  api.latency = [0, 0];
  await api.resetDemo('pareja');
});

describe('Estado de ánimo y gestos', () => {
  it('lo compartido llega a la pareja; cada envío crea una entrada nueva', async () => {
    await as(DEMO_MAR);
    const a = await api.shareMood({ level: 2, need: 'escucha', clientId: 'c1' });
    const again = await api.shareMood({ level: 2, need: 'escucha', clientId: 'c1' });
    expect(again.id).toBe(a.id); // reintento idempotente
    const b = await api.shareMood({ level: 4, need: null, clientId: 'c2' });
    expect(b.id).not.toBe(a.id);

    await as(DEMO_LEO);
    const moods = await api.listMoods(null, 5);
    expect(moods[0]).toMatchObject({ id: b.id, authorId: DEMO_MAR, level: 4 });
    expect(moods[1]).toMatchObject({ id: a.id, need: 'escucha' });
  });

  it('el gesto se envía una sola vez por registro y solo a la otra persona', async () => {
    await as(DEMO_MAR);
    const m = await api.shareMood({ level: 1, need: 'abrazo', clientId: 'x' });
    expect(await code(api.sendGesture(m.id))).toBe('own_mood');
    const plain = await api.shareMood({ level: 3, need: null, clientId: 'y' });

    await as(DEMO_LEO);
    const g1 = await api.sendGesture(m.id);
    const g2 = await api.sendGesture(m.id);
    expect(g2.id).toBe(g1.id);
    expect(g1).toMatchObject({ kind: 'abrazo', fromUser: DEMO_LEO, toUser: DEMO_MAR });
    expect(await code(api.sendGesture(plain.id))).toBe('no_need');

    await as(DEMO_MAR);
    const gestures = (await api.listGestures(new Date(0).toISOString())).filter((g) => g.moodId === m.id);
    expect(gestures).toHaveLength(1);
    const notices = await api.listNotices();
    expect(notices.filter((n) => n.kind === 'gesture' && n.refId === g1.id)).toHaveLength(1);
  });
});

describe('Alerta de enfado', () => {
  it('una activa por autor, «Te he leído» una vez y solo quien la creó la cierra', async () => {
    await as(DEMO_MAR);
    const a = await api.raiseAlert({ need: 'rato', clientId: 'a1' });
    const dup = await api.raiseAlert({ need: 'hablar', clientId: 'a2' });
    expect(dup.id).toBe(a.id);
    expect(await code(api.ackAlert(a.id))).toBe('own_alert');

    await as(DEMO_LEO);
    const mine = await api.raiseAlert({ need: 'saber', clientId: 'b1' }); // las dos pueden coexistir
    expect((await api.listActiveAlerts()).map((x) => x.id).sort()).toEqual([a.id, mine.id].sort());
    await api.ackAlert(a.id);
    await api.ackAlert(a.id);
    expect(await code(api.resolveAlert(a.id))).toBe('not_found');

    await as(DEMO_MAR);
    expect((await api.listNotices()).filter((n) => n.kind === 'alert_ack')).toHaveLength(1);
    const before = await api.listMoods(null, 50);
    await api.resolveAlert(a.id);
    expect((await api.listActiveAlerts()).map((x) => x.id)).toEqual([mine.id]);
    expect(await api.listMoods(null, 50)).toEqual(before); // no toca el medidor
    const next = await api.raiseAlert({ need: 'saber', clientId: 'a3' });
    expect(next.id).not.toBe(a.id); // cerrada la anterior, se puede abrir otra
  });
});

describe('Preguntas: privadas hasta que respondan las dos personas', () => {
  it('ni la respuesta ni su archivo se ven antes de tiempo; «Saltar» no revela', async () => {
    await as(DEMO_MAR);
    const actId = await api.startActivity('dibujo-01');
    const act = await api.getActivity(actId);
    const path = await api.uploadAnswerFile(act, new Blob(['png'], { type: 'image/png' }), 'png');
    await api.submitAnswer({ activityId: actId, status: 'answered', filePath: path, note: 'Desayuno en la terraza' });
    expect(await code(api.fileUrl(path))).toBe('ok'); // la autora sí

    await as(DEMO_LEO);
    let v = await api.getActivity(actId);
    expect(v.partnerAnswered).toBe(true);
    expect(v.revealed).toBe(false);
    expect(v.partner).toBeNull();
    expect(await code(api.fileUrl(path))).toBe('not_found');

    await api.submitAnswer({ activityId: actId, status: 'skipped' });
    v = await api.getActivity(actId);
    expect(v.revealed).toBe(false);
    expect(v.partner).toBeNull();
    expect(await code(api.fileUrl(path))).toBe('not_found');

    // Retomar después de saltar
    const mineFile = await api.uploadAnswerFile(v, new Blob(['png'], { type: 'image/png' }), 'png');
    v = await api.submitAnswer({ activityId: actId, status: 'answered', filePath: mineFile });
    expect(v.revealed).toBe(true);
    expect(v.partner).toMatchObject({ authorId: DEMO_MAR, note: 'Desayuno en la terraza' });
    expect(await code(api.fileUrl(path))).toBe('ok');
    expect(await code(api.submitAnswer({ activityId: actId, status: 'skipped' }))).toBe('locked');
  });

  it('valida el formato y no acepta archivos de otra persona', async () => {
    await as(DEMO_MAR);
    const quien = await api.startActivity('quien-01');
    expect(await code(api.submitAnswer({ activityId: quien, status: 'answered', choice: 'quizá' }))).toBe('invalid_choice');
    const dib = await api.startActivity('dibujo-02');
    const ajeno = `x/respuestas/${dib}/${DEMO_LEO}/a.png`;
    expect(await code(api.submitAnswer({ activityId: dib, status: 'answered', filePath: ajeno }))).toBe('missing_file');
  });

  it('los temas delicados solo se activan si las dos personas los aceptan', async () => {
    await as(DEMO_MAR);
    expect(await code(api.startActivity('quien-07'))).toBe('topic_not_shared');
    await api.setTopicPref('dinero', true);
    expect(await code(api.startActivity('quien-07'))).toBe('topic_not_shared');
    await as(DEMO_LEO);
    await api.setTopicPref('dinero', true);
    expect(await code(api.startActivity('quien-07'))).toBe('ok');
  });

  it('las dos propuestas del día son las mismas para ambos', async () => {
    await as(DEMO_MAR);
    const a = (await api.ensureDaily()).map((x) => x.id);
    await as(DEMO_LEO);
    const b = (await api.ensureDaily()).map((x) => x.id);
    expect(a).toHaveLength(2);
    expect(b).toEqual(a);
  });
});

describe('Invitaciones', () => {
  it('enlace de un solo uso, sin autoinvitación ni terceros', async () => {
    const ana = await newAccount('ana@demo.lovi', 'Ana');
    const inv = await api.createInvite();
    expect(inv.code).toMatch(/^\d{8}$/);
    expect(inv.token).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(await code(api.previewInvite({ token: inv.token }))).toBe('self_invite');
    expect(JSON.stringify(JSON.parse(localStorage.getItem(DB_KEY)!).invites)).not.toContain(inv.token); // solo hashes

    await newAccount('bea@demo.lovi', 'Bea');
    const prev = await api.previewInvite({ token: inv.token });
    expect(prev.inviter.displayName).toBe('Ana');
    await api.acceptInvite({ token: inv.token, archiveOwn: false });
    const ctx = await api.ensureAccount('Europe/Madrid');
    expect(ctx.partner?.id).toBe(ana);

    await newAccount('carla@demo.lovi', 'Carla');
    expect(await code(api.acceptInvite({ token: inv.token, archiveOwn: false }))).toBe('invite_used');
    expect(await code(api.acceptInvite({ code: inv.code, archiveOwn: false }))).toBe('code_invalid');
  });

  it('caducidad, anulación y límite de intentos con código', async () => {
    await newAccount('dani@demo.lovi', 'Dani');
    const inv = await api.createInvite();
    patchDb((db) => {
      const i = db.invites.find((x: { id: string }) => x.id === inv.inviteId);
      i.codeExpiresAt = new Date(Date.now() - 1000).toISOString();
    });
    await newAccount('eva@demo.lovi', 'Eva');
    expect(await code(api.previewInvite({ code: inv.code }))).toBe('code_invalid'); // código: 1 hora
    expect(await code(api.previewInvite({ token: inv.token }))).toBe('ok'); // enlace: 24 horas
    patchDb((db) => {
      const i = db.invites.find((x: { id: string }) => x.id === inv.inviteId);
      i.linkExpiresAt = new Date(Date.now() - 1000).toISOString();
    });
    expect(await code(api.previewInvite({ token: inv.token }))).toBe('invite_expired');

    for (let i = 0; i < 8; i++) await code(api.previewInvite({ code: String(10000000 + i) }));
    expect(await code(api.previewInvite({ code: '12345678' }))).toBe('too_many_attempts');
  });

  it('si ya tienes historia propia, hay que decidir qué hacer con ella', async () => {
    await newAccount('fer@demo.lovi', 'Fer');
    const inv = await api.createInvite();
    await newAccount('gal@demo.lovi', 'Gal');
    await api.shareMood({ level: 3, need: null, clientId: 'g' });
    expect((await api.previewInvite({ token: inv.token })).ownDataCount).toBe(1);
    expect(await code(api.acceptInvite({ token: inv.token, archiveOwn: false }))).toBe('needs_archive_decision');
    await api.acceptInvite({ token: inv.token, archiveOwn: true });
    expect(await api.listMoods(null, 10)).toEqual([]);
    expect((await api.myArchive())[0]).toMatchObject({ moods: 1, closedReason: 'archived' });
  });
});

describe('Desvincular', () => {
  it('cada persona conserva lo suyo y deja de ver lo de la otra', async () => {
    await as(DEMO_MAR);
    const note = await api.createNote({ color: 'rosa', doc: [{ t: 'p', c: [{ x: 'Solo de Mar' }] }] });
    await api.unlink();

    const ctxMar = await api.ensureAccount('Europe/Madrid');
    expect(ctxMar.partner).toBeNull();
    expect(await api.listNotes()).toEqual([]); // el espacio nuevo empieza vacío
    expect((await api.myArchive())[0]).toMatchObject({ closedReason: 'unlinked', notes: expect.any(Number) });

    await as(DEMO_LEO);
    expect((await api.ensureAccount('Europe/Madrid')).partner).toBeNull();
    expect((await api.listNotes()).some((n) => n.id === note.id)).toBe(false);
    expect((await api.listNotices()).some((n) => n.kind === 'unlinked')).toBe(true);
    expect(await code(api.updateNote(note.id, { color: 'rosa', doc: [] }))).toBe('not_found');
  });
});

describe('Sin conexión', () => {
  it('las escrituras fallan con «network» y se pueden reintentar', async () => {
    await as(DEMO_MAR);
    api.setOffline(true);
    expect(await code(api.shareMood({ level: 5, need: null, clientId: 'r1' }))).toBe('network');
    api.setOffline(false);
    const m = await api.shareMood({ level: 5, need: null, clientId: 'r1' });
    expect(m.level).toBe(5);
  });
});
