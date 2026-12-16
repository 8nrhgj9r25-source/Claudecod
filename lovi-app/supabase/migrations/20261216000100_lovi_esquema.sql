-- lovi · esquema base, privacidad por fila y funciones auxiliares
-- Todas las horas se guardan en UTC (timestamptz). El «día» se calcula con la zona común de la pareja.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;

-- Secretos de servidor: nunca salen de la base de datos.
create table if not exists private.app_secrets (
  name text primary key,
  value bytea not null
);
insert into private.app_secrets (name, value)
values ('invite_code_key', extensions.gen_random_bytes(32))
on conflict (name) do nothing;

-- ───────────────────────── Catálogo ─────────────────────────
create table public.topics (
  id text primary key check (id ~ '^[a-z]{2,20}$'),
  name text not null,
  sensitive boolean not null default false,
  sort integer not null default 0
);

create table public.prompts (
  id text primary key check (id ~ '^[a-z]+-[0-9]{2,3}$'),
  format text not null check (format in ('conversacion','quien','esto','nunca','foto','dibujo')),
  topic text not null references public.topics(id),
  text text not null check (char_length(text) between 5 and 280),
  option_a text check (char_length(option_a) <= 60),
  option_b text check (char_length(option_b) <= 60),
  sort integer not null default 0,
  active boolean not null default true,
  check ((format = 'esto') = (option_a is not null and option_b is not null))
);

-- ───────────────────────── Personas y espacios ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  avatar_seed integer not null default (floor(random() * 1000000))::integer check (avatar_seed between 0 and 999999),
  avatar_path text check (avatar_path is null or (char_length(avatar_path) < 200 and avatar_path like id::text || '/%')),
  onboarded_at timestamptz,
  tips_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'open' check (status in ('open','closed')),
  closed_reason text check (closed_reason in ('unlinked','archived')),
  closed_at timestamptz,
  timezone text not null default 'Europe/Madrid' check (char_length(timezone) between 1 and 64),
  relationship_start date,
  next_meeting_at timestamptz,
  featured_note_id uuid,
  created_at timestamptz not null default now(),
  check ((status = 'closed') = (closed_at is not null))
);

create table public.space_members (
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (space_id, user_id)
);
-- Nunca dos espacios activos por cuenta, ni siquiera con aceptaciones simultáneas.
create unique index space_members_one_active on public.space_members(user_id) where left_at is null;
create index space_members_space on public.space_members(space_id) where left_at is null;

-- Invitaciones: solo se guardan identificadores derivados (hash del enlace, HMAC del código).
create table private.invites (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  token_hash bytea not null unique,
  code_hash bytea not null,
  link_expires_at timestamptz not null,
  code_expires_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index invites_code_pending on private.invites(code_hash) where status = 'pending';
create index invites_space on private.invites(space_id) where status = 'pending';

create table private.invite_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  succeeded boolean not null,
  created_at timestamptz not null default now()
);
create index invite_attempts_user on private.invite_attempts(user_id, created_at desc);

-- ───────────────────────── Estados, gestos y enfados ─────────────────────────
create table public.mood_entries (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  level smallint not null check (level between 1 and 5),
  need text check (need in ('abrazo','rato','escucha','espacio')),
  client_id uuid not null,
  created_at timestamptz not null default now(),
  unique (author_id, client_id)
);
create index mood_entries_space_time on public.mood_entries(space_id, created_at desc);
create index mood_entries_author_time on public.mood_entries(author_id, created_at desc);

create table public.mood_gestures (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  mood_id uuid not null references public.mood_entries(id) on delete cascade,
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('abrazo','rato','escucha','espacio')),
  created_at timestamptz not null default now(),
  unique (mood_id, from_user),
  check (from_user <> to_user)
);
create index mood_gestures_space on public.mood_gestures(space_id, created_at desc);

create table public.anger_alerts (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  need text not null check (need in ('hablar','rato','saber')),
  client_id uuid not null,
  created_at timestamptz not null default now(),
  acknowledged_by uuid references auth.users(id) on delete set null,
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  unique (author_id, client_id),
  check (acknowledged_by is null or acknowledged_by <> author_id)
);
-- Una alerta activa por autor; dos personas pueden tener la suya a la vez.
create unique index anger_alerts_one_active on public.anger_alerts(space_id, author_id) where resolved_at is null;

-- ───────────────────────── Preferencias ─────────────────────────
create table public.topic_prefs (
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null references public.topics(id) on delete cascade,
  enabled boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, topic)
);

create table public.member_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  widgets jsonb not null default '["tiempo","encuentro","nota"]'::jsonb
    check (jsonb_typeof(widgets) = 'array' and jsonb_array_length(widgets) <= 6),
  city_name text check (char_length(city_name) <= 80),
  city_country text check (city_country ~ '^[A-Z]{2}$'),
  city_lat double precision check (city_lat between -90 and 90),
  city_lon double precision check (city_lon between -180 and 180),
  share_city boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Actividades y respuestas ─────────────────────────
create table public.space_activities (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  prompt_id text not null references public.prompts(id),
  day date,
  slot text check (slot in ('conversacion','juego')),
  started_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (space_id, prompt_id),
  check ((day is null) = (slot is null))
);
create unique index space_activities_daily on public.space_activities(space_id, day, slot) where day is not null;

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.space_activities(id) on delete cascade,
  space_id uuid not null references public.spaces(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('answered','skipped')),
  text_value text check (char_length(text_value) <= 2000),
  choice text check (choice in ('a','b','yo','pareja','si','no')),
  file_path text check (char_length(file_path) < 300),
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (activity_id, author_id)
);
create index answers_space on public.answers(space_id);

-- ───────────────────────── Notas, recuerdos y avisos ─────────────────────────
-- El contenido de las notas es un documento estructurado (no HTML): bloques y fragmentos con formato.
create or replace function public.note_doc_valid(p_doc jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  b jsonb;
  item jsonb;
  frag jsonb;
  frags jsonb;
  total integer := 0;
begin
  if p_doc is null or jsonb_typeof(p_doc) <> 'array' or jsonb_array_length(p_doc) > 200 then
    return false;
  end if;
  for b in select * from jsonb_array_elements(p_doc) loop
    if jsonb_typeof(b) <> 'object' or not (b ?& array['t']) then return false; end if;
    if (select count(*) from jsonb_object_keys(b) k where k not in ('t','c','items')) > 0 then return false; end if;
    if b->>'t' in ('p','h') then
      if jsonb_typeof(b->'c') <> 'array' or b ? 'items' then return false; end if;
      frags := jsonb_build_array(b->'c');
    elsif b->>'t' in ('ul','ol') then
      if jsonb_typeof(b->'items') <> 'array' or b ? 'c' or jsonb_array_length(b->'items') > 100 then return false; end if;
      frags := b->'items';
    else
      return false;
    end if;
    for item in select * from jsonb_array_elements(frags) loop
      if jsonb_typeof(item) <> 'array' or jsonb_array_length(item) > 200 then return false; end if;
      for frag in select * from jsonb_array_elements(item) loop
        if jsonb_typeof(frag) <> 'object' or jsonb_typeof(frag->'x') <> 'string' then return false; end if;
        if (select count(*) from jsonb_object_keys(frag) k where k not in ('x','b','i','u')) > 0 then return false; end if;
        if (frag ? 'b' and jsonb_typeof(frag->'b') <> 'boolean')
          or (frag ? 'i' and jsonb_typeof(frag->'i') <> 'boolean')
          or (frag ? 'u' and jsonb_typeof(frag->'u') <> 'boolean') then
          return false;
        end if;
        total := total + char_length(frag->>'x');
      end loop;
    end loop;
  end loop;
  return total <= 8000;
end;
$$;

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  color text not null default 'melocoton' check (color in ('melocoton','lavanda','menta','rosa','limon')),
  doc jsonb not null check (public.note_doc_valid(doc)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notes_space on public.notes(space_id, updated_at desc);

alter table public.spaces
  add constraint spaces_featured_note_fk foreign key (featured_note_id) references public.notes(id) on delete set null;

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('recuerdo','especial')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 4000),
  happened_on date not null,
  happened_time time,
  photo_path text check (char_length(photo_path) < 300),
  place_name text check (char_length(place_name) <= 120),
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  lat double precision check (lat between -90 and 90),
  lon double precision check (lon between -180 and 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((lat is null) = (lon is null))
);
create index memories_space on public.memories(space_id, happened_on desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('gesture','alert','alert_ack','alert_resolved','note','memory',
                                     'activity_answer','activity_revealed','partner_joined','unlinked')),
  ref_id uuid,
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  invalid_at timestamptz
);
create index notifications_user on public.notifications(user_id, created_at desc);
create index notifications_ref on public.notifications(ref_id);

-- ───────────────────────── Funciones auxiliares de pertenencia ─────────────────────────
create or replace function public.current_space_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.space_id
  from public.space_members m
  join public.spaces s on s.id = m.space_id
  where m.user_id = auth.uid() and m.left_at is null and s.status = 'open'
  limit 1
$$;

create or replace function public.is_member(p_space uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.space_members m
    join public.spaces s on s.id = m.space_id
    where m.space_id = p_space and m.user_id = auth.uid() and m.left_at is null and s.status = 'open'
  )
$$;

create or replace function public.was_member(p_space uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.space_members m where m.space_id = p_space and m.user_id = auth.uid())
$$;

create or replace function public.is_partner(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_user is not null and p_user <> auth.uid() and exists (
    select 1
    from public.space_members a
    join public.space_members b on b.space_id = a.space_id
    join public.spaces s on s.id = a.space_id
    where a.user_id = auth.uid() and b.user_id = p_user
      and a.left_at is null and b.left_at is null and s.status = 'open'
  )
$$;

-- ¿Han respondido ambas personas? Solo responde a quien pertenece al espacio de la actividad.
create or replace function public.activity_revealed(p_activity uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.space_activities sa
    where sa.id = p_activity and public.is_member(sa.space_id)
      and (select count(*) from public.answers a
           where a.activity_id = sa.id and a.status = 'answered') = 2
  )
$$;

create or replace function public.topic_active_for_space(p_space uuid, p_topic text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(bool_and(coalesce(tp.enabled, not t.sensitive)), false)
  from public.space_members m
  join public.topics t on t.id = p_topic
  left join public.topic_prefs tp on tp.user_id = m.user_id and tp.topic = t.id
  where m.space_id = p_space and m.left_at is null
$$;

-- ───────────────────────── Marcas de tiempo ─────────────────────────
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles for each row execute function private.touch_updated_at();
create trigger notes_touch before update on public.notes for each row execute function private.touch_updated_at();
create trigger memories_touch before update on public.memories for each row execute function private.touch_updated_at();
create trigger member_settings_touch before update on public.member_settings for each row execute function private.touch_updated_at();

-- ───────────────────────── Privacidad por fila ─────────────────────────
alter table public.topics enable row level security;
alter table public.prompts enable row level security;
alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.mood_entries enable row level security;
alter table public.mood_gestures enable row level security;
alter table public.anger_alerts enable row level security;
alter table public.topic_prefs enable row level security;
alter table public.member_settings enable row level security;
alter table public.space_activities enable row level security;
alter table public.answers enable row level security;
alter table public.notes enable row level security;
alter table public.memories enable row level security;
alter table public.notifications enable row level security;

create policy topics_read on public.topics for select to authenticated using (true);
create policy prompts_read on public.prompts for select to authenticated using (active);

create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_partner(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy spaces_read on public.spaces for select to authenticated
  using (public.was_member(id));

create policy members_read on public.space_members for select to authenticated
  using (user_id = auth.uid() or public.is_member(space_id));

-- Cada persona conserva sus propias aportaciones aunque el espacio se cierre.
create policy moods_read on public.mood_entries for select to authenticated
  using (author_id = auth.uid() or public.is_member(space_id));

create policy gestures_read on public.mood_gestures for select to authenticated
  using (from_user = auth.uid() or public.is_member(space_id));

create policy alerts_read on public.anger_alerts for select to authenticated
  using (author_id = auth.uid() or public.is_member(space_id));

create policy topic_prefs_read on public.topic_prefs for select to authenticated
  using (user_id = auth.uid() or public.is_partner(user_id));
create policy topic_prefs_insert on public.topic_prefs for insert to authenticated
  with check (user_id = auth.uid());
create policy topic_prefs_update on public.topic_prefs for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy settings_read on public.member_settings for select to authenticated
  using (user_id = auth.uid());

create policy activities_read on public.space_activities for select to authenticated
  using (public.is_member(space_id)
         or exists (select 1 from public.answers a where a.activity_id = id and a.author_id = auth.uid()));

-- Regla de revelado: tu respuesta siempre; la de tu pareja solo cuando ambas han respondido.
create policy answers_read on public.answers for select to authenticated
  using (author_id = auth.uid() or (public.is_member(space_id) and public.activity_revealed(activity_id)));

create policy notes_read on public.notes for select to authenticated
  using (author_id = auth.uid() or public.is_member(space_id));
create policy notes_insert on public.notes for insert to authenticated
  with check (author_id = auth.uid() and public.is_member(space_id));
create policy notes_update on public.notes for update to authenticated
  using (author_id = auth.uid() and public.is_member(space_id))
  with check (author_id = auth.uid() and public.is_member(space_id));
create policy notes_delete on public.notes for delete to authenticated
  using (author_id = auth.uid());

create policy memories_read on public.memories for select to authenticated
  using (author_id = auth.uid() or public.is_member(space_id));
create policy memories_insert on public.memories for insert to authenticated
  with check (author_id = auth.uid() and public.is_member(space_id));
create policy memories_update on public.memories for update to authenticated
  using (author_id = auth.uid() and public.is_member(space_id))
  with check (author_id = auth.uid() and public.is_member(space_id));
create policy memories_delete on public.memories for delete to authenticated
  using (author_id = auth.uid());

create policy notifications_read on public.notifications for select to authenticated
  using (user_id = auth.uid() and public.is_member(space_id));
create policy notifications_mark on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
