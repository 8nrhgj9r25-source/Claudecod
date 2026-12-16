-- lovi · permisos mínimos, almacenamiento privado y tiempo real

-- ───────────────────────── Permisos de tablas ─────────────────────────
-- Supabase concede por defecto todo a anon/authenticated: lo retiramos y damos solo lo necesario.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

grant usage on schema public to authenticated;

grant select on public.topics, public.prompts, public.profiles, public.spaces, public.space_members,
                public.mood_entries, public.mood_gestures, public.anger_alerts, public.topic_prefs,
                public.member_settings, public.space_activities, public.answers, public.notes,
                public.memories, public.notifications
  to authenticated;

grant update (display_name, avatar_seed, avatar_path, onboarded_at) on public.profiles to authenticated;
grant insert (user_id, topic, enabled), update (enabled, updated_at) on public.topic_prefs to authenticated;
grant insert (id, space_id, author_id, color, doc), update (color, doc), delete on public.notes to authenticated;
grant insert (id, space_id, author_id, kind, title, body, happened_on, happened_time, photo_path, place_name, country_code, lat, lon),
      update (kind, title, body, happened_on, happened_time, photo_path, place_name, country_code, lat, lon),
      delete
  on public.memories to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Funciones que la app puede llamar (todas comprueban la sesión dentro).
grant execute on function
  public.ensure_account(text), public.update_space(text, date, timestamptz),
  public.create_invite(), public.list_my_invites(), public.revoke_invite(uuid),
  public.preview_invite(text, text), public.accept_invite(text, text, boolean), public.unlink_partner(),
  public.share_mood(integer, text, uuid), public.send_gesture(uuid),
  public.raise_alert(text, uuid), public.ack_alert(uuid), public.resolve_alert(uuid),
  public.activity_view(uuid), public.list_activities(), public.ensure_daily(), public.start_activity(text),
  public.submit_answer(uuid, text, text, text, text, text), public.mark_tips_seen(),
  public.set_featured_note(uuid), public.set_city(text, text, double precision, double precision, boolean),
  public.set_widgets(jsonb), public.get_distance(), public.get_stats(), public.my_archive()
to authenticated;

-- Funciones usadas por las políticas: devuelven solo verdadero/falso para quien pregunta.
grant execute on function
  public.current_space_id(), public.is_member(uuid), public.was_member(uuid), public.is_partner(uuid),
  public.activity_revealed(uuid), public.topic_active_for_space(uuid, text), public.note_doc_valid(jsonb)
to authenticated;

-- ───────────────────────── Almacenamiento privado ─────────────────────────
-- Rutas:  lovi-privado/{espacio}/{respuestas|recuerdos}/{actividad|recuerdo}/{autor}/{archivo}
--         avatares/{usuario}/{archivo}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lovi-privado', 'lovi-privado', false, 8388608, array['image/jpeg','image/png','image/webp']),
       ('avatares', 'avatares', false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
                               allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.storage_path_parts(p_name text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case
    when p_name ~ '^[0-9a-f-]{36}/(respuestas|recuerdos)/[0-9a-f-]{36}/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$'
    then string_to_array(p_name, '/')
    else null end
$$;

create or replace function public.storage_can_write(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  parts text[] := public.storage_path_parts(p_name);
begin
  if parts is null or parts[4] <> auth.uid()::text or not public.is_member(parts[1]::uuid) then
    return false;
  end if;
  if parts[2] = 'respuestas' then
    return exists (select 1 from public.space_activities sa where sa.id = parts[3]::uuid and sa.space_id = parts[1]::uuid)
       and not public.activity_revealed(parts[3]::uuid);
  end if;
  return true;
end;
$$;

-- Lectura: lo propio siempre; lo ajeno solo si se comparte espacio y, en respuestas, tras el revelado.
create or replace function public.storage_can_read(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  parts text[] := public.storage_path_parts(p_name);
begin
  if parts is null then return false; end if;
  if parts[4] = auth.uid()::text then return true; end if;
  if not public.is_member(parts[1]::uuid) then return false; end if;
  if parts[2] = 'respuestas' then
    return public.activity_revealed(parts[3]::uuid)
       and exists (select 1 from public.answers a where a.activity_id = parts[3]::uuid
                   and a.author_id = parts[4]::uuid and a.file_path = p_name);
  end if;
  return exists (select 1 from public.memories m where m.id = parts[3]::uuid and m.space_id = parts[1]::uuid
                 and m.author_id = parts[4]::uuid);
end;
$$;

create or replace function public.avatar_can_read(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_name ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$'
     and (split_part(p_name, '/', 1) = auth.uid()::text or public.is_partner(split_part(p_name, '/', 1)::uuid))
$$;

revoke all on function public.storage_path_parts(text), public.storage_can_write(text),
                       public.storage_can_read(text), public.avatar_can_read(text) from public, anon;
grant execute on function public.storage_path_parts(text), public.storage_can_write(text),
                          public.storage_can_read(text), public.avatar_can_read(text) to authenticated;

drop policy if exists lovi_privado_insert on storage.objects;
drop policy if exists lovi_privado_select on storage.objects;
drop policy if exists lovi_privado_delete on storage.objects;
drop policy if exists avatares_insert on storage.objects;
drop policy if exists avatares_select on storage.objects;
drop policy if exists avatares_delete on storage.objects;

create policy lovi_privado_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'lovi-privado' and public.storage_can_write(name));
create policy lovi_privado_select on storage.objects for select to authenticated
  using (bucket_id = 'lovi-privado' and public.storage_can_read(name));
create policy lovi_privado_delete on storage.objects for delete to authenticated
  using (bucket_id = 'lovi-privado' and split_part(name, '/', 4) = auth.uid()::text);

create policy avatares_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatares' and split_part(name, '/', 1) = auth.uid()::text
              and name ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$');
create policy avatares_select on storage.objects for select to authenticated
  using (bucket_id = 'avatares' and public.avatar_can_read(name));
create policy avatares_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatares' and split_part(name, '/', 1) = auth.uid()::text);

-- ───────────────────────── Tiempo real ─────────────────────────
-- Solo tablas cuyo acceso por fila ya está protegido. Las respuestas NO se publican:
-- la app se entera por avisos sin contenido y vuelve a pedir la vista protegida.
do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['mood_entries','mood_gestures','anger_alerts','notes','memories','notifications',
                             'space_members','spaces','topic_prefs'] loop
      begin
        execute format('alter publication supabase_realtime add table public.%I', t);
      exception when duplicate_object then
        null;
      end;
    end loop;
  end if;
end;
$$;
