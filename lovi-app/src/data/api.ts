import type {
  ActivityView,
  AlertNeed,
  AngerAlert,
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
  RealtimeEvent,
  Settings,
  Space,
  Stats,
  TopicPrefs,
  WidgetId,
} from './types';

/** Contrato común del servidor real (Supabase) y del modo demo aislado. */
export interface LoviApi {
  readonly mode: 'supabase' | 'demo';

  // Sesión
  currentUserId(): Promise<string | null>;
  onAuthChange(cb: (uid: string | null) => void): () => void;
  sendMagicLink(email: string, redirectTo: string): Promise<void>;
  verifyEmailCode(email: string, code: string): Promise<void>;
  signOut(): Promise<void>;

  // Contexto y perfil
  ensureAccount(timezone: string): Promise<AppContext>;
  updateProfile(p: { displayName?: string; avatarSeed?: number; avatarPath?: string | null; onboarded?: boolean }): Promise<void>;
  uploadAvatar(blob: Blob): Promise<string>;
  markTipsSeen(): Promise<void>;
  setThought(text: string | null): Promise<void>;
  updateSpace(s: { timezone: string; relationshipStart: string | null; nextMeetingAt: string | null }): Promise<Space>;

  // Invitaciones y vínculo
  createInvite(): Promise<InviteCreated>;
  listMyInvites(): Promise<{ inviteId: string; linkExpiresAt: string; codeExpiresAt: string }[]>;
  revokeInvite(id: string): Promise<void>;
  previewInvite(input: { token?: string; code?: string }): Promise<InvitePreview>;
  acceptInvite(input: { token?: string; code?: string; archiveOwn: boolean }): Promise<void>;
  unlink(): Promise<void>;
  myArchive(): Promise<ArchiveEntry[]>;
  listArchivedMoods(): Promise<MoodEntry[]>;

  // Estados, gestos y enfados
  listMoods(sinceIso: string | null, limit: number): Promise<MoodEntry[]>;
  shareMood(input: { level: Level; need: Need | null; clientId: string }): Promise<MoodEntry>;
  listGestures(sinceIso: string): Promise<Gesture[]>;
  sendGesture(moodId: string): Promise<Gesture>;
  listActiveAlerts(): Promise<AngerAlert[]>;
  raiseAlert(input: { need: AlertNeed; clientId: string }): Promise<AngerAlert>;
  ackAlert(id: string): Promise<void>;
  resolveAlert(id: string): Promise<void>;

  // Actividades
  ensureDaily(): Promise<ActivityView[]>;
  listActivities(): Promise<ActivityView[]>;
  getActivity(id: string): Promise<ActivityView>;
  startActivity(promptId: string): Promise<string>;
  submitAnswer(input: AnswerInput): Promise<ActivityView>;
  uploadAnswerFile(activity: { id: string; spaceId: string }, blob: Blob, ext: 'png' | 'jpg'): Promise<string>;
  getTopicPrefs(): Promise<{ mine: TopicPrefs; partner: TopicPrefs | null }>;
  setTopicPref(topic: string, enabled: boolean): Promise<void>;

  // Notas
  listNotes(): Promise<Note[]>;
  createNote(input: { color: NoteColor; doc: NoteDoc }): Promise<Note>;
  updateNote(id: string, input: { color: NoteColor; doc: NoteDoc }): Promise<Note>;
  deleteNote(id: string): Promise<void>;
  setFeaturedNote(id: string | null): Promise<void>;

  // Recuerdos
  listMemories(): Promise<Memory[]>;
  saveMemory(input: MemoryInput, isNew: boolean): Promise<Memory>;
  deleteMemory(id: string): Promise<void>;
  uploadMemoryPhoto(memory: { id: string; spaceId: string }, blob: Blob): Promise<string>;

  // Archivos privados: URL temporal firmada (nunca pública)
  fileUrl(path: string, bucket?: 'lovi-privado' | 'avatares'): Promise<string>;

  // Avisos
  listNotices(): Promise<Notice[]>;
  markNoticesRead(ids: string[]): Promise<void>;

  // Ajustes, distancia y estadísticas
  getSettings(): Promise<Settings>;
  setWidgets(widgets: WidgetId[]): Promise<void>;
  setCity(c: { name: string; country: string | null; lat: number; lon: number } | null, share: boolean): Promise<void>;
  getDistance(): Promise<DistanceState>;
  getStats(): Promise<Stats>;

  // Tiempo real
  subscribe(
    ctx: { spaceId: string; userId: string },
    onEvent: (e: RealtimeEvent) => void,
    onStatus: (s: ConnectionStatus) => void,
  ): () => void;
}

/** Controles extra que solo existen en el modo demo (dos perfiles ficticios en este navegador). */
export interface DemoControls {
  demoPeople(): { id: string; name: string; seed: number }[];
  signInAs(uid: string): Promise<void>;
  resetDemo(kind: 'pareja' | 'vacio'): Promise<void>;
  setOffline(v: boolean): void;
  isOffline(): boolean;
}

let current: LoviApi | null = null;

export function setApi(api: LoviApi) {
  current = api;
}

export function api(): LoviApi {
  if (!current) throw new Error('API no inicializada');
  return current;
}

export function demoControls(): DemoControls | null {
  return current?.mode === 'demo' ? (current as unknown as DemoControls) : null;
}
