export type Level = 1 | 2 | 3 | 4 | 5;
export type Need = 'abrazo' | 'rato' | 'escucha' | 'espacio';
export type AlertNeed = 'hablar' | 'rato' | 'saber';
export type Format = 'conversacion' | 'quien' | 'esto' | 'nunca' | 'foto' | 'dibujo';
export type NoteColor = 'melocoton' | 'lavanda' | 'menta' | 'rosa' | 'limon';
export type WidgetId = 'tiempo' | 'encuentro' | 'nota' | 'distancia';

export interface Profile {
  id: string;
  displayName: string;
  avatarSeed: number;
  avatarPath: string | null;
  onboardedAt: string | null;
  tipsSeenAt: string | null;
  thought: string | null;
  thoughtAt: string | null;
}

export interface Space {
  id: string;
  status: 'open' | 'closed';
  timezone: string;
  createdBy: string;
  relationshipStart: string | null; // YYYY-MM-DD
  nextMeetingAt: string | null; // ISO
  featuredNoteId: string | null;
  createdAt: string;
}

export interface AppContext {
  me: Profile;
  space: Space;
  partner: Profile | null;
}

export interface MoodEntry {
  id: string;
  spaceId: string;
  authorId: string;
  level: Level;
  need: Need | null;
  clientId: string;
  createdAt: string;
}

export interface Gesture {
  id: string;
  moodId: string;
  fromUser: string;
  toUser: string;
  kind: Need;
  createdAt: string;
}

export interface AngerAlert {
  id: string;
  spaceId: string;
  authorId: string;
  need: AlertNeed;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
}

export interface Prompt {
  id: string;
  format: Format;
  topic: string;
  text: string;
  optionA?: string | null;
  optionB?: string | null;
}

export interface Answer {
  id: string;
  authorId: string;
  status: 'answered' | 'skipped';
  textValue: string | null;
  choice: string | null;
  filePath: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityView {
  id: string;
  spaceId: string;
  day: string | null;
  slot: 'conversacion' | 'juego' | null;
  createdAt: string;
  completedAt: string | null;
  prompt: Prompt;
  mine: Answer | null;
  partnerAnswered: boolean;
  revealed: boolean;
  partner: Answer | null;
}

export interface AnswerInput {
  activityId: string;
  status: 'answered' | 'skipped';
  text?: string | null;
  choice?: string | null;
  filePath?: string | null;
  note?: string | null;
}

export type Inline = { x: string; b?: boolean; i?: boolean; u?: boolean };
export type Block = { t: 'p' | 'h'; c: Inline[] } | { t: 'ul' | 'ol'; items: Inline[][] };
export type NoteDoc = Block[];

export interface Note {
  id: string;
  spaceId: string;
  authorId: string;
  color: NoteColor;
  doc: NoteDoc;
  createdAt: string;
  updatedAt: string;
}

export interface Place {
  name: string;
  countryCode: string | null;
  lat: number | null;
  lon: number | null;
}

export interface Memory {
  id: string;
  spaceId: string;
  authorId: string;
  kind: 'recuerdo' | 'especial';
  title: string;
  body: string;
  happenedOn: string; // YYYY-MM-DD
  happenedTime: string | null; // HH:MM
  photoPath: string | null;
  place: Place | null;
  createdAt: string;
  updatedAt: string;
}

export type MemoryInput = Omit<Memory, 'spaceId' | 'authorId' | 'createdAt' | 'updatedAt' | 'photoPath'> & {
  photoPath: string | null;
};

export type NoticeKind =
  | 'gesture'
  | 'alert'
  | 'alert_ack'
  | 'alert_resolved'
  | 'note'
  | 'memory'
  | 'activity_answer'
  | 'activity_revealed'
  | 'partner_joined'
  | 'unlinked';

export interface Notice {
  id: string;
  kind: NoticeKind;
  actorId: string | null;
  refId: string | null;
  data: Record<string, unknown>;
  createdAt: string;
  readAt: string | null;
  invalidAt: string | null;
}

export interface InviteCreated {
  inviteId: string;
  token: string;
  code: string;
  linkExpiresAt: string;
  codeExpiresAt: string;
}

export interface InvitePreview {
  inviteId: string;
  inviter: { displayName: string; avatarSeed: number };
  ownDataCount: number;
}

export interface Settings {
  widgets: WidgetId[];
  cityName: string | null;
  cityCountry: string | null;
  cityLat: number | null;
  cityLon: number | null;
  shareCity: boolean;
}

export type DistanceState =
  | { state: 'ok'; km: number }
  | { state: 'no_partner' | 'mine_off' | 'partner_off' };

export interface Stats {
  daysTogether: number | null;
  activitiesCompleted: number;
  memories: number;
  countries: number;
  specialDays: number;
  sharedMoods: number;
}

export interface ArchiveEntry {
  spaceId: string;
  closedAt: string;
  closedReason: 'unlinked' | 'archived' | null;
  moods: number;
  notes: number;
  memories: number;
  answers: number;
}

export type TopicPrefs = Record<string, boolean>;

export type RealtimeTable =
  | 'mood_entries'
  | 'mood_gestures'
  | 'anger_alerts'
  | 'notes'
  | 'memories'
  | 'notifications'
  | 'space_members'
  | 'spaces'
  | 'topic_prefs'
  | 'activities';

export interface RealtimeEvent {
  table: RealtimeTable;
  kind?: NoticeKind;
}

export type ConnectionStatus = 'connecting' | 'online' | 'offline';
