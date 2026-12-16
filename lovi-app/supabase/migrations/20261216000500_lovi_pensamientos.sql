-- lovi · pensamiento breve junto al avatar («¿En qué piensas?»).
-- Vive en la pertenencia al espacio: al desvincularse deja de ser visible para la otra persona.

alter table public.space_members
  add column if not exists thought text check (char_length(thought) between 1 and 80),
  add column if not exists thought_at timestamptz;

create or replace function public.set_thought(p_text text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
  v_text text := nullif(btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g')), '');
begin
  if v_space is null then raise exception 'no_space'; end if;
  if char_length(v_text) > 80 then raise exception 'too_long'; end if;
  update public.space_members
     set thought = v_text, thought_at = case when v_text is null then null else now() end
   where space_id = v_space and user_id = v_uid and left_at is null;
  return jsonb_build_object('thought', v_text);
end;
$$;

revoke all on function public.set_thought(text) from public, anon;
grant execute on function public.set_thought(text) to authenticated;

-- Preferencia de temas propia (consentimiento individual; los sensibles necesitan el sí de ambos).
create or replace function public.set_topic_pref(p_topic text, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
begin
  if not exists (select 1 from public.topics where id = p_topic) then raise exception 'not_found'; end if;
  insert into public.topic_prefs (user_id, topic, enabled, updated_at)
  values (v_uid, p_topic, coalesce(p_enabled, false), now())
  on conflict (user_id, topic) do update set enabled = excluded.enabled, updated_at = now();
end;
$$;

revoke all on function public.set_topic_pref(text, boolean) from public, anon;
grant execute on function public.set_topic_pref(text, boolean) to authenticated;

-- El contexto incluye el pensamiento de cada miembro del espacio actual.
create or replace function public.ensure_account(p_timezone text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid;
  v_partner uuid;
  v_tz text := case when private.valid_timezone(p_timezone) then p_timezone else 'Europe/Madrid' end;
begin
  perform pg_advisory_xact_lock(hashtextextended('account:' || v_uid::text, 0));
  insert into public.profiles (id) values (v_uid) on conflict (id) do nothing;
  insert into public.member_settings (user_id) values (v_uid) on conflict (user_id) do nothing;

  v_space := public.current_space_id();
  if v_space is null then
    insert into public.spaces (created_by, timezone) values (v_uid, v_tz) returning id into v_space;
    insert into public.space_members (space_id, user_id) values (v_space, v_uid);
  end if;

  select m.user_id into v_partner
  from public.space_members m
  where m.space_id = v_space and m.left_at is null and m.user_id <> v_uid
  limit 1;

  return jsonb_build_object(
    'me', private.profile_json(v_uid)
          || (select jsonb_build_object('thought', m.thought, 'thought_at', m.thought_at)
              from public.space_members m where m.space_id = v_space and m.user_id = v_uid),
    'space', private.space_json(v_space),
    'partner', case when v_partner is null then null else
          private.profile_json(v_partner)
          || (select jsonb_build_object('thought', m.thought, 'thought_at', m.thought_at)
              from public.space_members m where m.space_id = v_space and m.user_id = v_partner) end
  );
end;
$$;
