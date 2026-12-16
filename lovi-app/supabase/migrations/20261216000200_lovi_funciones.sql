-- lovi · funciones del servidor (RPC). Todas comprueban sesión, pertenencia y autoría.
-- Errores: se lanzan con códigos estables en el mensaje (p. ej. 'invite_invalid') que la app traduce.

create or replace function private.require_user()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  v uuid := auth.uid();
begin
  if v is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return v;
end;
$$;

create or replace function private.notify_partners(p_space uuid, p_actor uuid, p_kind text, p_ref uuid, p_data jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (space_id, user_id, actor_id, kind, ref_id, data)
  select p_space, m.user_id, p_actor, p_kind, p_ref, coalesce(p_data, '{}'::jsonb)
  from public.space_members m
  where m.space_id = p_space and m.left_at is null and m.user_id <> p_actor
$$;

create or replace function private.space_json(p_space uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id, 'status', s.status, 'timezone', s.timezone, 'created_by', s.created_by,
    'relationship_start', s.relationship_start, 'next_meeting_at', s.next_meeting_at,
    'featured_note_id', s.featured_note_id, 'created_at', s.created_at,
    'today', (now() at time zone s.timezone)::date
  )
  from public.spaces s where s.id = p_space
$$;

create or replace function private.profile_json(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', p.id, 'display_name', p.display_name, 'avatar_seed', p.avatar_seed,
                            'avatar_path', p.avatar_path, 'onboarded_at', p.onboarded_at, 'tips_seen_at', p.tips_seen_at)
  from public.profiles p where p.id = p_user
$$;

create or replace function private.valid_timezone(p_tz text)
returns boolean
language plpgsql
stable
set search_path = ''
as $$
begin
  if p_tz is null or char_length(p_tz) > 64 then return false; end if;
  perform now() at time zone p_tz;
  return true;
exception when others then
  return false;
end;
$$;

-- ───────────────────────── Cuenta y contexto ─────────────────────────
-- Crea perfil, ajustes y un espacio individual si la persona no tiene ninguno abierto.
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
    'me', private.profile_json(v_uid),
    'space', private.space_json(v_space),
    'partner', case when v_partner is null then null else private.profile_json(v_partner) end
  );
end;
$$;

create or replace function public.update_space(p_timezone text, p_relationship_start date, p_next_meeting_at timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
begin
  if v_space is null then raise exception 'no_space'; end if;
  if not private.valid_timezone(p_timezone) then raise exception 'invalid_timezone'; end if;
  if p_relationship_start is not null and p_relationship_start > (now() at time zone p_timezone)::date then
    raise exception 'invalid_date';
  end if;
  update public.spaces
     set timezone = p_timezone, relationship_start = p_relationship_start, next_meeting_at = p_next_meeting_at
   where id = v_space;
  return private.space_json(v_space);
end;
$$;

-- ───────────────────────── Invitaciones ─────────────────────────
create or replace function private.check_attempts(p_uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from private.invite_attempts a
      where a.user_id = p_uid and not a.succeeded and a.created_at > now() - interval '15 minutes') >= 8 then
    raise exception 'too_many_attempts';
  end if;
end;
$$;

create or replace function private.find_invite(p_token text, p_code text, p_lock boolean)
returns private.invites
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv private.invites;
  v_key bytea;
begin
  if p_token is not null then
    if p_token !~ '^[A-Za-z0-9_-]{32}$' then return null; end if;
    if p_lock then
      select * into v_inv from private.invites
       where token_hash = extensions.digest(decode(translate(p_token, '-_', '+/'), 'base64'), 'sha256')
       for update;
    else
      select * into v_inv from private.invites
       where token_hash = extensions.digest(decode(translate(p_token, '-_', '+/'), 'base64'), 'sha256');
    end if;
    return v_inv;
  end if;
  if p_code is not null then
    if p_code !~ '^[0-9]{8}$' then return null; end if;
    select value into v_key from private.app_secrets where name = 'invite_code_key';
    if p_lock then
      select * into v_inv from private.invites
       where code_hash = extensions.hmac(convert_to(p_code, 'UTF8'), v_key, 'sha256') and status = 'pending'
       for update;
    else
      select * into v_inv from private.invites
       where code_hash = extensions.hmac(convert_to(p_code, 'UTF8'), v_key, 'sha256') and status = 'pending';
    end if;
    return v_inv;
  end if;
  return null;
end;
$$;

-- Valida una invitación y devuelve el error estable, o null si se puede aceptar.
create or replace function private.invite_problem(v_inv private.invites, p_by_code boolean, p_uid uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if v_inv.id is null then
    return case when p_by_code then 'code_invalid' else 'invite_invalid' end;
  end if;
  if v_inv.status = 'accepted' then return case when p_by_code then 'code_invalid' else 'invite_used' end; end if;
  if v_inv.status = 'revoked' then return case when p_by_code then 'code_invalid' else 'invite_revoked' end; end if;
  if p_by_code and v_inv.code_expires_at <= now() then return 'code_invalid'; end if;
  if not p_by_code and v_inv.link_expires_at <= now() then return 'invite_expired'; end if;
  if v_inv.created_by = p_uid then return 'self_invite'; end if;
  return null;
end;
$$;

create or replace function private.own_data_count(p_space uuid, p_uid uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (select count(*) from public.mood_entries where space_id = p_space and author_id = p_uid)::integer
       + (select count(*) from public.notes where space_id = p_space and author_id = p_uid)::integer
       + (select count(*) from public.memories where space_id = p_space and author_id = p_uid)::integer
       + (select count(*) from public.answers where space_id = p_space and author_id = p_uid)::integer
$$;

create or replace function public.create_invite()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
  v_token bytea;
  v_code text;
  v_key bytea;
  v_inv private.invites;
  v_tries integer := 0;
begin
  if v_space is null then raise exception 'no_space'; end if;
  perform 1 from public.spaces where id = v_space for update;
  if (select count(*) from public.space_members where space_id = v_space and left_at is null) >= 2 then
    raise exception 'already_linked';
  end if;
  -- Una invitación viva por espacio: las anteriores dejan de valer.
  update private.invites set status = 'revoked', revoked_at = now() where space_id = v_space and status = 'pending';
  select value into v_key from private.app_secrets where name = 'invite_code_key';
  v_token := extensions.gen_random_bytes(24);
  loop
    v_tries := v_tries + 1;
    v_code := lpad(((('x' || encode(extensions.gen_random_bytes(5), 'hex'))::bit(40)::bigint) % 100000000)::text, 8, '0');
    begin
      insert into private.invites (space_id, created_by, token_hash, code_hash, link_expires_at, code_expires_at)
      values (v_space, v_uid, extensions.digest(v_token, 'sha256'),
              extensions.hmac(convert_to(v_code, 'UTF8'), v_key, 'sha256'),
              now() + interval '24 hours', now() + interval '1 hour')
      returning * into v_inv;
      exit;
    exception when unique_violation then
      if v_tries > 5 then raise; end if;
    end;
  end loop;
  return jsonb_build_object(
    'invite_id', v_inv.id,
    'token', translate(encode(v_token, 'base64'), '+/', '-_'),
    'code', v_code,
    'link_expires_at', v_inv.link_expires_at,
    'code_expires_at', v_inv.code_expires_at
  );
end;
$$;

create or replace function public.list_my_invites()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('invite_id', i.id, 'link_expires_at', i.link_expires_at,
                                                'code_expires_at', i.code_expires_at, 'created_at', i.created_at)
                            order by i.created_at desc), '[]'::jsonb)
  from private.invites i
  where i.created_by = auth.uid() and i.space_id = public.current_space_id()
    and i.status = 'pending' and i.link_expires_at > now()
$$;

create or replace function public.revoke_invite(p_invite uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
begin
  update private.invites set status = 'revoked', revoked_at = now()
   where id = p_invite and created_by = v_uid and status = 'pending';
end;
$$;

create or replace function public.preview_invite(p_token text default null, p_code text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_inv private.invites;
  v_problem text;
  v_mine uuid := public.current_space_id();
  v_members integer := 0;
begin
  perform private.check_attempts(v_uid);
  v_inv := private.find_invite(p_token, p_code, false);
  v_problem := private.invite_problem(v_inv, p_token is null, v_uid);
  if v_problem is not null then
    if v_problem in ('invite_invalid','code_invalid') then
      insert into private.invite_attempts (user_id, succeeded) values (v_uid, false);
    end if;
    return jsonb_build_object('error', v_problem);
  end if;
  if v_mine is not null then
    select count(*) into v_members from public.space_members where space_id = v_mine and left_at is null;
  end if;
  if v_mine = v_inv.space_id then return jsonb_build_object('error', 'already_member'); end if;
  if v_members >= 2 then return jsonb_build_object('error', 'already_linked'); end if;
  return jsonb_build_object(
    'invite_id', v_inv.id,
    'inviter', (select jsonb_build_object('display_name', p.display_name, 'avatar_seed', p.avatar_seed)
                from public.profiles p where p.id = v_inv.created_by),
    'own_data_count', case when v_mine is null then 0 else private.own_data_count(v_mine, v_uid) end
  );
end;
$$;

-- Aceptación en una única transacción: bloquea la invitación, el espacio y la cuenta.
create or replace function public.accept_invite(p_token text default null, p_code text default null, p_archive_own boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_inv private.invites;
  v_problem text;
  v_old uuid;
  v_old_members integer;
  v_target public.spaces;
begin
  perform pg_advisory_xact_lock(hashtextextended('account:' || v_uid::text, 0));
  perform private.check_attempts(v_uid);

  v_inv := private.find_invite(p_token, p_code, true);
  v_problem := private.invite_problem(v_inv, p_token is null, v_uid);
  if v_problem is not null then
    if v_problem in ('invite_invalid','code_invalid') then
      insert into private.invite_attempts (user_id, succeeded) values (v_uid, false);
    end if;
    raise exception '%', v_problem;
  end if;

  select * into v_target from public.spaces where id = v_inv.space_id for update;
  if v_target.status <> 'open'
     or (select count(*) from public.space_members where space_id = v_target.id and left_at is null) <> 1 then
    raise exception 'invite_invalid';
  end if;

  v_old := public.current_space_id();
  if v_old = v_target.id then raise exception 'already_member'; end if;
  if v_old is not null then
    select count(*) into v_old_members from public.space_members where space_id = v_old and left_at is null;
    if v_old_members >= 2 then raise exception 'already_linked'; end if;
    if private.own_data_count(v_old, v_uid) > 0 and not coalesce(p_archive_own, false) then
      raise exception 'needs_archive_decision';
    end if;
    -- El espacio individual se archiva: sus datos no se mezclan y siguen siendo privados de su autor.
    update public.spaces set status = 'closed', closed_reason = 'archived', closed_at = now() where id = v_old;
    update public.space_members set left_at = now() where space_id = v_old and left_at is null;
    update private.invites set status = 'revoked', revoked_at = now() where space_id = v_old and status = 'pending';
    update public.anger_alerts set resolved_at = now() where space_id = v_old and resolved_at is null;
  end if;

  insert into public.space_members (space_id, user_id) values (v_target.id, v_uid);
  update private.invites set status = 'accepted', accepted_by = v_uid, accepted_at = now() where id = v_inv.id;
  update private.invites set status = 'revoked', revoked_at = now() where space_id = v_target.id and status = 'pending';
  insert into private.invite_attempts (user_id, succeeded) values (v_uid, true);
  perform private.notify_partners(v_target.id, v_uid, 'partner_joined', null, '{}'::jsonb);

  return jsonb_build_object('space_id', v_target.id);
end;
$$;

-- Desvincular: cierra el espacio, revoca invitaciones y permisos y abre espacios nuevos y vacíos.
create or replace function public.unlink_partner()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
  v_tz text;
  v_member uuid;
  v_new uuid;
begin
  if v_space is null then raise exception 'no_space'; end if;
  select timezone into v_tz from public.spaces where id = v_space for update;
  if (select count(*) from public.space_members where space_id = v_space and left_at is null) < 2 then
    raise exception 'not_linked';
  end if;
  update public.anger_alerts set resolved_at = now() where space_id = v_space and resolved_at is null;
  update private.invites set status = 'revoked', revoked_at = now() where space_id = v_space and status = 'pending';
  update public.spaces set status = 'closed', closed_reason = 'unlinked', closed_at = now() where id = v_space;
  for v_member in select user_id from public.space_members where space_id = v_space and left_at is null loop
    update public.space_members set left_at = now() where space_id = v_space and user_id = v_member;
    update public.member_settings set share_city = false where user_id = v_member;
    insert into public.spaces (created_by, timezone) values (v_member, v_tz) returning id into v_new;
    insert into public.space_members (space_id, user_id) values (v_new, v_member);
    if v_member <> v_uid then
      insert into public.notifications (space_id, user_id, actor_id, kind) values (v_new, v_member, v_uid, 'unlinked');
    end if;
  end loop;
  return jsonb_build_object('closed_space_id', v_space);
end;
$$;

-- ───────────────────────── Estados de cariño ─────────────────────────
create or replace function public.share_mood(p_level integer, p_need text, p_client_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
  v_row public.mood_entries;
begin
  if v_space is null then raise exception 'no_space'; end if;
  if p_level is null or p_level not between 1 and 5 then raise exception 'invalid_level'; end if;
  if p_need is not null and p_need not in ('abrazo','rato','escucha','espacio') then raise exception 'invalid_need'; end if;
  if p_client_id is null then raise exception 'invalid_client_id'; end if;
  insert into public.mood_entries (space_id, author_id, level, need, client_id)
  values (v_space, v_uid, p_level, p_need, p_client_id)
  on conflict (author_id, client_id) do nothing
  returning * into v_row;
  if v_row.id is null then
    select * into v_row from public.mood_entries where author_id = v_uid and client_id = p_client_id;
  end if;
  return to_jsonb(v_row);
end;
$$;

create or replace function public.send_gesture(p_mood uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_mood public.mood_entries;
  v_row public.mood_gestures;
begin
  select * into v_mood from public.mood_entries where id = p_mood;
  if v_mood.id is null or not public.is_member(v_mood.space_id) then raise exception 'not_found'; end if;
  if v_mood.author_id = v_uid then raise exception 'own_mood'; end if;
  if v_mood.need is null then raise exception 'no_need'; end if;
  insert into public.mood_gestures (space_id, mood_id, from_user, to_user, kind)
  values (v_mood.space_id, v_mood.id, v_uid, v_mood.author_id, v_mood.need)
  on conflict (mood_id, from_user) do nothing
  returning * into v_row;
  if v_row.id is null then
    select * into v_row from public.mood_gestures where mood_id = v_mood.id and from_user = v_uid;
  else
    perform private.notify_partners(v_mood.space_id, v_uid, 'gesture', v_row.id,
                                    jsonb_build_object('kind', v_row.kind, 'mood_id', v_mood.id));
  end if;
  return to_jsonb(v_row);
end;
$$;

-- ───────────────────────── Alerta de enfado ─────────────────────────
create or replace function public.raise_alert(p_need text, p_client_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
  v_row public.anger_alerts;
begin
  if v_space is null then raise exception 'no_space'; end if;
  if p_need is null or p_need not in ('hablar','rato','saber') then raise exception 'invalid_need'; end if;
  if p_client_id is null then raise exception 'invalid_client_id'; end if;
  select * into v_row from public.anger_alerts where author_id = v_uid and client_id = p_client_id;
  if v_row.id is not null then return to_jsonb(v_row); end if;
  select * into v_row from public.anger_alerts where space_id = v_space and author_id = v_uid and resolved_at is null;
  if v_row.id is not null then return to_jsonb(v_row); end if;
  insert into public.anger_alerts (space_id, author_id, need, client_id)
  values (v_space, v_uid, p_need, p_client_id)
  returning * into v_row;
  perform private.notify_partners(v_space, v_uid, 'alert', v_row.id, jsonb_build_object('need', p_need));
  return to_jsonb(v_row);
end;
$$;

create or replace function public.ack_alert(p_alert uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_row public.anger_alerts;
begin
  select * into v_row from public.anger_alerts where id = p_alert for update;
  if v_row.id is null or not public.is_member(v_row.space_id) then raise exception 'not_found'; end if;
  if v_row.author_id = v_uid then raise exception 'own_alert'; end if;
  if v_row.resolved_at is not null then raise exception 'alert_closed'; end if;
  if v_row.acknowledged_at is null then
    update public.anger_alerts set acknowledged_by = v_uid, acknowledged_at = now() where id = p_alert returning * into v_row;
    perform private.notify_partners(v_row.space_id, v_uid, 'alert_ack', v_row.id, '{}'::jsonb);
  end if;
  return to_jsonb(v_row);
end;
$$;

create or replace function public.resolve_alert(p_alert uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_row public.anger_alerts;
begin
  select * into v_row from public.anger_alerts where id = p_alert for update;
  if v_row.id is null or v_row.author_id <> v_uid then raise exception 'not_found'; end if;
  if v_row.resolved_at is null then
    update public.anger_alerts set resolved_at = now() where id = p_alert returning * into v_row;
    if public.is_member(v_row.space_id) then
      perform private.notify_partners(v_row.space_id, v_uid, 'alert_resolved', v_row.id, '{}'::jsonb);
    end if;
  end if;
  return to_jsonb(v_row);
end;
$$;

-- ───────────────────────── Actividades ─────────────────────────
create or replace function private.answer_json(a public.answers)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case when a.id is null then null else jsonb_build_object(
    'id', a.id, 'author_id', a.author_id, 'status', a.status, 'text_value', a.text_value, 'choice', a.choice,
    'file_path', a.file_path, 'note', a.note, 'created_at', a.created_at, 'updated_at', a.updated_at) end
$$;

-- Vista de una actividad para quien pregunta: su respuesta, si su pareja ha participado y,
-- solo cuando ambas han respondido, la respuesta de la pareja.
create or replace function public.activity_view(p_activity uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_act public.space_activities;
  v_prompt public.prompts;
  v_mine public.answers;
  v_other public.answers;
  v_revealed boolean;
begin
  select * into v_act from public.space_activities where id = p_activity;
  if v_act.id is null then raise exception 'not_found'; end if;
  select * into v_mine from public.answers where activity_id = v_act.id and author_id = v_uid;
  if not public.is_member(v_act.space_id) and v_mine.id is null then raise exception 'not_found'; end if;
  select * into v_prompt from public.prompts where id = v_act.prompt_id;
  select * into v_other from public.answers where activity_id = v_act.id and author_id <> v_uid;
  v_revealed := public.is_member(v_act.space_id) and v_mine.status = 'answered' and v_other.status = 'answered';
  return jsonb_build_object(
    'id', v_act.id, 'space_id', v_act.space_id, 'day', v_act.day, 'slot', v_act.slot,
    'created_at', v_act.created_at, 'completed_at', v_act.completed_at,
    'prompt', jsonb_build_object('id', v_prompt.id, 'format', v_prompt.format, 'topic', v_prompt.topic,
                                 'text', v_prompt.text, 'option_a', v_prompt.option_a, 'option_b', v_prompt.option_b),
    'mine', private.answer_json(v_mine),
    'partner_answered', coalesce(v_other.status = 'answered', false) and public.is_member(v_act.space_id),
    'revealed', coalesce(v_revealed, false),
    'partner', case when coalesce(v_revealed, false) then private.answer_json(v_other) else null end
  );
end;
$$;

create or replace function public.list_activities()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
  v_out jsonb := '[]'::jsonb;
  v_id uuid;
begin
  if v_space is null then return v_out; end if;
  for v_id in select id from public.space_activities where space_id = v_space order by created_at desc limit 300 loop
    v_out := v_out || jsonb_build_array(public.activity_view(v_id));
  end loop;
  return v_out;
end;
$$;

-- Las dos propuestas del día (conversación y juego), iguales para ambos durante todo el día.
create or replace function public.ensure_daily()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
  v_day date;
  v_slot text;
  v_prompt text;
  v_out jsonb := '[]'::jsonb;
  v_id uuid;
begin
  if v_space is null then raise exception 'no_space'; end if;
  perform pg_advisory_xact_lock(hashtextextended('daily:' || v_space::text, 0));
  select (now() at time zone s.timezone)::date into v_day from public.spaces s where s.id = v_space;
  foreach v_slot in array array['conversacion','juego'] loop
    select id into v_id from public.space_activities where space_id = v_space and day = v_day and slot = v_slot;
    if v_id is null then
      select p.id into v_prompt
      from public.prompts p
      where p.active
        and ((v_slot = 'conversacion' and p.format = 'conversacion') or (v_slot = 'juego' and p.format <> 'conversacion'))
        and public.topic_active_for_space(v_space, p.topic)
        and not exists (select 1 from public.space_activities sa where sa.space_id = v_space and sa.prompt_id = p.id)
      order by md5(v_space::text || v_day::text || p.id)
      limit 1;
      if v_prompt is not null then
        insert into public.space_activities (space_id, prompt_id, day, slot, started_by)
        values (v_space, v_prompt, v_day, v_slot, v_uid)
        returning id into v_id;
      end if;
    end if;
    if v_id is not null then
      v_out := v_out || jsonb_build_array(public.activity_view(v_id));
    end if;
    v_id := null;
    v_prompt := null;
  end loop;
  return v_out;
end;
$$;

create or replace function public.start_activity(p_prompt text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
  v_id uuid;
  v_topic text;
begin
  if v_space is null then raise exception 'no_space'; end if;
  select topic into v_topic from public.prompts where id = p_prompt and active;
  if v_topic is null then raise exception 'not_found'; end if;
  if not public.topic_active_for_space(v_space, v_topic) then raise exception 'topic_not_shared'; end if;
  insert into public.space_activities (space_id, prompt_id, started_by)
  values (v_space, p_prompt, v_uid)
  on conflict (space_id, prompt_id) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.space_activities where space_id = v_space and prompt_id = p_prompt;
  end if;
  return v_id;
end;
$$;

create or replace function public.submit_answer(
  p_activity uuid, p_status text, p_text text default null, p_choice text default null,
  p_file_path text default null, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_act public.space_activities;
  v_format text;
  v_prev public.answers;
  v_revealed_before boolean;
  v_revealed_after boolean;
  v_text text := nullif(btrim(p_text), '');
  v_note text := nullif(btrim(p_note), '');
begin
  select * into v_act from public.space_activities where id = p_activity for update;
  if v_act.id is null or not public.is_member(v_act.space_id) then raise exception 'not_found'; end if;
  select format into v_format from public.prompts where id = v_act.prompt_id;
  if p_status not in ('answered','skipped') then raise exception 'invalid_status'; end if;

  v_revealed_before := public.activity_revealed(v_act.id);
  select * into v_prev from public.answers where activity_id = v_act.id and author_id = v_uid;
  if v_revealed_before then raise exception 'locked'; end if;

  if p_status = 'answered' then
    if v_format = 'conversacion' and v_text is null then raise exception 'missing_text'; end if;
    if v_format = 'quien' and coalesce(p_choice, '') not in ('yo','pareja') then raise exception 'invalid_choice'; end if;
    if v_format = 'esto' and coalesce(p_choice, '') not in ('a','b') then raise exception 'invalid_choice'; end if;
    if v_format = 'nunca' and coalesce(p_choice, '') not in ('si','no') then raise exception 'invalid_choice'; end if;
    if v_format in ('foto','dibujo') then
      if p_file_path is null
         or p_file_path not like v_act.space_id::text || '/respuestas/' || v_act.id::text || '/' || v_uid::text || '/%' then
        raise exception 'missing_file';
      end if;
    elsif p_file_path is not null then
      raise exception 'unexpected_file';
    end if;
  end if;

  insert into public.answers (activity_id, space_id, author_id, status, text_value, choice, file_path, note)
  values (v_act.id, v_act.space_id, v_uid, p_status,
          case when p_status = 'answered' then v_text end,
          case when p_status = 'answered' then p_choice end,
          case when p_status = 'answered' then p_file_path end,
          case when p_status = 'answered' then v_note end)
  on conflict (activity_id, author_id) do update
    set status = excluded.status, text_value = excluded.text_value, choice = excluded.choice,
        file_path = excluded.file_path, note = excluded.note, updated_at = now();

  v_revealed_after := public.activity_revealed(v_act.id);
  if v_revealed_after then
    update public.space_activities set completed_at = now() where id = v_act.id and completed_at is null;
    perform private.notify_partners(v_act.space_id, v_uid, 'activity_revealed', v_act.id, '{}'::jsonb);
  elsif p_status = 'answered' and coalesce(v_prev.status, '') <> 'answered' then
    perform private.notify_partners(v_act.space_id, v_uid, 'activity_answer', v_act.id, '{}'::jsonb);
  end if;
  return public.activity_view(v_act.id);
end;
$$;

create or replace function public.mark_tips_seen()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles set tips_seen_at = coalesce(tips_seen_at, now()) where id = auth.uid()
$$;

-- ───────────────────────── Notas y recuerdos ─────────────────────────
create or replace function private.on_note_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.notify_partners(new.space_id, new.author_id, 'note', new.id, '{}'::jsonb);
  return new;
end;
$$;
create trigger notes_notify after insert on public.notes for each row execute function private.on_note_insert();

create or replace function private.on_memory_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.notify_partners(new.space_id, new.author_id, 'memory', new.id, jsonb_build_object('kind', new.kind));
  return new;
end;
$$;
create trigger memories_notify after insert on public.memories for each row execute function private.on_memory_insert();

-- Los avisos de contenido borrado quedan invalidados.
create or replace function private.invalidate_notifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications set invalid_at = now() where ref_id = old.id and invalid_at is null;
  return old;
end;
$$;
create trigger notes_invalidate after delete on public.notes for each row execute function private.invalidate_notifications();
create trigger memories_invalidate after delete on public.memories for each row execute function private.invalidate_notifications();

-- Impide cambiar de autor o de espacio al editar.
create or replace function private.freeze_ownership()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.author_id <> old.author_id or new.space_id <> old.space_id or new.id <> old.id then
    raise exception 'immutable_owner';
  end if;
  return new;
end;
$$;
create trigger notes_freeze before update on public.notes for each row execute function private.freeze_ownership();
create trigger memories_freeze before update on public.memories for each row execute function private.freeze_ownership();

-- Las fotos de recuerdos deben estar en la carpeta del propio autor dentro del espacio.
create or replace function private.check_memory_photo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.photo_path is not null
     and new.photo_path not like new.space_id::text || '/recuerdos/' || new.id::text || '/' || new.author_id::text || '/%' then
    raise exception 'invalid_photo_path';
  end if;
  return new;
end;
$$;
create trigger memories_photo before insert or update on public.memories for each row execute function private.check_memory_photo();

create or replace function public.set_featured_note(p_note uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
begin
  if v_space is null then raise exception 'no_space'; end if;
  if p_note is not null and not exists (select 1 from public.notes where id = p_note and space_id = v_space) then
    raise exception 'not_found';
  end if;
  update public.spaces set featured_note_id = p_note where id = v_space;
end;
$$;

-- ───────────────────────── Ciudad, distancia y widgets ─────────────────────────
create or replace function public.set_city(p_name text, p_country text, p_lat double precision, p_lon double precision, p_share boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
begin
  insert into public.member_settings (user_id) values (v_uid) on conflict (user_id) do nothing;
  update public.member_settings
     set city_name = nullif(btrim(p_name), ''), city_country = p_country, city_lat = p_lat, city_lon = p_lon,
         share_city = coalesce(p_share, false) and p_lat is not null and p_lon is not null
   where user_id = v_uid;
end;
$$;

create or replace function public.set_widgets(p_widgets jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
begin
  if jsonb_typeof(p_widgets) <> 'array'
     or exists (select 1 from jsonb_array_elements_text(p_widgets) w where w not in ('tiempo','encuentro','nota','distancia')) then
    raise exception 'invalid_widgets';
  end if;
  insert into public.member_settings (user_id, widgets) values (v_uid, p_widgets)
  on conflict (user_id) do update set widgets = excluded.widgets;
end;
$$;

-- Devuelve solo la distancia aproximada (nunca las coordenadas de la pareja) si ambos lo permiten.
create or replace function public.get_distance()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
  a public.member_settings;
  b public.member_settings;
  v_partner uuid;
  v_km double precision;
begin
  select * into a from public.member_settings where user_id = v_uid;
  select m.user_id into v_partner from public.space_members m
   where m.space_id = v_space and m.left_at is null and m.user_id <> v_uid limit 1;
  if v_partner is null then return jsonb_build_object('state', 'no_partner'); end if;
  if a.user_id is null or not a.share_city then return jsonb_build_object('state', 'mine_off'); end if;
  select * into b from public.member_settings where user_id = v_partner;
  if b.user_id is null or not b.share_city then return jsonb_build_object('state', 'partner_off'); end if;
  v_km := 2 * 6371 * asin(sqrt(
            power(sin(radians(b.city_lat - a.city_lat) / 2), 2)
          + cos(radians(a.city_lat)) * cos(radians(b.city_lat)) * power(sin(radians(b.city_lon - a.city_lon) / 2), 2)));
  return jsonb_build_object('state', 'ok', 'km',
    case when v_km < 1 then 0 when v_km < 50 then round(v_km)::integer else (round(v_km / 10) * 10)::integer end);
end;
$$;

create or replace function public.get_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_space uuid := public.current_space_id();
  v_s public.spaces;
begin
  select * into v_s from public.spaces where id = v_space;
  return jsonb_build_object(
    'days_together', case when v_s.relationship_start is null then null
                          else ((now() at time zone v_s.timezone)::date - v_s.relationship_start) end,
    'activities_completed', (select count(*) from public.space_activities where space_id = v_space and completed_at is not null),
    'memories', (select count(*) from public.memories where space_id = v_space),
    'countries', (select count(distinct country_code) from public.memories where space_id = v_space and country_code is not null),
    'special_days', (select count(*) from public.memories where space_id = v_space and kind = 'especial'),
    'shared_moods', (select count(*) from public.mood_entries where space_id = v_space)
  );
end;
$$;

-- Archivo personal: lo que cada persona aportó en espacios ya cerrados.
create or replace function public.my_archive()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'space_id', s.id, 'closed_at', s.closed_at, 'closed_reason', s.closed_reason,
           'moods', (select count(*) from public.mood_entries e where e.space_id = s.id and e.author_id = auth.uid()),
           'notes', (select count(*) from public.notes n where n.space_id = s.id and n.author_id = auth.uid()),
           'memories', (select count(*) from public.memories r where r.space_id = s.id and r.author_id = auth.uid()),
           'answers', (select count(*) from public.answers a where a.space_id = s.id and a.author_id = auth.uid()))
         order by s.closed_at desc), '[]'::jsonb)
  from public.spaces s
  where s.status = 'closed' and exists (select 1 from public.space_members m where m.space_id = s.id and m.user_id = auth.uid())
$$;
