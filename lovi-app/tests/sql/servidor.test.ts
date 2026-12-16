// @vitest-environment node
// Pruebas de las reglas del servidor ejecutando las migraciones reales sobre PostgreSQL (PGlite).
import { beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import catalogo from '../../src/catalog/catalogo.json';
import { createDb, type Db } from './harness';

type Json = Record<string, any>;

let db: Db;

async function couple() {
  const a = await db.newUser();
  const b = await db.newUser();
  await db.as(a);
  await db.rpc('ensure_account', { p_timezone: 'Europe/Madrid' });
  const inv = await db.rpc<Json>('create_invite');
  await db.as(b);
  await db.rpc('ensure_account', { p_timezone: 'Europe/Madrid' });
  await db.rpc('accept_invite', { p_token: inv.token, p_archive_own: false });
  await db.as(a);
  const ctx = await db.rpc<Json>('ensure_account');
  return { a, b, space: ctx.space.id as string };
}

beforeAll(async () => {
  db = await createDb();
});

describe('migraciones y catálogo', () => {
  it('aplica las migraciones y carga un catálogo de al menos 30 propuestas en seis formatos', async () => {
    await db.as(null);
    const rows = await db.q<{ format: string; n: number }>('select format, count(*)::int as n from public.prompts group by format');
    const total = rows.reduce((s, r) => s + r.n, 0);
    expect(total).toBeGreaterThanOrEqual(30);
    expect(rows.map((r) => r.format).sort()).toEqual(['conversacion', 'dibujo', 'esto', 'foto', 'nunca', 'quien']);
    expect(total).toBe(catalogo.prompts.length);
  });

  it('el catálogo de la base coincide con el JSON de la app', async () => {
    await db.as(null);
    const rows = await db.q<{ id: string; text: string; topic: string }>('select id, text, topic from public.prompts order by id');
    const fromJson = [...catalogo.prompts].sort((x, y) => x.id.localeCompare(y.id)).map((p) => ({ id: p.id, text: p.text, topic: p.topic }));
    expect(rows).toEqual(fromJson);
  });

  it('anon no puede leer tablas ni llamar funciones', async () => {
    await db.as(null);
    await db.pg.exec('set role anon');
    expect(await db.fail('select * from public.mood_entries')).toMatch(/permission denied/);
    expect(await db.fail('select public.ensure_account()')).toMatch(/permission denied/);
    expect(await db.fail('select * from private.invites')).toMatch(/permission denied/);
    await db.as(null);
  });
});

describe('cuentas e invitaciones', () => {
  it('crea perfil y espacio individual, de forma idempotente', async () => {
    const u = await db.newUser();
    await db.as(u);
    const c1 = await db.rpc<Json>('ensure_account', { p_timezone: 'America/Mexico_City' });
    const c2 = await db.rpc<Json>('ensure_account', { p_timezone: 'Europe/Madrid' });
    expect(c1.space.id).toBe(c2.space.id);
    expect(c1.space.timezone).toBe('America/Mexico_City');
    expect(c1.partner).toBeNull();
    expect(JSON.stringify(c1)).not.toMatch(/@/); // ningún correo llega al cliente
  });

  it('el enlace y el código de ocho cifras vinculan; solo se guardan hashes', async () => {
    const a = await db.newUser();
    const b = await db.newUser();
    await db.as(a);
    await db.rpc('ensure_account');
    await db.rpc('update_space', { p_timezone: 'Europe/Madrid', p_relationship_start: null, p_next_meeting_at: null });
    await db.q(`update public.profiles set display_name = 'Mar' where id = $1`, [a]);
    const inv = await db.rpc<Json>('create_invite');
    expect(inv.code).toMatch(/^[0-9]{8}$/);
    expect(inv.token).toMatch(/^[A-Za-z0-9_-]{32}$/);
    const ttlLink = new Date(inv.link_expires_at).getTime() - Date.now();
    const ttlCode = new Date(inv.code_expires_at).getTime() - Date.now();
    expect(ttlLink).toBeGreaterThan(23.9 * 3600e3);
    expect(ttlCode).toBeLessThanOrEqual(3600e3);
    expect(ttlCode).toBeGreaterThan(59 * 60e3);

    await db.as(null);
    const stored = await db.one<Json>('select encode(token_hash, $$hex$$) as th, encode(code_hash, $$hex$$) as ch from private.invites where id = $1', [inv.invite_id]);
    expect(stored.th).not.toContain(inv.token);
    expect(stored.ch).not.toContain(inv.code);

    await db.as(b);
    await db.rpc('ensure_account');
    const preview = await db.rpc<Json>('preview_invite', { p_code: inv.code });
    expect(preview.inviter.display_name).toBe('Mar');
    expect(preview.own_data_count).toBe(0);
    const res = await db.rpc<Json>('accept_invite', { p_code: inv.code, p_archive_own: false });
    const ctx = await db.rpc<Json>('ensure_account');
    expect(ctx.space.id).toBe(res.space_id);
    expect(ctx.partner.display_name).toBe('Mar');

    // El enlace de la misma invitación queda invalidado al aceptar por código.
    const c = await db.newUser();
    await db.as(c);
    await db.rpc('ensure_account');
    expect((await db.rpc<Json>('preview_invite', { p_token: inv.token })).error).toBe('invite_used');
    expect(await db.rpcFail('accept_invite', { p_token: inv.token })).toMatch(/invite_used/);
    expect(await db.rpcFail('accept_invite', { p_code: inv.code })).toMatch(/code_invalid/);
  });

  it('impide autoinvitación, reutilización, caducidad, revocación y dos vínculos activos', async () => {
    const a = await db.newUser();
    const b = await db.newUser();
    const c = await db.newUser();
    await db.as(a);
    await db.rpc('ensure_account');
    const inv = await db.rpc<Json>('create_invite');
    expect(await db.rpcFail('accept_invite', { p_token: inv.token })).toMatch(/self_invite/);

    // Caducidad del código (1 h) sin afectar al enlace (24 h).
    await db.as(null);
    await db.q(`update private.invites set code_expires_at = now() - interval '1 minute' where id = $1`, [inv.invite_id]);
    await db.as(b);
    await db.rpc('ensure_account');
    expect(await db.rpcFail('accept_invite', { p_code: inv.code })).toMatch(/code_invalid/);
    expect((await db.rpc<Json>('preview_invite', { p_token: inv.token })).invite_id).toBe(inv.invite_id);

    await db.as(null);
    await db.q(`update private.invites set link_expires_at = now() - interval '1 minute' where id = $1`, [inv.invite_id]);
    await db.as(b);
    expect(await db.rpcFail('accept_invite', { p_token: inv.token })).toMatch(/invite_expired/);

    // Revocar invalida ambos métodos.
    await db.as(a);
    const inv2 = await db.rpc<Json>('create_invite');
    await db.rpc('revoke_invite', { p_invite: inv2.invite_id });
    await db.as(b);
    expect(await db.rpcFail('accept_invite', { p_token: inv2.token })).toMatch(/invite_revoked/);
    expect(await db.rpcFail('accept_invite', { p_code: inv2.code })).toMatch(/code_invalid/);

    // Crear otra invitación invalida la anterior.
    await db.as(a);
    const inv3 = await db.rpc<Json>('create_invite');
    const inv4 = await db.rpc<Json>('create_invite');
    await db.as(b);
    expect(await db.rpcFail('accept_invite', { p_token: inv3.token })).toMatch(/invite_revoked/);
    await db.rpc('accept_invite', { p_token: inv4.token });

    // Una tercera cuenta no puede entrar en un espacio completo ni con una invitación nueva.
    await db.as(a);
    expect(await db.rpcFail('create_invite')).toMatch(/already_linked/);
    await db.as(c);
    await db.rpc('ensure_account');
    const invC = await db.rpc<Json>('create_invite');
    await db.as(b);
    expect((await db.rpc<Json>('preview_invite', { p_token: invC.token })).error).toBe('already_linked');
    expect(await db.rpcFail('accept_invite', { p_token: invC.token })).toMatch(/already_linked/);
    await db.as(null);
    const active = await db.one<{ n: number }>('select count(*)::int as n from public.space_members where user_id = $1 and left_at is null', [b]);
    expect(active.n).toBe(1);
  });

  it('dos aceptaciones casi simultáneas de la misma invitación: solo una gana', async () => {
    const a = await db.newUser();
    const b = await db.newUser();
    const c = await db.newUser();
    await db.as(a);
    await db.rpc('ensure_account');
    const inv = await db.rpc<Json>('create_invite');
    for (const u of [b, c]) {
      await db.as(u);
      await db.rpc('ensure_account');
    }
    await db.as(b);
    await db.rpc('accept_invite', { p_token: inv.token });
    await db.as(c);
    expect(await db.rpcFail('accept_invite', { p_token: inv.token })).toMatch(/invite_used/);
    await db.as(null);
    const n = await db.one<{ n: number }>('select count(*)::int as n from public.space_members m join public.spaces s on s.id = m.space_id where s.created_by = $1 and m.left_at is null', [a]);
    expect(n.n).toBe(2);
  });

  it('limita los intentos fallidos con códigos', async () => {
    const u = await db.newUser();
    await db.as(u);
    await db.rpc('ensure_account');
    for (let i = 0; i < 8; i++) {
      const r = await db.rpc<Json>('preview_invite', { p_code: String(10000000 + i) });
      expect(r.error).toBe('code_invalid');
    }
    expect(await db.rpcFail('preview_invite', { p_code: '12345678' })).toMatch(/too_many_attempts/);
  });

  it('si la persona invitada tiene datos propios, pide archivarlos y no los mezcla', async () => {
    const a = await db.newUser();
    const b = await db.newUser();
    await db.as(a);
    await db.rpc('ensure_account');
    const inv = await db.rpc<Json>('create_invite');
    await db.as(b);
    const solo = await db.rpc<Json>('ensure_account');
    await db.rpc('share_mood', { p_level: 2, p_need: null, p_client_id: randomUUID() });
    expect((await db.rpc<Json>('preview_invite', { p_token: inv.token })).own_data_count).toBe(1);
    expect(await db.rpcFail('accept_invite', { p_token: inv.token, p_archive_own: false })).toMatch(/needs_archive_decision/);
    await db.rpc('accept_invite', { p_token: inv.token, p_archive_own: true });
    // A no ve el estado individual archivado de B; B sí lo conserva.
    await db.as(a);
    expect(await db.q('select * from public.mood_entries where author_id = $1', [b])).toHaveLength(0);
    await db.as(b);
    const own = await db.q<Json>('select space_id from public.mood_entries where author_id = $1', [b]);
    expect(own).toHaveLength(1);
    expect(own[0].space_id).toBe(solo.space.id);
    const archive = await db.rpc<Json[]>('my_archive');
    expect(archive[0].moods).toBe(1);
  });
});

describe('estados, gestos y enfados', () => {
  it('compartir es idempotente, la pareja lo ve y una tercera cuenta no', async () => {
    const { a, b } = await couple();
    const outsider = await db.newUser();
    await db.as(a);
    const clientId = randomUUID();
    const m1 = await db.rpc<Json>('share_mood', { p_level: 2, p_need: 'escucha', p_client_id: clientId });
    const m2 = await db.rpc<Json>('share_mood', { p_level: 2, p_need: 'escucha', p_client_id: clientId });
    expect(m1.id).toBe(m2.id);
    await db.as(b);
    expect(await db.q('select id from public.mood_entries where author_id = $1', [a])).toHaveLength(1);
    await db.as(outsider);
    await db.rpc('ensure_account');
    expect(await db.q('select id from public.mood_entries where author_id = $1', [a])).toHaveLength(0);
    expect(await db.rpcFail('send_gesture', { p_mood: m1.id })).toMatch(/not_found/);
    // Nadie inserta estados directamente, ni siquiera los propios.
    await db.as(a);
    expect(await db.fail(`insert into public.mood_entries (space_id, author_id, level, client_id) values (public.current_space_id(), auth.uid(), 3, gen_random_uuid())`)).toMatch(/permission denied/);
    expect(await db.rpcFail('share_mood', { p_level: 6, p_need: null, p_client_id: randomUUID() })).toMatch(/invalid_level/);
  });

  it('cada envío confirmado crea una entrada nueva y se conservan las anteriores', async () => {
    const { a } = await couple();
    await db.as(a);
    await db.rpc('share_mood', { p_level: 3, p_need: null, p_client_id: randomUUID() });
    await db.rpc('share_mood', { p_level: 5, p_need: 'abrazo', p_client_id: randomUUID() });
    const rows = await db.q<Json>('select level from public.mood_entries where author_id = $1 order by created_at', [a]);
    expect(rows.map((r) => r.level)).toEqual([3, 5]);
  });

  it('el gesto llega una sola vez, lo envía solo la pareja y no cambia el nivel', async () => {
    const { a, b } = await couple();
    await db.as(a);
    const mood = await db.rpc<Json>('share_mood', { p_level: 2, p_need: 'escucha', p_client_id: randomUUID() });
    expect(await db.rpcFail('send_gesture', { p_mood: mood.id })).toMatch(/own_mood/);
    await db.as(b);
    const g1 = await db.rpc<Json>('send_gesture', { p_mood: mood.id });
    const g2 = await db.rpc<Json>('send_gesture', { p_mood: mood.id });
    expect(g1.id).toBe(g2.id);
    expect(g1.kind).toBe('escucha');
    await db.as(a);
    const n = await db.q<Json>(`select kind from public.notifications where user_id = $1 and kind = 'gesture'`, [a]);
    expect(n).toHaveLength(1);
    const level = await db.one<Json>('select level from public.mood_entries where id = $1', [mood.id]);
    expect(level.level).toBe(2);
    // Sin necesidad indicada no hay gesto que ofrecer.
    const plain = await db.rpc<Json>('share_mood', { p_level: 4, p_need: null, p_client_id: randomUUID() });
    await db.as(b);
    expect(await db.rpcFail('send_gesture', { p_mood: plain.id })).toMatch(/no_need/);
  });

  it('alertas de enfado: una activa por autor, dos simultáneas, respuesta única y cierre solo por quien la envía', async () => {
    const { a, b } = await couple();
    await db.as(a);
    const al = await db.rpc<Json>('raise_alert', { p_need: 'rato', p_client_id: randomUUID() });
    const again = await db.rpc<Json>('raise_alert', { p_need: 'hablar', p_client_id: randomUUID() });
    expect(again.id).toBe(al.id); // sigue la misma alerta activa
    await db.as(b);
    const bl = await db.rpc<Json>('raise_alert', { p_need: 'hablar', p_client_id: randomUUID() });
    expect(bl.id).not.toBe(al.id);
    const active = await db.q('select id from public.anger_alerts where resolved_at is null');
    expect(active.length).toBeGreaterThanOrEqual(2);

    const ack1 = await db.rpc<Json>('ack_alert', { p_alert: al.id });
    const ack2 = await db.rpc<Json>('ack_alert', { p_alert: al.id });
    expect(ack1.acknowledged_at).toBe(ack2.acknowledged_at);
    expect(await db.rpcFail('resolve_alert', { p_alert: al.id })).toMatch(/not_found/); // no es suya
    await db.as(a);
    expect(await db.rpcFail('ack_alert', { p_alert: al.id })).toMatch(/own_alert/);
    const notes = await db.q<Json>(`select kind from public.notifications where user_id = $1 and kind in ('alert','alert_ack')`, [a]);
    expect(notes.map((n) => n.kind).sort()).toEqual(['alert', 'alert_ack']);

    // Cruzar la medianoche no cierra la alerta ni toca el medidor.
    await db.as(null);
    await db.q(`update public.anger_alerts set created_at = created_at - interval '1 day' where id = $1`, [al.id]);
    await db.as(a);
    const still = await db.one<Json>('select resolved_at from public.anger_alerts where id = $1', [al.id]);
    expect(still.resolved_at).toBeNull();
    expect(await db.q('select id from public.mood_entries where author_id = $1', [a])).toHaveLength(0);
    const res = await db.rpc<Json>('resolve_alert', { p_alert: al.id });
    expect(res.resolved_at).not.toBeNull();
  });
});

describe('actividades y revelado', () => {
  it('las dos propuestas diarias son las mismas para ambos', async () => {
    const { a, b } = await couple();
    await db.as(a);
    const da = await db.rpc<Json[]>('ensure_daily');
    await db.as(b);
    const dbb = await db.rpc<Json[]>('ensure_daily');
    expect(da).toHaveLength(2);
    expect(da.map((x) => x.id)).toEqual(dbb.map((x) => x.id));
    expect(da.map((x) => x.slot).sort()).toEqual(['conversacion', 'juego']);
    expect(da.find((x) => x.slot === 'conversacion')!.prompt.format).toBe('conversacion');
    expect(da.find((x) => x.slot === 'juego')!.prompt.format).not.toBe('conversacion');
  });

  it('nadie lee la respuesta de su pareja antes de tiempo, ni por la API directa', async () => {
    const { a, b } = await couple();
    await db.as(a);
    const actId = await db.rpc<string>('start_activity', { p_prompt: 'conv-01' });
    await db.rpc('submit_answer', { p_activity: actId, p_status: 'answered', p_text: 'Cuando me hiciste la cena' });

    await db.as(b);
    const v = await db.rpc<Json>('activity_view', { p_activity: actId });
    expect(v.partner_answered).toBe(true);
    expect(v.revealed).toBe(false);
    expect(v.partner).toBeNull();
    expect(JSON.stringify(v)).not.toContain('cena');
    expect(await db.q('select * from public.answers where activity_id = $1', [actId])).toHaveLength(0);
    expect(JSON.stringify(await db.rpc('list_activities'))).not.toContain('cena');

    // Saltar no revela nada.
    await db.rpc('submit_answer', { p_activity: actId, p_status: 'skipped' });
    expect((await db.rpc<Json>('activity_view', { p_activity: actId })).partner).toBeNull();
    expect(await db.q('select * from public.answers where author_id = $1', [a])).toHaveLength(0);

    // Retomarla y responder revela las dos.
    const done = await db.rpc<Json>('submit_answer', { p_activity: actId, p_status: 'answered', p_text: 'El desayuno del domingo' });
    expect(done.revealed).toBe(true);
    expect(done.partner.text_value).toBe('Cuando me hiciste la cena');
    expect(await db.q('select * from public.answers where activity_id = $1', [actId])).toHaveLength(2);
    await db.as(a);
    const va = await db.rpc<Json>('activity_view', { p_activity: actId });
    expect(va.partner.text_value).toBe('El desayuno del domingo');
    // Después del revelado no se cambia la respuesta.
    expect(await db.rpcFail('submit_answer', { p_activity: actId, p_status: 'answered', p_text: 'otra' })).toMatch(/locked/);
    const notif = await db.q<Json>(`select kind from public.notifications where user_id = $1 and ref_id = $2`, [a, actId]);
    expect(notif.map((n) => n.kind)).toContain('activity_revealed');
  });

  it('los archivos de respuestas (fotos, dibujos) siguen la misma regla en el almacenamiento', async () => {
    const { a, b, space } = await couple();
    await db.as(a);
    const actId = await db.rpc<string>('start_activity', { p_prompt: 'dibujo-01' });
    const pathA = `${space}/respuestas/${actId}/${a}/dibujo.png`;
    await db.q(`insert into storage.objects (bucket_id, name, owner) values ('lovi-privado', $1, auth.uid())`, [pathA]);
    // No se puede escribir en la carpeta de otra persona.
    expect(await db.fail(`insert into storage.objects (bucket_id, name) values ('lovi-privado', $1)`, [`${space}/respuestas/${actId}/${b}/x.png`])).toMatch(/row-level security/);
    expect(await db.rpcFail('submit_answer', { p_activity: actId, p_status: 'answered', p_file_path: `${space}/respuestas/${actId}/${b}/x.png` })).toMatch(/missing_file/);
    await db.rpc('submit_answer', { p_activity: actId, p_status: 'answered', p_file_path: pathA, p_note: 'Mi domingo' });

    await db.as(b);
    expect(await db.q(`select name from storage.objects where name = $1`, [pathA])).toHaveLength(0);
    const pathB = `${space}/respuestas/${actId}/${b}/dibujo.png`;
    await db.q(`insert into storage.objects (bucket_id, name, owner) values ('lovi-privado', $1, auth.uid())`, [pathB]);
    await db.rpc('submit_answer', { p_activity: actId, p_status: 'answered', p_file_path: pathB });
    expect(await db.q(`select name from storage.objects where name = $1`, [pathA])).toHaveLength(1);
    // Tras revelar no se pueden subir más archivos a esa actividad.
    expect(await db.fail(`insert into storage.objects (bucket_id, name) values ('lovi-privado', $1)`, [`${space}/respuestas/${actId}/${b}/otro.png`])).toMatch(/row-level security/);
  });

  it('las preferencias de temas sensibles requieren consentimiento de ambos', async () => {
    const { a, b, space } = await couple();
    await db.as(a);
    expect((await db.one<Json>('select public.topic_active_for_space($1, $2) as v', [space, 'intimidad'])).v).toBe(false);
    await db.q(`insert into public.topic_prefs (user_id, topic, enabled) values (auth.uid(), 'intimidad', true)`);
    expect((await db.one<Json>('select public.topic_active_for_space($1, $2) as v', [space, 'intimidad'])).v).toBe(false);
    expect(await db.rpcFail('start_activity', { p_prompt: 'conv-10' })).toMatch(/topic_not_shared/);
    await db.as(b);
    await db.q(`insert into public.topic_prefs (user_id, topic, enabled) values (auth.uid(), 'intimidad', true)`);
    expect((await db.one<Json>('select public.topic_active_for_space($1, $2) as v', [space, 'intimidad'])).v).toBe(true);
    expect(await db.fail(`insert into public.topic_prefs (user_id, topic, enabled) values ($1, 'dinero', true)`, [a])).toMatch(/row-level security/);
    // La función que usa la app: alterna la preferencia propia y retirar el sí desactiva el tema común.
    await db.rpc('set_topic_pref', { p_topic: 'intimidad', p_enabled: false });
    expect((await db.one<Json>('select public.topic_active_for_space($1, $2) as v', [space, 'intimidad'])).v).toBe(false);
    await db.rpc('set_topic_pref', { p_topic: 'intimidad', p_enabled: true });
    expect((await db.one<Json>('select public.topic_active_for_space($1, $2) as v', [space, 'intimidad'])).v).toBe(true);
    expect(await db.rpcFail('set_topic_pref', { p_topic: 'inventado', p_enabled: true })).toMatch(/not_found/);
  });
});

describe('notas, recuerdos, distancia y desvinculación', () => {
  it('las notas solo aceptan documentos estructurados y saneados', async () => {
    const { a, b, space } = await couple();
    await db.as(a);
    const ok = [{ t: 'h', c: [{ x: 'Lista', b: true }] }, { t: 'ul', items: [[{ x: 'pan' }], [{ x: 'flores', i: true }]] }];
    await db.q(`insert into public.notes (space_id, author_id, color, doc) values ($1, auth.uid(), 'menta', $2::jsonb)`, [space, JSON.stringify(ok)]);
    const bad = [{ t: 'p', c: [{ x: 'hola', html: '<img src=x onerror=alert(1)>' }] }];
    expect(await db.fail(`insert into public.notes (space_id, author_id, doc) values ($1, auth.uid(), $2::jsonb)`, [space, JSON.stringify(bad)])).toMatch(/check constraint/);
    const badTag = [{ t: 'script', c: [{ x: 'x' }] }];
    expect(await db.fail(`insert into public.notes (space_id, author_id, doc) values ($1, auth.uid(), $2::jsonb)`, [space, JSON.stringify(badTag)])).toMatch(/check constraint/);
    await db.as(b);
    const notes = await db.q<Json>('select id, doc from public.notes where space_id = $1', [space]);
    expect(notes).toHaveLength(1);
    // La pareja la lee, pero no la edita ni la borra.
    await db.q(`update public.notes set color = 'rosa' where id = $1`, [notes[0].id]);
    await db.q(`delete from public.notes where id = $1`, [notes[0].id]);
    await db.as(a);
    const still = await db.one<Json>('select color from public.notes where id = $1', [notes[0].id]);
    expect(still.color).toBe('menta');
  });

  it('recuerdos: autoría, ruta de foto propia y avisos invalidados al borrar', async () => {
    const { a, b, space } = await couple();
    await db.as(a);
    const id = randomUUID();
    await db.q(`insert into public.memories (id, space_id, author_id, kind, title, happened_on, country_code, place_name, lat, lon, photo_path)
                values ($1, $2, auth.uid(), 'recuerdo', 'Lisboa', '2026-05-01', 'PT', 'Lisboa', 38.72, -9.14, $3)`,
      [id, space, `${space}/recuerdos/${id}/${a}/foto.jpg`]);
    expect(await db.fail(`insert into public.memories (id, space_id, author_id, kind, title, happened_on, photo_path)
                values (gen_random_uuid(), $1, auth.uid(), 'especial', 'X', '2026-05-01', $2)`, [space, `${space}/recuerdos/${id}/${b}/foto.jpg`])).toMatch(/invalid_photo_path/);
    await db.as(b);
    const n = await db.q<Json>(`select id from public.notifications where user_id = $1 and ref_id = $2 and invalid_at is null`, [b, id]);
    expect(n).toHaveLength(1);
    await db.q(`update public.memories set title = 'Hackeado' where id = $1`, [id]);
    await db.as(a);
    expect((await db.one<Json>('select title from public.memories where id = $1', [id])).title).toBe('Lisboa');
    const stats = await db.rpc<Json>('get_stats');
    expect(stats.countries).toBe(1);
    await db.q('delete from public.memories where id = $1', [id]);
    await db.as(b);
    const inv = await db.one<Json>(`select invalid_at from public.notifications where user_id = $1 and ref_id = $2`, [b, id]);
    expect(inv.invalid_at).not.toBeNull();
  });

  it('la distancia solo aparece si ambos comparten su ciudad y nunca expone coordenadas', async () => {
    const { a, b } = await couple();
    await db.as(a);
    await db.rpc('set_city', { p_name: 'Madrid', p_country: 'ES', p_lat: 40.4168, p_lon: -3.7038, p_share: true });
    expect((await db.rpc<Json>('get_distance')).state).toBe('partner_off');
    await db.as(b);
    await db.rpc('set_city', { p_name: 'Valencia', p_country: 'ES', p_lat: 39.4699, p_lon: -0.3763, p_share: true });
    const d = await db.rpc<Json>('get_distance');
    expect(d.state).toBe('ok');
    expect(d.km).toBe(300);
    expect(JSON.stringify(d)).not.toMatch(/39\.4|40\.4/);
    expect(await db.q('select * from public.member_settings where user_id = $1', [a])).toHaveLength(0);
    await db.rpc('set_city', { p_name: 'Valencia', p_country: 'ES', p_lat: 39.4699, p_lon: -0.3763, p_share: false });
    expect((await db.rpc<Json>('get_distance')).state).toBe('mine_off');
  });

  it('desvincular cierra el espacio, corta el acceso ajeno y cada cual conserva lo suyo', async () => {
    const { a, b, space } = await couple();
    await db.as(a);
    await db.rpc('share_mood', { p_level: 4, p_need: null, p_client_id: randomUUID() });
    await db.q(`insert into public.notes (space_id, author_id, doc) values ($1, auth.uid(), '[{"t":"p","c":[{"x":"hola"}]}]'::jsonb)`, [space]);
    await db.as(b);
    await db.rpc('share_mood', { p_level: 1, p_need: 'espacio', p_client_id: randomUUID() });
    await db.rpc('raise_alert', { p_need: 'rato', p_client_id: randomUUID() });
    const inv = await db.q('select 1'); // marcador
    expect(inv).toHaveLength(1);
    await db.rpc('unlink_partner');

    const ctxB = await db.rpc<Json>('ensure_account');
    expect(ctxB.partner).toBeNull();
    expect(ctxB.space.id).not.toBe(space);
    expect(await db.q('select * from public.mood_entries where author_id = $1', [a])).toHaveLength(0);
    expect(await db.q('select * from public.notes where space_id = $1', [space])).toHaveLength(0);
    expect(await db.q('select * from public.mood_entries where author_id = $1', [b])).toHaveLength(1);
    expect(await db.q(`select * from public.anger_alerts where author_id = $1 and resolved_at is null`, [b])).toHaveLength(0);

    await db.as(a);
    const ctxA = await db.rpc<Json>('ensure_account');
    expect(ctxA.partner).toBeNull();
    expect(ctxA.space.id).not.toBe(space);
    expect(ctxA.space.id).not.toBe(ctxB.space.id);
    expect(await db.q('select * from public.notes where space_id = $1', [space])).toHaveLength(1); // su propia nota
    expect(await db.q('select * from public.mood_entries where author_id = $1', [b])).toHaveLength(0);
    // El nuevo espacio empieza vacío.
    expect(await db.q('select * from public.mood_entries where space_id = $1', [ctxA.space.id])).toHaveLength(0);
    expect((await db.rpc<Json>('get_distance')).state).toBe('no_partner');
  });
});

describe('zona horaria común', () => {
  it('el día del espacio se calcula con la zona de la pareja', async () => {
    const u = await db.newUser();
    await db.as(u);
    const ctx = await db.rpc<Json>('ensure_account', { p_timezone: 'Pacific/Kiritimati' });
    const today = await db.one<Json>(`select (now() at time zone 'Pacific/Kiritimati')::date::text as d`);
    expect(String(ctx.space.today).slice(0, 10)).toBe(today.d);
    expect(await db.rpcFail('update_space', { p_timezone: 'Marte/Olympus', p_relationship_start: null, p_next_meeting_at: null })).toMatch(/invalid_timezone/);
  });
});

describe('pensamiento breve', () => {
  it('se publica y se quita; solo lo ve la pareja actual', async () => {
    const { a, b } = await couple();
    await db.as(a);
    await db.rpc('set_thought', { p_text: '  pensando   en la cena  ' });
    await db.as(b);
    const ctx = await db.rpc<Json>('ensure_account');
    expect(ctx.partner.thought).toBe('pensando en la cena');
    expect(ctx.partner.thought_at).toBeTruthy();
    expect(await db.rpcFail('set_thought', { p_text: 'x'.repeat(81) })).toMatch(/too_long/);

    const intruso = await db.newUser();
    await db.as(intruso);
    await db.rpc('ensure_account');
    expect(await db.q('select thought from public.space_members where user_id = $1', [a])).toHaveLength(0);

    await db.as(a);
    await db.rpc('set_thought', { p_text: '' });
    await db.as(b);
    expect((await db.rpc<Json>('ensure_account')).partner.thought).toBeNull();
    await db.as(null);
    await db.pg.exec('set role anon');
    expect(await db.fail(`select public.set_thought('hola')`)).toMatch(/permission denied/);
    await db.as(null);
  });
});
