-- Enroll eligible Circle members as event participants when visibility implies
-- they can see the event, and allow self-enrollment on RSVP for readers who were
-- not pre-enrolled (including events created before this migration).

-- ---------------------------------------------------------------------------
-- create_event — auto-enroll by visibility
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

  -- Everyone who can see a Circle-wide or adults-only event should be able to RSVP.
  if p_visibility = 'circle' then
    insert into public.event_participants (circle_id, event_id, member_id, invited_by)
    select p_circle_id, v_event_id, m.id, p_actor_user_id
    from public.circle_members m
    where m.circle_id = p_circle_id
      and m.status = 'active'
      and m.user_id is not null
      and m.role <> 'guest'
    on conflict (event_id, member_id) do nothing;
  elsif p_visibility = 'adults' then
    insert into public.event_participants (circle_id, event_id, member_id, invited_by)
    select p_circle_id, v_event_id, m.id, p_actor_user_id
    from public.circle_members m
    where m.circle_id = p_circle_id
      and m.status = 'active'
      and m.user_id is not null
      and m.role in ('owner', 'admin', 'adult')
    on conflict (event_id, member_id) do nothing;
  elsif p_visibility = 'selected_members' and p_visibility_member_ids is not null then
    foreach v_member_id in array p_visibility_member_ids
    loop
      if internal.member_belongs_to_circle(v_member_id, p_circle_id) then
        insert into public.event_participants (circle_id, event_id, member_id, invited_by)
        select p_circle_id, v_event_id, m.id, p_actor_user_id
        from public.circle_members m
        where m.id = v_member_id
          and m.user_id is not null
        on conflict (event_id, member_id) do nothing;
      end if;
    end loop;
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
    p_metadata => jsonb_build_object(
      'event_type', p_event_type::text,
      'visibility', p_visibility::text
    )
  );

  return v_event_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- respond_to_event — self-enroll readers, then update RSVP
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
  v_actor_member_id uuid;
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

  if not internal.can_read_resource(
    v_event.circle_id,
    'event'::public.access_resource_type,
    v_event.id,
    v_event.visibility,
    v_event.created_by,
    p_actor_user_id
  ) then
    raise exception 'You are not a participant on this event'
      using errcode = 'HU014';
  end if;

  select m.id into v_actor_member_id
  from public.circle_members m
  where m.circle_id = v_event.circle_id
    and m.user_id = p_actor_user_id
    and m.status = 'active';

  if v_actor_member_id is null then
    raise exception 'You are not a participant on this event'
      using errcode = 'HU014';
  end if;

  select ep.id into v_participant_id
  from public.event_participants ep
  where ep.event_id = p_event_id
    and ep.member_id = v_actor_member_id;

  if v_participant_id is null then
    insert into public.event_participants (
      circle_id,
      event_id,
      member_id,
      rsvp_status,
      invited_by
    )
    values (
      v_event.circle_id,
      p_event_id,
      v_actor_member_id,
      p_rsvp_status,
      p_actor_user_id
    )
    returning id into v_participant_id;
  else
    update public.event_participants
    set rsvp_status = p_rsvp_status
    where id = v_participant_id;
  end if;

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

-- ---------------------------------------------------------------------------
-- Backfill scheduled events created before auto-enrollment existed.
-- ---------------------------------------------------------------------------

insert into public.event_participants (circle_id, event_id, member_id, invited_by)
select
  e.circle_id,
  e.id,
  m.id,
  e.created_by
from public.events e
join public.circle_members m on m.circle_id = e.circle_id
where e.status = 'scheduled'
  and m.status = 'active'
  and m.user_id is not null
  and (
    (e.visibility = 'circle' and m.role <> 'guest')
    or (e.visibility = 'adults' and m.role in ('owner', 'admin', 'adult'))
  )
  and not exists (
    select 1
    from public.event_participants ep
    where ep.event_id = e.id
      and ep.member_id = m.id
  );
