-- Privileged calendar operations.
--
-- Additional stable SQLSTATEs for the Edge Function layer:
--
--   HU011  event not found
--   HU012  event already cancelled
--   HU013  invalid event time range
--   HU014  participant not on this event
--   HU015  visibility grant targets a member outside the Circle

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function internal.member_belongs_to_circle(
  p_member_id uuid,
  p_circle_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.circle_members m
    where m.id = p_member_id
      and m.circle_id = p_circle_id
      and m.status = 'active'
  );
$$;

comment on function internal.member_belongs_to_circle(uuid, uuid) is
  'True when member_id references an active membership in the given Circle.';

create or replace function internal.can_manage_event(
  p_event_id uuid,
  p_actor_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.events e
    where e.id = p_event_id
      and internal.is_active_circle_member(e.circle_id, p_actor_user_id)
      and (
        e.created_by = p_actor_user_id
        or internal.can_admin_circle(e.circle_id, p_actor_user_id)
      )
  );
$$;

comment on function internal.can_manage_event(uuid, uuid) is
  'Event creator or Circle administrator may edit or cancel the event.';

create or replace function internal.sync_event_resource_access(
  p_event_id uuid,
  p_circle_id uuid,
  p_visibility public.content_visibility,
  p_member_ids uuid[],
  p_granted_by uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member_id uuid;
begin
  delete from public.resource_access
  where resource_type = 'event'
    and resource_id = p_event_id;

  if p_visibility <> 'selected_members' then
    return;
  end if;

  if p_member_ids is null or array_length(p_member_ids, 1) is null then
    raise exception 'Selected-member visibility requires at least one grant'
      using errcode = 'HU015';
  end if;

  foreach v_member_id in array p_member_ids
  loop
    if not internal.member_belongs_to_circle(v_member_id, p_circle_id) then
      raise exception 'A visibility grant targets a member outside this Circle'
        using errcode = 'HU015';
    end if;

    insert into public.resource_access (
      circle_id, resource_type, resource_id, member_id, granted_by
    )
    values (
      p_circle_id, 'event', p_event_id, v_member_id, p_granted_by
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_event
-- ---------------------------------------------------------------------------

create or replace function internal.create_event(
  p_circle_id uuid,
  p_actor_user_id uuid,
  p_event_type public.event_type,
  p_title text,
  p_description text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_all_day boolean,
  p_timezone text,
  p_location text,
  p_visibility public.content_visibility,
  p_participant_member_ids uuid[] default '{}',
  p_visibility_member_ids uuid[] default '{}',
  p_reminder_offsets_minutes integer[] default '{}',
  p_provider_name text default null,
  p_contact_phone text default null,
  p_contact_address text default null,
  p_confirmation_number text default null,
  p_preparation_notes text default null,
  p_documents_to_bring text default null,
  p_transport_notes text default null,
  p_follow_up_at timestamptz default null,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_id uuid;
  v_member_id uuid;
  v_offset integer;
  v_actor_member_id uuid;
begin
  if not internal.is_active_circle_member(p_circle_id, p_actor_user_id) then
    raise exception 'You must be an active member of this Circle'
      using errcode = 'HU001';
  end if;

  if p_ends_at < p_starts_at then
    raise exception 'Event end must be on or after start'
      using errcode = 'HU013';
  end if;

  insert into public.events (
    circle_id,
    created_by,
    event_type,
    title,
    description,
    starts_at,
    ends_at,
    all_day,
    timezone,
    location,
    visibility
  )
  values (
    p_circle_id,
    p_actor_user_id,
    p_event_type,
    btrim(p_title),
    nullif(btrim(p_description), ''),
    p_starts_at,
    p_ends_at,
    coalesce(p_all_day, false),
    btrim(p_timezone),
    nullif(btrim(p_location), ''),
    p_visibility
  )
  returning id into v_event_id;

  perform internal.sync_event_resource_access(
    v_event_id,
    p_circle_id,
    p_visibility,
    p_visibility_member_ids,
    p_actor_user_id
  );

  select m.id into v_actor_member_id
  from public.circle_members m
  where m.circle_id = p_circle_id
    and m.user_id = p_actor_user_id
    and m.status = 'active';

  if v_actor_member_id is not null then
    insert into public.event_participants (circle_id, event_id, member_id, rsvp_status, invited_by)
    values (p_circle_id, v_event_id, v_actor_member_id, 'accepted', p_actor_user_id)
    on conflict (event_id, member_id) do nothing;
  end if;

  if p_participant_member_ids is not null then
    foreach v_member_id in array p_participant_member_ids
    loop
      if not internal.member_belongs_to_circle(v_member_id, p_circle_id) then
        raise exception 'A participant is not an active member of this Circle'
          using errcode = 'HU015';
      end if;

      insert into public.event_participants (circle_id, event_id, member_id, invited_by)
      values (p_circle_id, v_event_id, v_member_id, p_actor_user_id)
      on conflict (event_id, member_id) do nothing;
    end loop;
  end if;

  if p_reminder_offsets_minutes is not null then
    foreach v_offset in array p_reminder_offsets_minutes
    loop
      if v_actor_member_id is not null then
        insert into public.event_reminders (circle_id, event_id, member_id, offset_minutes)
        values (p_circle_id, v_event_id, v_actor_member_id, v_offset)
        on conflict (event_id, member_id, offset_minutes) do nothing;
      end if;
    end loop;
  end if;

  if p_event_type = 'appointment' then
    insert into public.appointment_details (
      event_id,
      circle_id,
      provider_name,
      contact_phone,
      contact_address,
      confirmation_number,
      preparation_notes,
      documents_to_bring,
      transport_notes,
      follow_up_at
    )
    values (
      v_event_id,
      p_circle_id,
      nullif(btrim(p_provider_name), ''),
      nullif(btrim(p_contact_phone), ''),
      nullif(btrim(p_contact_address), ''),
      nullif(btrim(p_confirmation_number), ''),
      nullif(btrim(p_preparation_notes), ''),
      nullif(btrim(p_documents_to_bring), ''),
      nullif(btrim(p_transport_notes), ''),
      p_follow_up_at
    );
  end if;

  perform internal.write_audit_log(
    p_action => 'event.created',
    p_resource_type => 'event',
    p_resource_id => v_event_id,
    p_circle_id => p_circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id,
    p_metadata => jsonb_build_object('event_type', p_event_type::text)
  );

  return v_event_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- update_event
-- ---------------------------------------------------------------------------

create or replace function internal.update_event(
  p_event_id uuid,
  p_actor_user_id uuid,
  p_title text default null,
  p_description text default null,
  p_starts_at timestamptz default null,
  p_ends_at timestamptz default null,
  p_all_day boolean default null,
  p_timezone text default null,
  p_location text default null,
  p_visibility public.content_visibility default null,
  p_visibility_member_ids uuid[] default null,
  p_provider_name text default null,
  p_contact_phone text default null,
  p_contact_address text default null,
  p_confirmation_number text default null,
  p_preparation_notes text default null,
  p_documents_to_bring text default null,
  p_transport_notes text default null,
  p_follow_up_at timestamptz default null,
  p_request_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.events%rowtype;
  v_new_starts timestamptz;
  v_new_ends timestamptz;
begin
  select * into v_event
  from public.events e
  where e.id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found' using errcode = 'HU011';
  end if;

  if v_event.status = 'cancelled' then
    raise exception 'This event has been cancelled' using errcode = 'HU012';
  end if;

  if not internal.can_manage_event(p_event_id, p_actor_user_id) then
    raise exception 'You do not have permission to edit this event'
      using errcode = 'HU001';
  end if;

  v_new_starts := coalesce(p_starts_at, v_event.starts_at);
  v_new_ends := coalesce(p_ends_at, v_event.ends_at);

  if v_new_ends < v_new_starts then
    raise exception 'Event end must be on or after start'
      using errcode = 'HU013';
  end if;

  update public.events
  set
    title = coalesce(nullif(btrim(p_title), ''), title),
    description = case
      when p_description is null then description
      else nullif(btrim(p_description), '')
    end,
    starts_at = v_new_starts,
    ends_at = v_new_ends,
    all_day = coalesce(p_all_day, all_day),
    timezone = coalesce(nullif(btrim(p_timezone), ''), timezone),
    location = case
      when p_location is null then location
      else nullif(btrim(p_location), '')
    end,
    visibility = coalesce(p_visibility, visibility)
  where id = p_event_id;

  if p_visibility is not null or p_visibility_member_ids is not null then
    perform internal.sync_event_resource_access(
      p_event_id,
      v_event.circle_id,
      coalesce(p_visibility, v_event.visibility),
      coalesce(p_visibility_member_ids, array[]::uuid[]),
      p_actor_user_id
    );
  end if;

  if v_event.event_type = 'appointment' then
    insert into public.appointment_details (
      event_id,
      circle_id,
      provider_name,
      contact_phone,
      contact_address,
      confirmation_number,
      preparation_notes,
      documents_to_bring,
      transport_notes,
      follow_up_at
    )
    values (
      p_event_id,
      v_event.circle_id,
      nullif(btrim(p_provider_name), ''),
      nullif(btrim(p_contact_phone), ''),
      nullif(btrim(p_contact_address), ''),
      nullif(btrim(p_confirmation_number), ''),
      nullif(btrim(p_preparation_notes), ''),
      nullif(btrim(p_documents_to_bring), ''),
      nullif(btrim(p_transport_notes), ''),
      p_follow_up_at
    )
    on conflict (event_id) do update
    set
      provider_name = coalesce(excluded.provider_name, appointment_details.provider_name),
      contact_phone = coalesce(excluded.contact_phone, appointment_details.contact_phone),
      contact_address = coalesce(excluded.contact_address, appointment_details.contact_address),
      confirmation_number = coalesce(excluded.confirmation_number, appointment_details.confirmation_number),
      preparation_notes = coalesce(excluded.preparation_notes, appointment_details.preparation_notes),
      documents_to_bring = coalesce(excluded.documents_to_bring, appointment_details.documents_to_bring),
      transport_notes = coalesce(excluded.transport_notes, appointment_details.transport_notes),
      follow_up_at = coalesce(excluded.follow_up_at, appointment_details.follow_up_at);
  end if;

  perform internal.write_audit_log(
    p_action => 'event.updated',
    p_resource_type => 'event',
    p_resource_id => p_event_id,
    p_circle_id => v_event.circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- cancel_event
-- ---------------------------------------------------------------------------

create or replace function internal.cancel_event(
  p_event_id uuid,
  p_actor_user_id uuid,
  p_request_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.events%rowtype;
begin
  select * into v_event
  from public.events e
  where e.id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found' using errcode = 'HU011';
  end if;

  if v_event.status = 'cancelled' then
    raise exception 'This event has already been cancelled' using errcode = 'HU012';
  end if;

  if not internal.can_manage_event(p_event_id, p_actor_user_id) then
    raise exception 'You do not have permission to cancel this event'
      using errcode = 'HU001';
  end if;

  update public.events
  set
    status = 'cancelled',
    cancelled_at = now(),
    cancelled_by = p_actor_user_id
  where id = p_event_id;

  perform internal.write_audit_log(
    p_action => 'event.cancelled',
    p_resource_type => 'event',
    p_resource_id => p_event_id,
    p_circle_id => v_event.circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- respond_to_event (RSVP)
-- ---------------------------------------------------------------------------

create or replace function internal.respond_to_event(
  p_event_id uuid,
  p_actor_user_id uuid,
  p_rsvp_status public.rsvp_status,
  p_request_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.events%rowtype;
  v_participant_id uuid;
begin
  select * into v_event
  from public.events e
  where e.id = p_event_id;

  if not found then
    raise exception 'Event not found' using errcode = 'HU011';
  end if;

  if v_event.status = 'cancelled' then
    raise exception 'This event has been cancelled' using errcode = 'HU012';
  end if;

  select ep.id into v_participant_id
  from public.event_participants ep
  join public.circle_members m on m.id = ep.member_id
  where ep.event_id = p_event_id
    and m.user_id = p_actor_user_id
    and m.status = 'active';

  if v_participant_id is null then
    raise exception 'You are not a participant on this event'
      using errcode = 'HU014';
  end if;

  update public.event_participants
  set rsvp_status = p_rsvp_status
  where id = v_participant_id;

  perform internal.write_audit_log(
    p_action => 'event.rsvp_updated',
    p_resource_type => 'event',
    p_resource_id => p_event_id,
    p_circle_id => v_event.circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id,
    p_metadata => jsonb_build_object('rsvp_status', p_rsvp_status::text)
  );
end;
$$;

grant execute on function internal.member_belongs_to_circle(uuid, uuid) to authenticated;
grant execute on function internal.can_manage_event(uuid, uuid) to authenticated;
