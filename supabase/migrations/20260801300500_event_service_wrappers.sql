-- Public wrappers for calendar Edge Functions.

create or replace function public.create_event(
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
language sql
security definer
set search_path = ''
as $$
  select internal.create_event(
    p_circle_id,
    p_actor_user_id,
    p_event_type,
    p_title,
    p_description,
    p_starts_at,
    p_ends_at,
    p_all_day,
    p_timezone,
    p_location,
    p_visibility,
    p_participant_member_ids,
    p_visibility_member_ids,
    p_reminder_offsets_minutes,
    p_provider_name,
    p_contact_phone,
    p_contact_address,
    p_confirmation_number,
    p_preparation_notes,
    p_documents_to_bring,
    p_transport_notes,
    p_follow_up_at,
    p_request_id
  );
$$;

create or replace function public.update_event(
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
language sql
security definer
set search_path = ''
as $$
  select internal.update_event(
    p_event_id,
    p_actor_user_id,
    p_title,
    p_description,
    p_starts_at,
    p_ends_at,
    p_all_day,
    p_timezone,
    p_location,
    p_visibility,
    p_visibility_member_ids,
    p_provider_name,
    p_contact_phone,
    p_contact_address,
    p_confirmation_number,
    p_preparation_notes,
    p_documents_to_bring,
    p_transport_notes,
    p_follow_up_at,
    p_request_id
  );
$$;

create or replace function public.cancel_event(
  p_event_id uuid,
  p_actor_user_id uuid,
  p_request_id uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  select internal.cancel_event(p_event_id, p_actor_user_id, p_request_id);
$$;

create or replace function public.respond_to_event(
  p_event_id uuid,
  p_actor_user_id uuid,
  p_rsvp_status public.rsvp_status,
  p_request_id uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  select internal.respond_to_event(p_event_id, p_actor_user_id, p_rsvp_status, p_request_id);
$$;

revoke all on function public.create_event(
  uuid, uuid, public.event_type, text, text, timestamptz, timestamptz, boolean, text, text,
  public.content_visibility, uuid[], uuid[], integer[], text, text, text, text, text, text, text, timestamptz, uuid
) from public;
revoke all on function public.update_event(
  uuid, uuid, text, text, timestamptz, timestamptz, boolean, text, text,
  public.content_visibility, uuid[], text, text, text, text, text, text, text, timestamptz, uuid
) from public;
revoke all on function public.cancel_event(uuid, uuid, uuid) from public;
revoke all on function public.respond_to_event(uuid, uuid, public.rsvp_status, uuid) from public;

grant execute on function public.create_event(
  uuid, uuid, public.event_type, text, text, timestamptz, timestamptz, boolean, text, text,
  public.content_visibility, uuid[], uuid[], integer[], text, text, text, text, text, text, text, timestamptz, uuid
) to service_role;
grant execute on function public.update_event(
  uuid, uuid, text, text, timestamptz, timestamptz, boolean, text, text,
  public.content_visibility, uuid[], text, text, text, text, text, text, text, timestamptz, uuid
) to service_role;
grant execute on function public.cancel_event(uuid, uuid, uuid) to service_role;
grant execute on function public.respond_to_event(uuid, uuid, public.rsvp_status, uuid) to service_role;
