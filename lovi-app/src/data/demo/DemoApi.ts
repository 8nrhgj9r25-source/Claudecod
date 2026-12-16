// Implementación del contrato LoviApi para el modo demo. Reproduce las reglas del servidor
// (pertenencia, autoría, revelado, invitaciones, enfados…) sobre el almacén local.
import catalogo from '../../catalog/catalogo.json';
import { AppError } from '../../lib/errors';
import { haversineKm, roundKm, uuid } from '../../lib/misc';
import { noteDocValid } from '../../lib/notes';
import { dayKey, daysBetween, isValidTimezone } from '../../lib/time';
import type { LoviApi } from '../api';
import type {
  ActivityView,
  AlertNeed,
  AngerAlert,
  Answer,
  AnswerInput,
  AppContext,
  ArchiveEntry,
  ConnectionStatus,
  DistanceState,
  Gesture,
  InviteCreated,
  InvitePreview,
  Level,
  Memory,
  MemoryInput,
  MoodEntry,
  Need,
  Note,
  NoteColor,
  NoteDoc,
  Notice,
  NoticeKind,
  Profile,
  Prompt,
  RealtimeEvent,
  RealtimeTable,
  Settings,
  Space,
  Stats,
  TopicPrefs,
  WidgetId,
} from '../types';
import { DEMO_LEO, DEMO_MAR, seedCouple } from './seed';
import {
  clearFiles,
  DB_KEY,
  emit,
  emptyDb,
  getFile,
  listen,
  loadDb,
  OFFLINE_KEY,
  putFile,
  saveDb,
  sha256Hex,
  UID_KEY,
  withLock,
  type DActivity,
  type DAnswer,
  type DemoDB,
  type DemoEvent,
  type DSpace,
} from './store';

type CatalogPrompt = { id: string; format: Prompt['format']; topic: string; text: string; option_a?: string; option_b?: string };
const TOPICS = catalogo.topics as { id: string; name: string; sensitive: boolean }[];
const PROMPTS = (catalogo.prompts as CatalogPrompt[]).map<Prompt>((p) => ({
  id: p.id,
  format: p.format,
  topic: p.topic,
  text: p.text,
  optionA: p.option_a ?? null,
  optionB: p.option_b ?? null,
}));

const nowIso = () => new Date().toISOString();
const fail = (code: string): never => {
  throw new AppError(code);
};

function b64url(bytes: Uint8Array) {
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomCode() {
  const b = new Uint8Array(5);
  crypto.getRandomValues(b);
  let v = 0;
  for (const x of b) v = v * 256 + x;
  return String(v % 100000000).padStart(8, '0');
}

// Hash simple y estable para elegir las propuestas del día (equivalente al md5 del servidor).
function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export class DemoApi implements LoviApi {
  readonly mode = 'demo' as const;
  private authListeners = new Set<(uid: string | null) => void>();
  private urlCache = new Map<string, string>();
  latency: [number, number] = [90, 220];

  constructor() {
    if (!loadDb()) saveDb(seedCouple());
  }

  // ───────── utilidades internas ─────────
  private uid(): string | null {
    try {
      return sessionStorage.getItem(UID_KEY);
    } catch {
      return null;
    }
  }

  private requireUid(db: DemoDB) {
    const u = this.uid();
    if (!u || !db.users.some((x) => x.id === u)) fail('not_authenticated');
    return u as string;
  }

  isOffline() {
    try {
      return sessionStorage.getItem(OFFLINE_KEY) === '1' || (typeof navigator !== 'undefined' && navigator.onLine === false);
    } catch {
      return false;
    }
  }

  setOffline(v: boolean) {
    if (v) sessionStorage.setItem(OFFLINE_KEY, '1');
    else sessionStorage.removeItem(OFFLINE_KEY);
    window.dispatchEvent(new Event('lovi-demo-offline'));
  }

  private async wait() {
    const [a, b] = this.latency;
    await new Promise((r) => setTimeout(r, a + Math.random() * (b - a)));
    if (this.isOffline()) throw new AppError('network', 'Failed to fetch');
  }

  /** Transacción: lee el almacén, aplica la función y guarda si hay escritura. */
  private async tx<T>(fn: (db: DemoDB, ev: (e: DemoEvent) => void) => T | Promise<T>, write = true): Promise<T> {
    await this.wait();
    const events: DemoEvent[] = [];
    const result = await withLock(async () => {
      const db = loadDb() ?? seedCouple();
      const r = await fn(db, (e) => events.push(e));
      if (write) saveDb(db);
      return r;
    });
    emit(events);
    return result;
  }

  private read<T>(fn: (db: DemoDB) => T | Promise<T>) {
    return this.tx((db) => fn(db), false);
  }

  private space(db: DemoDB, uid: string): DSpace | null {
    const m = db.members.find((x) => x.userId === uid && !x.leftAt && db.spaces.find((s) => s.id === x.spaceId)?.status === 'open');
    return m ? db.spaces.find((s) => s.id === m.spaceId)! : null;
  }

  private requireSpace(db: DemoDB, uid: string) {
    return this.space(db, uid) ?? fail('no_space');
  }

  private isMember(db: DemoDB, uid: string, spaceId: string) {
    return db.members.some((m) => m.spaceId === spaceId && m.userId === uid && !m.leftAt) && db.spaces.find((s) => s.id === spaceId)?.status === 'open';
  }

  private partner(db: DemoDB, uid: string, spaceId: string | undefined) {
    if (!spaceId) return null;
    return db.members.find((m) => m.spaceId === spaceId && !m.leftAt && m.userId !== uid)?.userId ?? null;
  }

  private activeMembers(db: DemoDB, spaceId: string) {
    return db.members.filter((m) => m.spaceId === spaceId && !m.leftAt);
  }

  private notify(db: DemoDB, ev: (e: DemoEvent) => void, spaceId: string, actor: string, kind: NoticeKind, refId: string | null, data: Record<string, unknown> = {}) {
    for (const m of this.activeMembers(db, spaceId)) {
      if (m.userId === actor) continue;
      db.notices.push({ id: uuid(), spaceId, userId: m.userId, actorId: actor, kind, refId, data, createdAt: nowIso(), readAt: null, invalidAt: null });
    }
    ev({ table: 'notifications', kind, spaceIds: [spaceId], userIds: [] });
  }

  private profileOut(db: DemoDB, uid: string, spaceId?: string): Profile {
    const p = db.profiles[uid];
    const m = spaceId ? db.members.find((x) => x.spaceId === spaceId && x.userId === uid) : undefined;
    return { ...p, thought: m?.thought ?? null, thoughtAt: m?.thoughtAt ?? null };
  }

  private spaceOut(s: DSpace): Space {
    return {
      id: s.id,
      status: s.status,
      timezone: s.timezone,
      createdBy: s.createdBy,
      relationshipStart: s.relationshipStart,
      nextMeetingAt: s.nextMeetingAt,
      featuredNoteId: s.featuredNoteId,
      createdAt: s.createdAt,
    };
  }

  private ownDataCount(db: DemoDB, spaceId: string, uid: string) {
    const f = (x: { spaceId: string; authorId: string }) => x.spaceId === spaceId && x.authorId === uid;
    return db.moods.filter(f).length + db.notes.filter(f).length + db.memories.filter(f).length + db.answers.filter(f).length;
  }

  private topicActive(db: DemoDB, spaceId: string, topic: string) {
    const t = TOPICS.find((x) => x.id === topic);
    if (!t) return false;
    const members = this.activeMembers(db, spaceId);
    if (!members.length) return false;
    return members.every((m) => {
      const pref = db.topicPrefs.find((p) => p.userId === m.userId && p.topic === topic);
      return pref ? pref.enabled : !t.sensitive;
    });
  }

  private revealed(db: DemoDB, uid: string, act: DActivity) {
    return this.isMember(db, uid, act.spaceId) && db.answers.filter((a) => a.activityId === act.id && a.status === 'answered').length === 2;
  }

  private answerOut(a: DAnswer | undefined): Answer | null {
    if (!a) return null;
    const { activityId: _a, spaceId: _s, ...rest } = a;
    return rest;
  }

  private view(db: DemoDB, uid: string, actId: string): ActivityView {
    const act = db.activities.find((x) => x.id === actId) ?? fail('not_found');
    const mine = db.answers.find((a) => a.activityId === act.id && a.authorId === uid);
    const member = this.isMember(db, uid, act.spaceId);
    if (!member && !mine) fail('not_found');
    const other = db.answers.find((a) => a.activityId === act.id && a.authorId !== uid);
    const revealed = member && mine?.status === 'answered' && other?.status === 'answered';
    const prompt = PROMPTS.find((p) => p.id === act.promptId)!;
    return {
      id: act.id,
      spaceId: act.spaceId,
      day: act.day,
      slot: act.slot,
      createdAt: act.createdAt,
      completedAt: act.completedAt,
      prompt,
      mine: this.answerOut(mine),
      partnerAnswered: member && other?.status === 'answered',
      revealed: !!revealed,
      partner: revealed ? this.answerOut(other) : null,
    };
  }

  private async checkAttempts(db: DemoDB, uid: string) {
    const since = Date.now() - 15 * 60e3;
    const failed = db.attempts.filter((a) => a.userId === uid && !a.succeeded && new Date(a.at).getTime() > since).length;
    if (failed >= 8) fail('too_many_attempts');
  }

  private async findInvite(db: DemoDB, input: { token?: string; code?: string }) {
    if (input.token) {
      if (!/^[A-Za-z0-9_-]{32}$/.test(input.token)) return null;
      const h = await sha256Hex('t:' + input.token);
      return db.invites.find((i) => i.tokenHash === h) ?? null;
    }
    if (input.code) {
      if (!/^[0-9]{8}$/.test(input.code)) return null;
      const h = await sha256Hex('c:' + input.code);
      return db.invites.find((i) => i.codeHash === h && i.status === 'pending') ?? null;
    }
    return null;
  }

  private inviteProblem(inv: DemoDB['invites'][number] | null, byCode: boolean, uid: string) {
    if (!inv) return byCode ? 'code_invalid' : 'invite_invalid';
    if (inv.status === 'accepted') return byCode ? 'code_invalid' : 'invite_used';
    if (inv.status === 'revoked') return byCode ? 'code_invalid' : 'invite_revoked';
    if (byCode && new Date(inv.codeExpiresAt).getTime() <= Date.now()) return 'code_invalid';
    if (!byCode && new Date(inv.linkExpiresAt).getTime() <= Date.now()) return 'invite_expired';
    if (inv.createdBy === uid) return 'self_invite';
    return null;
  }

  // ───────── Sesión ─────────
  async currentUserId() {
    const u = this.uid();
    if (!u) return null;
    const db = loadDb();
    if (!db || !db.users.some((x) => x.id === u)) {
      sessionStorage.removeItem(UID_KEY);
      return null;
    }
    return u;
  }

  onAuthChange(cb: (uid: string | null) => void) {
    this.authListeners.add(cb);
    return () => this.authListeners.delete(cb);
  }

  private setSession(uid: string | null) {
    if (uid) sessionStorage.setItem(UID_KEY, uid);
    else sessionStorage.removeItem(UID_KEY);
    this.urlCache.forEach((u) => URL.revokeObjectURL(u));
    this.urlCache.clear();
    this.authListeners.forEach((l) => l(uid));
  }

  /** En la demo no se envía ningún correo: la cuenta ficticia entra al momento. */
  async sendMagicLink(email: string) {
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) fail('invalid_email');
    const uid = await this.tx((db) => {
      let u = db.users.find((x) => x.email === clean);
      if (!u) {
        u = { id: uuid(), email: clean, createdAt: nowIso() };
        db.users.push(u);
        db.profiles[u.id] = { id: u.id, displayName: '', avatarSeed: Math.floor(Math.random() * 1000000), avatarPath: null, onboardedAt: null, tipsSeenAt: null };
      }
      return u.id;
    });
    this.setSession(uid);
  }

  async verifyEmailCode(email: string) {
    await this.sendMagicLink(email);
  }

  async signOut() {
    this.setSession(null);
  }

  // Extras del modo demo
  demoPeople() {
    const db = loadDb();
    if (!db) return [];
    return db.users.map((u) => ({ id: u.id, name: db.profiles[u.id]?.displayName || 'Sin nombre', seed: db.profiles[u.id]?.avatarSeed ?? 0 }));
  }

  async signInAs(uid: string) {
    const db = loadDb();
    if (!db?.users.some((u) => u.id === uid)) fail('not_found');
    this.setSession(uid);
  }

  async resetDemo(kind: 'pareja' | 'vacio') {
    await withLock(() => {
      localStorage.removeItem(DB_KEY);
      saveDb(kind === 'pareja' ? seedCouple() : emptyDb('vacio'));
    });
    await clearFiles();
    emit([{ table: 'space_members', spaceIds: [], userIds: [] }]);
    this.setSession(null);
  }

  static readonly people = { mar: DEMO_MAR, leo: DEMO_LEO };

  // ───────── Contexto y perfil ─────────
  ensureAccount(timezone: string): Promise<AppContext> {
    return this.tx((db) => {
      const uid = this.requireUid(db);
      db.settings[uid] ??= { widgets: ['tiempo', 'encuentro', 'nota'], cityName: null, cityCountry: null, cityLat: null, cityLon: null, shareCity: false };
      let s = this.space(db, uid);
      if (!s) {
        s = {
          id: uuid(),
          createdBy: uid,
          status: 'open',
          closedReason: null,
          closedAt: null,
          timezone: isValidTimezone(timezone) ? timezone : 'Europe/Madrid',
          relationshipStart: null,
          nextMeetingAt: null,
          featuredNoteId: null,
          createdAt: nowIso(),
        };
        db.spaces.push(s);
        db.members.push({ spaceId: s.id, userId: uid, joinedAt: nowIso(), leftAt: null, thought: null, thoughtAt: null });
      }
      const p = this.partner(db, uid, s.id);
      return { me: this.profileOut(db, uid, s.id), space: this.spaceOut(s), partner: p ? this.profileOut(db, p, s.id) : null };
    });
  }

  updateProfile(input: { displayName?: string; avatarSeed?: number; avatarPath?: string | null; onboarded?: boolean }) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const p = db.profiles[uid];
      if (input.displayName !== undefined) {
        const name = input.displayName.trim().slice(0, 40);
        p.displayName = name;
      }
      if (input.avatarSeed !== undefined) p.avatarSeed = Math.max(0, Math.min(999999, Math.floor(input.avatarSeed)));
      if (input.avatarPath !== undefined) {
        if (input.avatarPath && !input.avatarPath.startsWith(uid + '/')) fail('invalid_path');
        p.avatarPath = input.avatarPath;
      }
      if (input.onboarded) p.onboardedAt ??= nowIso();
      const s = this.space(db, uid);
      ev({ table: 'space_members', spaceIds: s ? [s.id] : [], userIds: [uid] });
    });
  }

  async uploadAvatar(blob: Blob) {
    const uid = await this.currentUserId();
    if (!uid) fail('not_authenticated');
    const path = `${uid}/avatar-${Date.now()}.jpg`;
    await this.wait();
    await putFile('avatares/' + path, blob);
    await this.tx((db) => {
      db.files.push({ bucket: 'avatares', path, owner: uid!, createdAt: nowIso() });
    });
    return path;
  }

  markTipsSeen() {
    return this.tx((db) => {
      const uid = this.requireUid(db);
      db.profiles[uid].tipsSeenAt ??= nowIso();
    });
  }

  setThought(text: string | null) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      const clean = (text ?? '').replace(/\s+/g, ' ').trim();
      if ([...clean].length > 80) fail('too_long');
      const m = db.members.find((x) => x.spaceId === s.id && x.userId === uid && !x.leftAt)!;
      m.thought = clean || null;
      m.thoughtAt = clean ? nowIso() : null;
      ev({ table: 'space_members', spaceIds: [s.id], userIds: [] });
    });
  }

  updateSpace(input: { timezone: string; relationshipStart: string | null; nextMeetingAt: string | null }) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      if (!isValidTimezone(input.timezone)) fail('invalid_timezone');
      if (input.relationshipStart && input.relationshipStart > dayKey(new Date(), input.timezone)) fail('invalid_date');
      s.timezone = input.timezone;
      s.relationshipStart = input.relationshipStart;
      s.nextMeetingAt = input.nextMeetingAt;
      ev({ table: 'spaces', spaceIds: [s.id], userIds: [] });
      return this.spaceOut(s);
    });
  }

  // ───────── Invitaciones ─────────
  createInvite(): Promise<InviteCreated> {
    return this.tx(async (db) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      if (this.activeMembers(db, s.id).length >= 2) fail('already_linked');
      db.invites.filter((i) => i.spaceId === s.id && i.status === 'pending').forEach((i) => (i.status = 'revoked'));
      const bytes = new Uint8Array(24);
      crypto.getRandomValues(bytes);
      const token = b64url(bytes);
      const code = randomCode();
      const inv = {
        id: uuid(),
        spaceId: s.id,
        createdBy: uid,
        tokenHash: await sha256Hex('t:' + token),
        codeHash: await sha256Hex('c:' + code),
        linkExpiresAt: new Date(Date.now() + 24 * 3600e3).toISOString(),
        codeExpiresAt: new Date(Date.now() + 3600e3).toISOString(),
        status: 'pending' as const,
        acceptedBy: null,
        createdAt: nowIso(),
      };
      db.invites.push(inv);
      return { inviteId: inv.id, token, code, linkExpiresAt: inv.linkExpiresAt, codeExpiresAt: inv.codeExpiresAt };
    });
  }

  listMyInvites() {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const s = this.space(db, uid);
      return db.invites
        .filter((i) => i.createdBy === uid && i.spaceId === s?.id && i.status === 'pending' && new Date(i.linkExpiresAt).getTime() > Date.now())
        .map((i) => ({ inviteId: i.id, linkExpiresAt: i.linkExpiresAt, codeExpiresAt: i.codeExpiresAt }));
    });
  }

  revokeInvite(id: string) {
    return this.tx((db) => {
      const uid = this.requireUid(db);
      const inv = db.invites.find((i) => i.id === id && i.createdBy === uid && i.status === 'pending');
      if (inv) inv.status = 'revoked';
    });
  }

  previewInvite(input: { token?: string; code?: string }): Promise<InvitePreview> {
    return this.tx(async (db) => {
      const uid = this.requireUid(db);
      await this.checkAttempts(db, uid);
      const inv = await this.findInvite(db, input);
      const problem = this.inviteProblem(inv, !input.token, uid);
      if (problem) {
        if (problem === 'invite_invalid' || problem === 'code_invalid') db.attempts.push({ userId: uid, succeeded: false, at: nowIso() });
        return { error: problem } as const;
      }
      const mine = this.space(db, uid);
      if (mine?.id === inv!.spaceId) return { error: 'already_member' } as const;
      if (mine && this.activeMembers(db, mine.id).length >= 2) return { error: 'already_linked' } as const;
      const inviter = db.profiles[inv!.createdBy];
      return {
        ok: {
          inviteId: inv!.id,
          inviter: { displayName: inviter.displayName, avatarSeed: inviter.avatarSeed },
          ownDataCount: mine ? this.ownDataCount(db, mine.id, uid) : 0,
        },
      };
    }).then((r) => ('error' in r ? fail(r.error as string) : r.ok));
  }

  acceptInvite(input: { token?: string; code?: string; archiveOwn: boolean }) {
    return this.tx(async (db, ev) => {
      const uid = this.requireUid(db);
      await this.checkAttempts(db, uid);
      const inv = await this.findInvite(db, input);
      const problem = this.inviteProblem(inv, !input.token, uid);
      if (problem) {
        if (problem === 'invite_invalid' || problem === 'code_invalid') {
          db.attempts.push({ userId: uid, succeeded: false, at: nowIso() });
          saveDb(db);
        }
        fail(problem);
      }
      const target = db.spaces.find((s) => s.id === inv!.spaceId)!;
      if (target.status !== 'open' || this.activeMembers(db, target.id).length !== 1) fail('invite_invalid');
      const old = this.space(db, uid);
      if (old?.id === target.id) fail('already_member');
      if (old) {
        if (this.activeMembers(db, old.id).length >= 2) fail('already_linked');
        if (this.ownDataCount(db, old.id, uid) > 0 && !input.archiveOwn) fail('needs_archive_decision');
        old.status = 'closed';
        old.closedReason = 'archived';
        old.closedAt = nowIso();
        db.members.filter((m) => m.spaceId === old.id && !m.leftAt).forEach((m) => (m.leftAt = nowIso()));
        db.invites.filter((i) => i.spaceId === old.id && i.status === 'pending').forEach((i) => (i.status = 'revoked'));
        db.alerts.filter((a) => a.spaceId === old.id && !a.resolvedAt).forEach((a) => (a.resolvedAt = nowIso()));
      }
      db.members.push({ spaceId: target.id, userId: uid, joinedAt: nowIso(), leftAt: null, thought: null, thoughtAt: null });
      inv!.status = 'accepted';
      inv!.acceptedBy = uid;
      db.invites.filter((i) => i.spaceId === target.id && i.status === 'pending').forEach((i) => (i.status = 'revoked'));
      db.attempts.push({ userId: uid, succeeded: true, at: nowIso() });
      this.notify(db, ev, target.id, uid, 'partner_joined', null);
      ev({ table: 'space_members', spaceIds: [target.id], userIds: [uid] });
    });
  }

  unlink() {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      const members = this.activeMembers(db, s.id);
      if (members.length < 2) fail('not_linked');
      db.alerts.filter((a) => a.spaceId === s.id && !a.resolvedAt).forEach((a) => (a.resolvedAt = nowIso()));
      db.invites.filter((i) => i.spaceId === s.id && i.status === 'pending').forEach((i) => (i.status = 'revoked'));
      s.status = 'closed';
      s.closedReason = 'unlinked';
      s.closedAt = nowIso();
      for (const m of members) {
        m.leftAt = nowIso();
        if (db.settings[m.userId]) db.settings[m.userId].shareCity = false;
        const fresh: DSpace = {
          id: uuid(),
          createdBy: m.userId,
          status: 'open',
          closedReason: null,
          closedAt: null,
          timezone: s.timezone,
          relationshipStart: null,
          nextMeetingAt: null,
          featuredNoteId: null,
          createdAt: nowIso(),
        };
        db.spaces.push(fresh);
        db.members.push({ spaceId: fresh.id, userId: m.userId, joinedAt: nowIso(), leftAt: null, thought: null, thoughtAt: null });
        if (m.userId !== uid) {
          db.notices.push({ id: uuid(), spaceId: fresh.id, userId: m.userId, actorId: uid, kind: 'unlinked', refId: null, data: {}, createdAt: nowIso(), readAt: null, invalidAt: null });
        }
      }
      ev({ table: 'space_members', spaceIds: [s.id], userIds: members.map((m) => m.userId) });
    });
  }

  myArchive(): Promise<ArchiveEntry[]> {
    return this.read((db) => {
      const uid = this.requireUid(db);
      return db.spaces
        .filter((s) => s.status === 'closed' && db.members.some((m) => m.spaceId === s.id && m.userId === uid))
        .sort((a, b) => (b.closedAt ?? '').localeCompare(a.closedAt ?? ''))
        .map((s) => {
          const own = (x: { spaceId: string; authorId: string }) => x.spaceId === s.id && x.authorId === uid;
          return {
            spaceId: s.id,
            closedAt: s.closedAt!,
            closedReason: s.closedReason,
            moods: db.moods.filter(own).length,
            notes: db.notes.filter(own).length,
            memories: db.memories.filter(own).length,
            answers: db.answers.filter(own).length,
          };
        });
    });
  }

  listArchivedMoods() {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const closed = new Set(db.spaces.filter((s) => s.status === 'closed').map((s) => s.id));
      return db.moods.filter((m) => m.authorId === uid && closed.has(m.spaceId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    });
  }

  // ───────── Estados, gestos y enfados ─────────
  listMoods(sinceIso: string | null, limit: number) {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const s = this.space(db, uid);
      if (!s) return [];
      return db.moods
        .filter((m) => m.spaceId === s.id && (!sinceIso || m.createdAt >= sinceIso))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    });
  }

  shareMood(input: { level: Level; need: Need | null; clientId: string }) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      if (![1, 2, 3, 4, 5].includes(input.level)) fail('invalid_level');
      if (input.need && !['abrazo', 'rato', 'escucha', 'espacio'].includes(input.need)) fail('invalid_need');
      const prev = db.moods.find((m) => m.authorId === uid && m.clientId === input.clientId);
      if (prev) return prev;
      const row: MoodEntry = { id: uuid(), spaceId: s.id, authorId: uid, level: input.level, need: input.need, clientId: input.clientId, createdAt: nowIso() };
      db.moods.push(row);
      ev({ table: 'mood_entries', spaceIds: [s.id], userIds: [] });
      return row;
    });
  }

  listGestures(sinceIso: string) {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const s = this.space(db, uid);
      if (!s) return [];
      const moodIds = new Set(db.moods.filter((m) => m.spaceId === s.id).map((m) => m.id));
      return db.gestures.filter((g) => moodIds.has(g.moodId) && g.createdAt >= sinceIso);
    });
  }

  sendGesture(moodId: string): Promise<Gesture> {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const mood = db.moods.find((m) => m.id === moodId);
      if (!mood || !this.isMember(db, uid, mood.spaceId)) fail('not_found');
      if (mood!.authorId === uid) fail('own_mood');
      if (!mood!.need) fail('no_need');
      const prev = db.gestures.find((g) => g.moodId === moodId && g.fromUser === uid);
      if (prev) return prev;
      const g: Gesture = { id: uuid(), moodId, fromUser: uid, toUser: mood!.authorId, kind: mood!.need!, createdAt: nowIso() };
      db.gestures.push(g);
      ev({ table: 'mood_gestures', spaceIds: [mood!.spaceId], userIds: [] });
      this.notify(db, ev, mood!.spaceId, uid, 'gesture', g.id, { kind: g.kind, mood_id: mood!.id });
      return g;
    });
  }

  private alertOut(a: DemoDB['alerts'][number]): AngerAlert {
    return { id: a.id, spaceId: a.spaceId, authorId: a.authorId, need: a.need, createdAt: a.createdAt, acknowledgedAt: a.acknowledgedAt, resolvedAt: a.resolvedAt };
  }

  listActiveAlerts() {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const s = this.space(db, uid);
      if (!s) return [];
      return db.alerts.filter((a) => a.spaceId === s.id && !a.resolvedAt).map((a) => this.alertOut(a));
    });
  }

  raiseAlert(input: { need: AlertNeed; clientId: string }) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      if (!['hablar', 'rato', 'saber'].includes(input.need)) fail('invalid_need');
      const same = db.alerts.find((a) => a.authorId === uid && a.clientId === input.clientId);
      if (same) return this.alertOut(same);
      const active = db.alerts.find((a) => a.spaceId === s.id && a.authorId === uid && !a.resolvedAt);
      if (active) return this.alertOut(active);
      const a = { id: uuid(), spaceId: s.id, authorId: uid, need: input.need, clientId: input.clientId, createdAt: nowIso(), acknowledgedBy: null, acknowledgedAt: null, resolvedAt: null };
      db.alerts.push(a);
      ev({ table: 'anger_alerts', spaceIds: [s.id], userIds: [] });
      this.notify(db, ev, s.id, uid, 'alert', a.id, { need: a.need });
      return this.alertOut(a);
    });
  }

  ackAlert(id: string) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const a = db.alerts.find((x) => x.id === id);
      if (!a || !this.isMember(db, uid, a.spaceId)) fail('not_found');
      if (a!.authorId === uid) fail('own_alert');
      if (a!.resolvedAt) fail('alert_closed');
      if (!a!.acknowledgedAt) {
        a!.acknowledgedAt = nowIso();
        a!.acknowledgedBy = uid;
        ev({ table: 'anger_alerts', spaceIds: [a!.spaceId], userIds: [] });
        this.notify(db, ev, a!.spaceId, uid, 'alert_ack', a!.id);
      }
    });
  }

  resolveAlert(id: string) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const a = db.alerts.find((x) => x.id === id);
      if (!a || a.authorId !== uid) fail('not_found');
      if (!a!.resolvedAt) {
        a!.resolvedAt = nowIso();
        ev({ table: 'anger_alerts', spaceIds: [a!.spaceId], userIds: [] });
        if (this.isMember(db, uid, a!.spaceId)) this.notify(db, ev, a!.spaceId, uid, 'alert_resolved', a!.id);
      }
    });
  }

  // ───────── Actividades ─────────
  ensureDaily() {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      const day = dayKey(new Date(), s.timezone);
      const out: ActivityView[] = [];
      let created = false;
      for (const slot of ['conversacion', 'juego'] as const) {
        let act = db.activities.find((a) => a.spaceId === s.id && a.day === day && a.slot === slot);
        if (!act) {
          const used = new Set(db.activities.filter((a) => a.spaceId === s.id).map((a) => a.promptId));
          const pick = PROMPTS.filter(
            (p) => (slot === 'conversacion' ? p.format === 'conversacion' : p.format !== 'conversacion') && this.topicActive(db, s.id, p.topic) && !used.has(p.id),
          ).sort((a, b) => hashStr(s.id + day + a.id) - hashStr(s.id + day + b.id))[0];
          if (pick) {
            act = { id: uuid(), spaceId: s.id, promptId: pick.id, day, slot, startedBy: uid, createdAt: nowIso(), completedAt: null };
            db.activities.push(act);
            created = true;
          }
        }
        if (act) out.push(this.view(db, uid, act.id));
      }
      if (created) ev({ table: 'activities', spaceIds: [s.id], userIds: [] });
      return out;
    });
  }

  listActivities() {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const s = this.space(db, uid);
      if (!s) return [];
      return db.activities
        .filter((a) => a.spaceId === s.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((a) => this.view(db, uid, a.id));
    });
  }

  getActivity(id: string) {
    return this.read((db) => this.view(db, this.requireUid(db), id));
  }

  startActivity(promptId: string) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      const p = PROMPTS.find((x) => x.id === promptId) ?? fail('not_found');
      if (!this.topicActive(db, s.id, p.topic)) fail('topic_not_shared');
      let act = db.activities.find((a) => a.spaceId === s.id && a.promptId === promptId);
      if (!act) {
        act = { id: uuid(), spaceId: s.id, promptId, day: null, slot: null, startedBy: uid, createdAt: nowIso(), completedAt: null };
        db.activities.push(act);
        ev({ table: 'activities', spaceIds: [s.id], userIds: [] });
      }
      return act.id;
    });
  }

  submitAnswer(input: AnswerInput) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const act = db.activities.find((a) => a.id === input.activityId);
      if (!act || !this.isMember(db, uid, act.spaceId)) fail('not_found');
      const format = PROMPTS.find((p) => p.id === act!.promptId)!.format;
      if (!['answered', 'skipped'].includes(input.status)) fail('invalid_status');
      if (this.revealed(db, uid, act!)) fail('locked');
      const prev = db.answers.find((a) => a.activityId === act!.id && a.authorId === uid);
      const text = input.text?.trim() || null;
      const note = input.note?.trim() || null;
      if (input.status === 'answered') {
        if (format === 'conversacion' && !text) fail('missing_text');
        if (format === 'quien' && !['yo', 'pareja'].includes(input.choice ?? '')) fail('invalid_choice');
        if (format === 'esto' && !['a', 'b'].includes(input.choice ?? '')) fail('invalid_choice');
        if (format === 'nunca' && !['si', 'no'].includes(input.choice ?? '')) fail('invalid_choice');
        if (format === 'foto' || format === 'dibujo') {
          if (!input.filePath?.startsWith(`${act!.spaceId}/respuestas/${act!.id}/${uid}/`)) fail('missing_file');
        } else if (input.filePath) fail('unexpected_file');
      }
      const answered = input.status === 'answered';
      const row: DAnswer = {
        id: prev?.id ?? uuid(),
        activityId: act!.id,
        spaceId: act!.spaceId,
        authorId: uid,
        status: input.status,
        textValue: answered ? (text ? text.slice(0, 2000) : null) : null,
        choice: answered ? input.choice ?? null : null,
        filePath: answered ? input.filePath ?? null : null,
        note: answered ? (note ? note.slice(0, 280) : null) : null,
        createdAt: prev?.createdAt ?? nowIso(),
        updatedAt: nowIso(),
      };
      if (prev) Object.assign(prev, row);
      else db.answers.push(row);
      if (this.revealed(db, uid, act!)) {
        act!.completedAt ??= nowIso();
        this.notify(db, ev, act!.spaceId, uid, 'activity_revealed', act!.id);
      } else if (answered && prev?.status !== 'answered') {
        this.notify(db, ev, act!.spaceId, uid, 'activity_answer', act!.id);
      }
      ev({ table: 'activities', spaceIds: [act!.spaceId], userIds: [] });
      return this.view(db, uid, act!.id);
    });
  }

  async uploadAnswerFile(activity: { id: string; spaceId: string }, blob: Blob, ext: 'png' | 'jpg') {
    const path = await this.read((db) => {
      const uid = this.requireUid(db);
      const act = db.activities.find((a) => a.id === activity.id && a.spaceId === activity.spaceId);
      if (!act || !this.isMember(db, uid, act.spaceId)) fail('not_found');
      if (this.revealed(db, uid, act!)) fail('locked');
      return `${act!.spaceId}/respuestas/${act!.id}/${uid}/${uuid()}.${ext}`;
    });
    await putFile('lovi-privado/' + path, blob);
    await this.tx((db) => {
      db.files.push({ bucket: 'lovi-privado', path, owner: this.requireUid(db), createdAt: nowIso() });
    });
    return path;
  }

  getTopicPrefs() {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const s = this.space(db, uid);
      const prefsOf = (u: string): TopicPrefs =>
        Object.fromEntries(TOPICS.map((t) => [t.id, db.topicPrefs.find((p) => p.userId === u && p.topic === t.id)?.enabled ?? !t.sensitive]));
      const p = this.partner(db, uid, s?.id);
      return { mine: prefsOf(uid), partner: p ? prefsOf(p) : null };
    });
  }

  setTopicPref(topic: string, enabled: boolean) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      if (!TOPICS.some((t) => t.id === topic)) fail('not_found');
      const pref = db.topicPrefs.find((p) => p.userId === uid && p.topic === topic);
      if (pref) pref.enabled = enabled;
      else db.topicPrefs.push({ userId: uid, topic, enabled });
      const s = this.space(db, uid);
      ev({ table: 'topic_prefs', spaceIds: s ? [s.id] : [], userIds: [uid] });
    });
  }

  // ───────── Notas ─────────
  listNotes() {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const s = this.space(db, uid);
      if (!s) return [];
      return db.notes.filter((n) => n.spaceId === s.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
  }

  createNote(input: { color: NoteColor; doc: NoteDoc }) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      if (!noteDocValid(input.doc)) fail('invalid_doc');
      const n: Note = { id: uuid(), spaceId: s.id, authorId: uid, color: input.color, doc: input.doc, createdAt: nowIso(), updatedAt: nowIso() };
      db.notes.push(n);
      ev({ table: 'notes', spaceIds: [s.id], userIds: [] });
      this.notify(db, ev, s.id, uid, 'note', n.id);
      return n;
    });
  }

  updateNote(id: string, input: { color: NoteColor; doc: NoteDoc }) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const n = db.notes.find((x) => x.id === id);
      if (!n || n.authorId !== uid || !this.isMember(db, uid, n.spaceId)) fail('not_found');
      if (!noteDocValid(input.doc)) fail('invalid_doc');
      n!.color = input.color;
      n!.doc = input.doc;
      n!.updatedAt = nowIso();
      ev({ table: 'notes', spaceIds: [n!.spaceId], userIds: [] });
      return n!;
    });
  }

  deleteNote(id: string) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const n = db.notes.find((x) => x.id === id);
      if (!n || n.authorId !== uid) fail('not_found');
      db.notes = db.notes.filter((x) => x.id !== id);
      db.spaces.filter((s) => s.featuredNoteId === id).forEach((s) => (s.featuredNoteId = null));
      db.notices.filter((x) => x.refId === id && !x.invalidAt).forEach((x) => (x.invalidAt = nowIso()));
      ev({ table: 'notes', spaceIds: [n!.spaceId], userIds: [] });
      ev({ table: 'notifications', spaceIds: [n!.spaceId], userIds: [] });
      ev({ table: 'spaces', spaceIds: [n!.spaceId], userIds: [] });
    });
  }

  setFeaturedNote(id: string | null) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      if (id && !db.notes.some((n) => n.id === id && n.spaceId === s.id)) fail('not_found');
      s.featuredNoteId = id;
      ev({ table: 'spaces', spaceIds: [s.id], userIds: [] });
    });
  }

  // ───────── Recuerdos ─────────
  listMemories() {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const s = this.space(db, uid);
      if (!s) return [];
      return db.memories
        .filter((m) => m.spaceId === s.id)
        .sort((a, b) => (b.happenedOn + (b.happenedTime ?? '')).localeCompare(a.happenedOn + (a.happenedTime ?? '')));
    });
  }

  saveMemory(input: MemoryInput, isNew: boolean) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const s = this.requireSpace(db, uid);
      const title = input.title.trim();
      if (!title || title.length > 120) fail('invalid_title');
      if (input.photoPath && !input.photoPath.startsWith(`${s.id}/recuerdos/${input.id}/${uid}/`)) fail('invalid_photo_path');
      if (input.place?.countryCode && !/^[A-Z]{2}$/.test(input.place.countryCode)) fail('invalid_country');
      if (isNew) {
        if (db.memories.some((m) => m.id === input.id)) fail('duplicate');
        const m: Memory = { ...input, title, body: input.body.slice(0, 4000), spaceId: s.id, authorId: uid, createdAt: nowIso(), updatedAt: nowIso() };
        db.memories.push(m);
        ev({ table: 'memories', spaceIds: [s.id], userIds: [] });
        this.notify(db, ev, s.id, uid, 'memory', m.id, { kind: m.kind });
        return m;
      }
      const m = db.memories.find((x) => x.id === input.id);
      if (!m || m.authorId !== uid || !this.isMember(db, uid, m.spaceId)) fail('not_found');
      Object.assign(m!, { ...input, title, body: input.body.slice(0, 4000), updatedAt: nowIso() });
      ev({ table: 'memories', spaceIds: [s.id], userIds: [] });
      return m!;
    });
  }

  deleteMemory(id: string) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const m = db.memories.find((x) => x.id === id);
      if (!m || m.authorId !== uid) fail('not_found');
      db.memories = db.memories.filter((x) => x.id !== id);
      db.notices.filter((x) => x.refId === id && !x.invalidAt).forEach((x) => (x.invalidAt = nowIso()));
      ev({ table: 'memories', spaceIds: [m!.spaceId], userIds: [] });
      ev({ table: 'notifications', spaceIds: [m!.spaceId], userIds: [] });
    });
  }

  async uploadMemoryPhoto(memory: { id: string; spaceId: string }, blob: Blob) {
    const path = await this.read((db) => {
      const uid = this.requireUid(db);
      if (!this.isMember(db, uid, memory.spaceId)) fail('not_found');
      return `${memory.spaceId}/recuerdos/${memory.id}/${uid}/${uuid()}.jpg`;
    });
    await putFile('lovi-privado/' + path, blob);
    await this.tx((db) => {
      db.files.push({ bucket: 'lovi-privado', path, owner: this.requireUid(db), createdAt: nowIso() });
    });
    return path;
  }

  /** Misma regla que storage_can_read / avatar_can_read: nunca una URL pública. */
  async fileUrl(path: string, bucket: 'lovi-privado' | 'avatares' = 'lovi-privado') {
    const key = `${bucket}/${path}`;
    await this.read((db) => {
      const uid = this.requireUid(db);
      if (bucket === 'avatares') {
        const owner = path.split('/')[0];
        const s = this.space(db, uid);
        if (owner !== uid && this.partner(db, uid, s?.id) !== owner) fail('not_found');
        return;
      }
      const [spaceId, kind, refId, author] = path.split('/');
      if (author === uid) return;
      if (!this.isMember(db, uid, spaceId)) fail('not_found');
      if (kind === 'respuestas') {
        const act = db.activities.find((a) => a.id === refId);
        const ok = act && this.revealed(db, uid, act) && db.answers.some((a) => a.activityId === refId && a.authorId === author && a.filePath === path);
        if (!ok) fail('not_found');
        return;
      }
      if (!db.memories.some((m) => m.id === refId && m.spaceId === spaceId && m.authorId === author)) fail('not_found');
    });
    const cached = this.urlCache.get(key);
    if (cached) return cached;
    const blob = await getFile(key);
    if (!blob) fail('not_found');
    const url = URL.createObjectURL(blob!);
    this.urlCache.set(key, url);
    return url;
  }

  // ───────── Avisos ─────────
  listNotices() {
    return this.read((db) => {
      const uid = this.requireUid(db);
      return db.notices
        .filter((n) => n.userId === uid && this.isMember(db, uid, n.spaceId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 100)
        .map<Notice>(({ spaceId: _s, userId: _u, ...rest }) => rest);
    });
  }

  markNoticesRead(ids: string[]) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const set = new Set(ids);
      db.notices.filter((n) => n.userId === uid && set.has(n.id) && !n.readAt).forEach((n) => (n.readAt = nowIso()));
      ev({ table: 'notifications', spaceIds: [], userIds: [uid] });
    });
  }

  // ───────── Ajustes ─────────
  getSettings(): Promise<Settings> {
    return this.read((db) => {
      const uid = this.requireUid(db);
      return db.settings[uid] ?? { widgets: ['tiempo', 'encuentro', 'nota'], cityName: null, cityCountry: null, cityLat: null, cityLon: null, shareCity: false };
    });
  }

  setWidgets(widgets: WidgetId[]) {
    return this.tx((db) => {
      const uid = this.requireUid(db);
      if (widgets.some((w) => !['tiempo', 'encuentro', 'nota', 'distancia'].includes(w)) || widgets.length > 6) fail('invalid_widgets');
      db.settings[uid].widgets = widgets;
    });
  }

  setCity(c: { name: string; country: string | null; lat: number; lon: number } | null, share: boolean) {
    return this.tx((db, ev) => {
      const uid = this.requireUid(db);
      const st = db.settings[uid];
      st.cityName = c?.name.trim() || null;
      st.cityCountry = c?.country ?? null;
      st.cityLat = c?.lat ?? null;
      st.cityLon = c?.lon ?? null;
      st.shareCity = share && c != null;
      const s = this.space(db, uid);
      ev({ table: 'spaces', spaceIds: s ? [s.id] : [], userIds: [] });
    });
  }

  getDistance(): Promise<DistanceState> {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const s = this.space(db, uid);
      const p = this.partner(db, uid, s?.id);
      if (!p) return { state: 'no_partner' } as const;
      const a = db.settings[uid];
      if (!a?.shareCity || a.cityLat == null || a.cityLon == null) return { state: 'mine_off' } as const;
      const b = db.settings[p];
      if (!b?.shareCity || b.cityLat == null || b.cityLon == null) return { state: 'partner_off' } as const;
      return { state: 'ok', km: roundKm(haversineKm({ lat: a.cityLat, lon: a.cityLon }, { lat: b.cityLat, lon: b.cityLon })) } as const;
    });
  }

  getStats(): Promise<Stats> {
    return this.read((db) => {
      const uid = this.requireUid(db);
      const s = this.space(db, uid);
      if (!s) return { daysTogether: null, activitiesCompleted: 0, memories: 0, countries: 0, specialDays: 0, sharedMoods: 0 };
      const mems = db.memories.filter((m) => m.spaceId === s.id);
      return {
        daysTogether: s.relationshipStart ? daysBetween(s.relationshipStart, dayKey(new Date(), s.timezone)) : null,
        activitiesCompleted: db.activities.filter((a) => a.spaceId === s.id && a.completedAt).length,
        memories: mems.length,
        countries: new Set(mems.map((m) => m.place?.countryCode).filter(Boolean)).size,
        specialDays: mems.filter((m) => m.kind === 'especial').length,
        sharedMoods: db.moods.filter((m) => m.spaceId === s.id).length,
      };
    });
  }

  // ───────── Tiempo real ─────────
  subscribe(ctx: { spaceId: string; userId: string }, onEvent: (e: RealtimeEvent) => void, onStatus: (s: ConnectionStatus) => void) {
    let lastOffline = this.isOffline();
    onStatus(lastOffline ? 'offline' : 'online');
    const off = listen((e) => {
      if (this.isOffline()) return; // sin conexión no llegan eventos
      const relevant = (!e.spaceIds.length && !e.userIds.length) || e.spaceIds.includes(ctx.spaceId) || e.userIds.includes(ctx.userId);
      if (relevant) onEvent({ table: e.table as RealtimeTable, kind: e.kind });
    });
    const check = () => {
      const o = this.isOffline();
      if (o !== lastOffline) {
        lastOffline = o;
        onStatus(o ? 'offline' : 'online');
      }
    };
    window.addEventListener('lovi-demo-offline', check);
    window.addEventListener('online', check);
    window.addEventListener('offline', check);
    return () => {
      off();
      window.removeEventListener('lovi-demo-offline', check);
      window.removeEventListener('online', check);
      window.removeEventListener('offline', check);
    };
  }
}
