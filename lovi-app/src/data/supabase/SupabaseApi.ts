// Implementación real sobre Supabase (Auth, Postgres con RLS, Realtime y Storage privado).
// El cliente solo usa la clave pública «anon»; todas las reglas viven en las migraciones.
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import catalogo from '../../catalog/catalogo.json';
import { AppError, errorCode } from '../../lib/errors';
import { uuid } from '../../lib/misc';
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
  Profile,
  RealtimeEvent,
  RealtimeTable,
  Settings,
  Space,
  Stats,
  TopicPrefs,
  WidgetId,
} from '../types';

type Row = Record<string, any>;

const toError = (e: { message?: string; code?: string } | null): AppError => {
  if (e?.code === 'PGRST116') return new AppError('not_found', e.message);
  const code = errorCode(e);
  return new AppError(code === 'unknown' ? 'unknown' : code, e?.message);
};

const mapProfile = (r: Row): Profile => ({
  id: r.id,
  displayName: r.display_name ?? '',
  avatarSeed: r.avatar_seed ?? 0,
  avatarPath: r.avatar_path ?? null,
  onboardedAt: r.onboarded_at ?? null,
  tipsSeenAt: r.tips_seen_at ?? null,
  thought: r.thought ?? null,
  thoughtAt: r.thought_at ?? null,
});

const mapSpace = (r: Row): Space => ({
  id: r.id,
  status: r.status,
  timezone: r.timezone,
  createdBy: r.created_by,
  relationshipStart: r.relationship_start ?? null,
  nextMeetingAt: r.next_meeting_at ?? null,
  featuredNoteId: r.featured_note_id ?? null,
  createdAt: r.created_at,
});

const mapMood = (r: Row): MoodEntry => ({
  id: r.id,
  spaceId: r.space_id,
  authorId: r.author_id,
  level: r.level as Level,
  need: r.need ?? null,
  clientId: r.client_id,
  createdAt: r.created_at,
});

const mapGesture = (r: Row): Gesture => ({
  id: r.id,
  moodId: r.mood_id,
  fromUser: r.from_user,
  toUser: r.to_user,
  kind: r.kind,
  createdAt: r.created_at,
});

const mapAlert = (r: Row): AngerAlert => ({
  id: r.id,
  spaceId: r.space_id,
  authorId: r.author_id,
  need: r.need,
  createdAt: r.created_at,
  acknowledgedAt: r.acknowledged_at ?? null,
  resolvedAt: r.resolved_at ?? null,
});

const mapAnswer = (r: Row | null): Answer | null =>
  r
    ? {
        id: r.id,
        authorId: r.author_id,
        status: r.status,
        textValue: r.text_value ?? null,
        choice: r.choice ?? null,
        filePath: r.file_path ?? null,
        note: r.note ?? null,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }
    : null;

const mapActivity = (r: Row): ActivityView => ({
  id: r.id,
  spaceId: r.space_id,
  day: r.day ?? null,
  slot: r.slot ?? null,
  createdAt: r.created_at,
  completedAt: r.completed_at ?? null,
  prompt: {
    id: r.prompt.id,
    format: r.prompt.format,
    topic: r.prompt.topic,
    text: r.prompt.text,
    optionA: r.prompt.option_a ?? null,
    optionB: r.prompt.option_b ?? null,
  },
  mine: mapAnswer(r.mine),
  partnerAnswered: !!r.partner_answered,
  revealed: !!r.revealed,
  partner: mapAnswer(r.partner),
});

const mapNote = (r: Row): Note => ({
  id: r.id,
  spaceId: r.space_id,
  authorId: r.author_id,
  color: r.color,
  doc: r.doc,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapMemory = (r: Row): Memory => ({
  id: r.id,
  spaceId: r.space_id,
  authorId: r.author_id,
  kind: r.kind,
  title: r.title,
  body: r.body ?? '',
  happenedOn: r.happened_on,
  happenedTime: r.happened_time ? String(r.happened_time).slice(0, 5) : null,
  photoPath: r.photo_path ?? null,
  place:
    r.place_name || r.lat != null
      ? { name: r.place_name ?? '', countryCode: r.country_code ?? null, lat: r.lat ?? null, lon: r.lon ?? null }
      : null,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapNotice = (r: Row): Notice => ({
  id: r.id,
  kind: r.kind,
  actorId: r.actor_id ?? null,
  refId: r.ref_id ?? null,
  data: r.data ?? {},
  createdAt: r.created_at,
  readAt: r.read_at ?? null,
  invalidAt: r.invalid_at ?? null,
});

const TOPICS = catalogo.topics as { id: string; sensitive: boolean }[];

export class SupabaseApi implements LoviApi {
  readonly mode = 'supabase' as const;
  readonly sb: SupabaseClient;
  private spaceId: string | null = null;
  private partnerId: string | null = null;
  private uidCache: string | null = null;
  private urlCache = new Map<string, { url: string; exp: number }>();

  constructor(url: string, anonKey: string) {
    this.sb = createClient(url, anonKey, {
      auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
      realtime: { params: { eventsPerSecond: 5 } },
    });
  }

  private async rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
    const { data, error } = await this.sb.rpc(fn, args);
    if (error) throw toError(error);
    return data as T;
  }

  private async uid(): Promise<string> {
    if (this.uidCache) return this.uidCache;
    const { data } = await this.sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new AppError('not_authenticated');
    this.uidCache = id;
    return id;
  }

  private async space(): Promise<string> {
    if (this.spaceId) return this.spaceId;
    const ctx = await this.ensureAccount(Intl.DateTimeFormat().resolvedOptions().timeZone);
    return ctx.space.id;
  }

  // ───────── Sesión ─────────
  async currentUserId() {
    const { data } = await this.sb.auth.getSession();
    this.uidCache = data.session?.user.id ?? null;
    return this.uidCache;
  }

  onAuthChange(cb: (uid: string | null) => void) {
    const { data } = this.sb.auth.onAuthStateChange((_event, session) => {
      const id = session?.user.id ?? null;
      if (id !== this.uidCache) {
        this.spaceId = null;
        this.partnerId = null;
        this.urlCache.clear();
      }
      this.uidCache = id;
      cb(id);
    });
    return () => data.subscription.unsubscribe();
  }

  async sendMagicLink(email: string, redirectTo: string) {
    const { error } = await this.sb.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: redirectTo, shouldCreateUser: true },
    });
    if (error) throw toError(error);
  }

  async verifyEmailCode(email: string, code: string) {
    const { error } = await this.sb.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
    if (error) throw new AppError('invalid_otp', error.message);
  }

  async signOut() {
    await this.sb.removeAllChannels();
    await this.sb.auth.signOut({ scope: 'local' });
    this.spaceId = null;
    this.partnerId = null;
    this.uidCache = null;
    this.urlCache.clear();
  }

  // ───────── Contexto y perfil ─────────
  async ensureAccount(timezone: string): Promise<AppContext> {
    const r = await this.rpc<Row>('ensure_account', { p_timezone: timezone });
    const ctx: AppContext = { me: mapProfile(r.me), space: mapSpace(r.space), partner: r.partner ? mapProfile(r.partner) : null };
    this.spaceId = ctx.space.id;
    this.partnerId = ctx.partner?.id ?? null;
    this.uidCache = ctx.me.id;
    return ctx;
  }

  async updateProfile(p: { displayName?: string; avatarSeed?: number; avatarPath?: string | null; onboarded?: boolean }) {
    const uid = await this.uid();
    const patch: Row = {};
    if (p.displayName !== undefined) patch.display_name = p.displayName.trim().slice(0, 40);
    if (p.avatarSeed !== undefined) patch.avatar_seed = p.avatarSeed;
    if (p.avatarPath !== undefined) patch.avatar_path = p.avatarPath;
    if (p.onboarded) patch.onboarded_at = new Date().toISOString();
    const { error } = await this.sb.from('profiles').update(patch).eq('id', uid);
    if (error) throw toError(error);
  }

  async uploadAvatar(blob: Blob) {
    const uid = await this.uid();
    const path = `${uid}/avatar-${Date.now()}.jpg`;
    const { error } = await this.sb.storage.from('avatares').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) throw toError(error);
    return path;
  }

  async markTipsSeen() {
    await this.rpc('mark_tips_seen');
  }

  async setThought(text: string | null) {
    await this.rpc('set_thought', { p_text: text ?? '' });
  }

  async updateSpace(s: { timezone: string; relationshipStart: string | null; nextMeetingAt: string | null }) {
    const r = await this.rpc<Row>('update_space', {
      p_timezone: s.timezone,
      p_relationship_start: s.relationshipStart,
      p_next_meeting_at: s.nextMeetingAt,
    });
    return mapSpace(r);
  }

  // ───────── Invitaciones ─────────
  async createInvite(): Promise<InviteCreated> {
    const r = await this.rpc<Row>('create_invite');
    return { inviteId: r.invite_id, token: r.token, code: r.code, linkExpiresAt: r.link_expires_at, codeExpiresAt: r.code_expires_at };
  }

  async listMyInvites() {
    const r = await this.rpc<Row[]>('list_my_invites');
    return (r ?? []).map((i) => ({ inviteId: i.invite_id, linkExpiresAt: i.link_expires_at, codeExpiresAt: i.code_expires_at }));
  }

  async revokeInvite(id: string) {
    await this.rpc('revoke_invite', { p_invite: id });
  }

  async previewInvite(input: { token?: string; code?: string }): Promise<InvitePreview> {
    const r = await this.rpc<Row>('preview_invite', { p_token: input.token ?? null, p_code: input.code ?? null });
    if (r.error) throw new AppError(r.error);
    return {
      inviteId: r.invite_id,
      inviter: { displayName: r.inviter?.display_name ?? '', avatarSeed: r.inviter?.avatar_seed ?? 0 },
      ownDataCount: r.own_data_count ?? 0,
    };
  }

  async acceptInvite(input: { token?: string; code?: string; archiveOwn: boolean }) {
    await this.rpc('accept_invite', { p_token: input.token ?? null, p_code: input.code ?? null, p_archive_own: input.archiveOwn });
    this.spaceId = null;
  }

  async unlink() {
    await this.rpc('unlink_partner');
    this.spaceId = null;
    this.partnerId = null;
  }

  async myArchive(): Promise<ArchiveEntry[]> {
    const r = await this.rpc<Row[]>('my_archive');
    return (r ?? []).map((a) => ({
      spaceId: a.space_id,
      closedAt: a.closed_at,
      closedReason: a.closed_reason,
      moods: a.moods,
      notes: a.notes,
      memories: a.memories,
      answers: a.answers,
    }));
  }

  async listArchivedMoods() {
    const uid = await this.uid();
    const space = await this.space();
    const { data, error } = await this.sb
      .from('mood_entries')
      .select('id,space_id,author_id,level,need,client_id,created_at')
      .eq('author_id', uid)
      .neq('space_id', space)
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) throw toError(error);
    return (data ?? []).map(mapMood);
  }

  // ───────── Estados, gestos y enfados ─────────
  async listMoods(sinceIso: string | null, limit: number) {
    const space = await this.space();
    let q = this.sb.from('mood_entries').select('id,space_id,author_id,level,need,client_id,created_at').eq('space_id', space);
    if (sinceIso) q = q.gte('created_at', sinceIso);
    const { data, error } = await q.order('created_at', { ascending: false }).limit(limit);
    if (error) throw toError(error);
    return (data ?? []).map(mapMood);
  }

  async shareMood(input: { level: Level; need: Need | null; clientId: string }) {
    const r = await this.rpc<Row>('share_mood', { p_level: input.level, p_need: input.need, p_client_id: input.clientId });
    return mapMood(r);
  }

  async listGestures(sinceIso: string) {
    const space = await this.space();
    const { data, error } = await this.sb
      .from('mood_gestures')
      .select('id,mood_id,from_user,to_user,kind,created_at')
      .eq('space_id', space)
      .gte('created_at', sinceIso);
    if (error) throw toError(error);
    return (data ?? []).map(mapGesture);
  }

  async sendGesture(moodId: string) {
    return mapGesture(await this.rpc<Row>('send_gesture', { p_mood: moodId }));
  }

  async listActiveAlerts() {
    const space = await this.space();
    const { data, error } = await this.sb
      .from('anger_alerts')
      .select('id,space_id,author_id,need,created_at,acknowledged_at,resolved_at')
      .eq('space_id', space)
      .is('resolved_at', null);
    if (error) throw toError(error);
    return (data ?? []).map(mapAlert);
  }

  async raiseAlert(input: { need: AlertNeed; clientId: string }) {
    return mapAlert(await this.rpc<Row>('raise_alert', { p_need: input.need, p_client_id: input.clientId }));
  }

  async ackAlert(id: string) {
    await this.rpc('ack_alert', { p_alert: id });
  }

  async resolveAlert(id: string) {
    await this.rpc('resolve_alert', { p_alert: id });
  }

  // ───────── Actividades ─────────
  async ensureDaily() {
    return ((await this.rpc<Row[]>('ensure_daily')) ?? []).map(mapActivity);
  }

  async listActivities() {
    return ((await this.rpc<Row[]>('list_activities')) ?? []).map(mapActivity);
  }

  async getActivity(id: string) {
    return mapActivity(await this.rpc<Row>('activity_view', { p_activity: id }));
  }

  async startActivity(promptId: string) {
    return this.rpc<string>('start_activity', { p_prompt: promptId });
  }

  async submitAnswer(input: AnswerInput) {
    const r = await this.rpc<Row>('submit_answer', {
      p_activity: input.activityId,
      p_status: input.status,
      p_text: input.text ?? null,
      p_choice: input.choice ?? null,
      p_file_path: input.filePath ?? null,
      p_note: input.note ?? null,
    });
    return mapActivity(r);
  }

  async uploadAnswerFile(activity: { id: string; spaceId: string }, blob: Blob, ext: 'png' | 'jpg') {
    const uid = await this.uid();
    const path = `${activity.spaceId}/respuestas/${activity.id}/${uid}/${uuid()}.${ext}`;
    const { error } = await this.sb.storage
      .from('lovi-privado')
      .upload(path, blob, { contentType: ext === 'png' ? 'image/png' : 'image/jpeg', upsert: false });
    if (error) throw toError(error);
    return path;
  }

  async getTopicPrefs() {
    const uid = await this.uid();
    const { data, error } = await this.sb.from('topic_prefs').select('user_id,topic,enabled');
    if (error) throw toError(error);
    const of = (u: string): TopicPrefs =>
      Object.fromEntries(TOPICS.map((t) => [t.id, (data ?? []).find((r) => r.user_id === u && r.topic === t.id)?.enabled ?? !t.sensitive]));
    return { mine: of(uid), partner: this.partnerId ? of(this.partnerId) : null };
  }

  async setTopicPref(topic: string, enabled: boolean) {
    await this.rpc('set_topic_pref', { p_topic: topic, p_enabled: enabled });
  }

  // ───────── Notas ─────────
  async listNotes() {
    const space = await this.space();
    const { data, error } = await this.sb.from('notes').select('*').eq('space_id', space).order('updated_at', { ascending: false });
    if (error) throw toError(error);
    return (data ?? []).map(mapNote);
  }

  async createNote(input: { color: NoteColor; doc: NoteDoc }) {
    const uid = await this.uid();
    const space = await this.space();
    const { data, error } = await this.sb
      .from('notes')
      .insert({ id: uuid(), space_id: space, author_id: uid, color: input.color, doc: input.doc })
      .select()
      .single();
    if (error) throw toError(error);
    return mapNote(data);
  }

  async updateNote(id: string, input: { color: NoteColor; doc: NoteDoc }) {
    const { data, error } = await this.sb.from('notes').update({ color: input.color, doc: input.doc }).eq('id', id).select().single();
    if (error) throw toError(error);
    return mapNote(data);
  }

  async deleteNote(id: string) {
    const { error } = await this.sb.from('notes').delete().eq('id', id);
    if (error) throw toError(error);
  }

  async setFeaturedNote(id: string | null) {
    await this.rpc('set_featured_note', { p_note: id });
  }

  // ───────── Recuerdos ─────────
  async listMemories() {
    const space = await this.space();
    const { data, error } = await this.sb
      .from('memories')
      .select('*')
      .eq('space_id', space)
      .order('happened_on', { ascending: false })
      .order('happened_time', { ascending: false, nullsFirst: false });
    if (error) throw toError(error);
    return (data ?? []).map(mapMemory);
  }

  async saveMemory(input: MemoryInput, isNew: boolean) {
    const fields = {
      kind: input.kind,
      title: input.title.trim(),
      body: input.body,
      happened_on: input.happenedOn,
      happened_time: input.happenedTime,
      photo_path: input.photoPath,
      place_name: input.place?.name ?? null,
      country_code: input.place?.countryCode ?? null,
      lat: input.place?.lat != null && input.place.lon != null ? input.place.lat : null,
      lon: input.place?.lat != null && input.place.lon != null ? input.place.lon : null,
    };
    if (isNew) {
      const uid = await this.uid();
      const space = await this.space();
      const { data, error } = await this.sb
        .from('memories')
        .insert({ id: input.id, space_id: space, author_id: uid, ...fields })
        .select()
        .single();
      if (error) throw toError(error);
      return mapMemory(data);
    }
    const { data, error } = await this.sb.from('memories').update(fields).eq('id', input.id).select().single();
    if (error) throw toError(error);
    return mapMemory(data);
  }

  async deleteMemory(id: string) {
    const { error } = await this.sb.from('memories').delete().eq('id', id);
    if (error) throw toError(error);
  }

  async uploadMemoryPhoto(memory: { id: string; spaceId: string }, blob: Blob) {
    const uid = await this.uid();
    const path = `${memory.spaceId}/recuerdos/${memory.id}/${uid}/${uuid()}.jpg`;
    const { error } = await this.sb.storage.from('lovi-privado').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) throw toError(error);
    return path;
  }

  /** URL firmada y temporal (1 h). Nunca se usan URL públicas para archivos privados. */
  async fileUrl(path: string, bucket: 'lovi-privado' | 'avatares' = 'lovi-privado') {
    const key = `${bucket}/${path}`;
    const hit = this.urlCache.get(key);
    if (hit && hit.exp > Date.now()) return hit.url;
    const { data, error } = await this.sb.storage.from(bucket).createSignedUrl(path, 3600);
    if (error || !data) throw new AppError('not_found', error?.message);
    this.urlCache.set(key, { url: data.signedUrl, exp: Date.now() + 50 * 60e3 });
    return data.signedUrl;
  }

  // ───────── Avisos ─────────
  async listNotices() {
    const uid = await this.uid();
    const { data, error } = await this.sb
      .from('notifications')
      .select('id,kind,actor_id,ref_id,data,created_at,read_at,invalid_at')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw toError(error);
    return (data ?? []).map(mapNotice);
  }

  async markNoticesRead(ids: string[]) {
    if (!ids.length) return;
    const { error } = await this.sb.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids).is('read_at', null);
    if (error) throw toError(error);
  }

  // ───────── Ajustes ─────────
  async getSettings(): Promise<Settings> {
    const uid = await this.uid();
    const { data, error } = await this.sb
      .from('member_settings')
      .select('widgets,city_name,city_country,city_lat,city_lon,share_city')
      .eq('user_id', uid)
      .maybeSingle();
    if (error) throw toError(error);
    return {
      widgets: (data?.widgets as WidgetId[]) ?? ['tiempo', 'encuentro', 'nota'],
      cityName: data?.city_name ?? null,
      cityCountry: data?.city_country ?? null,
      cityLat: data?.city_lat ?? null,
      cityLon: data?.city_lon ?? null,
      shareCity: !!data?.share_city,
    };
  }

  async setWidgets(widgets: WidgetId[]) {
    await this.rpc('set_widgets', { p_widgets: widgets });
  }

  async setCity(c: { name: string; country: string | null; lat: number; lon: number } | null, share: boolean) {
    await this.rpc('set_city', {
      p_name: c?.name ?? null,
      p_country: c?.country ?? null,
      p_lat: c?.lat ?? null,
      p_lon: c?.lon ?? null,
      p_share: share,
    });
  }

  async getDistance(): Promise<DistanceState> {
    const r = await this.rpc<Row>('get_distance');
    return r.state === 'ok' ? { state: 'ok', km: r.km } : { state: r.state };
  }

  async getStats(): Promise<Stats> {
    const r = await this.rpc<Row>('get_stats');
    return {
      daysTogether: r.days_together ?? null,
      activitiesCompleted: r.activities_completed ?? 0,
      memories: r.memories ?? 0,
      countries: r.countries ?? 0,
      specialDays: r.special_days ?? 0,
      sharedMoods: r.shared_moods ?? 0,
    };
  }

  // ───────── Tiempo real ─────────
  subscribe(ctx: { spaceId: string; userId: string }, onEvent: (e: RealtimeEvent) => void, onStatus: (s: ConnectionStatus) => void) {
    onStatus('connecting');
    const bySpace: RealtimeTable[] = ['mood_entries', 'mood_gestures', 'anger_alerts', 'notes', 'memories', 'space_members'];
    let ch: RealtimeChannel = this.sb.channel(`lovi:${ctx.spaceId}:${ctx.userId}`);
    for (const table of bySpace) {
      ch = ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `space_id=eq.${ctx.spaceId}` }, () => onEvent({ table }));
    }
    ch = ch
      .on('postgres_changes', { event: '*', schema: 'public', table: 'spaces', filter: `id=eq.${ctx.spaceId}` }, () => onEvent({ table: 'spaces' }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'topic_prefs' }, () => onEvent({ table: 'topic_prefs' }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${ctx.userId}` }, (p) =>
        onEvent({ table: 'notifications', kind: (p.new as Row)?.kind }),
      );
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') onStatus('online');
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') onStatus('offline');
    });
    const goOffline = () => onStatus('offline');
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('offline', goOffline);
      void this.sb.removeChannel(ch);
    };
  }
}
