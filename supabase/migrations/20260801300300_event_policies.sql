-- Row Level Security for calendar tables.
--
-- Reads use internal.can_read_resource for events and cascade to child rows.
-- Writes go through Edge Functions and internal RPCs only.

-- ---------------------------------------------------------------------------
-- events
-- ---------------------------------------------------------------------------

alter table public.events enable row level security;
alter table public.events force row level security;

revoke all on public.events from anon, authenticated;
grant select on public.events to authenticated;

create policy events_select_for_authorized_members
  on public.events
  for select
  to authenticated
  using (
    internal.can_read_resource(
      circle_id,
      'event'::public.access_resource_type,
      id,
      visibility,
      created_by,
      (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- event_participants
-- ---------------------------------------------------------------------------

alter table public.event_participants enable row level security;
alter table public.event_participants force row level security;

revoke all on public.event_participants from anon, authenticated;
grant select on public.event_participants to authenticated;

create policy event_participants_select_for_event_readers
  on public.event_participants
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.events e
      where e.id = event_id
        and internal.can_read_resource(
          e.circle_id,
          'event'::public.access_resource_type,
          e.id,
          e.visibility,
          e.created_by,
          (select auth.uid())
        )
    )
  );

-- ---------------------------------------------------------------------------
-- event_reminders
-- ---------------------------------------------------------------------------

alter table public.event_reminders enable row level security;
alter table public.event_reminders force row level security;

revoke all on public.event_reminders from anon, authenticated;
grant select on public.event_reminders to authenticated;

create policy event_reminders_select_for_event_readers
  on public.event_reminders
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.events e
      where e.id = event_id
        and internal.can_read_resource(
          e.circle_id,
          'event'::public.access_resource_type,
          e.id,
          e.visibility,
          e.created_by,
          (select auth.uid())
        )
    )
  );

-- ---------------------------------------------------------------------------
-- appointment_details
-- ---------------------------------------------------------------------------

alter table public.appointment_details enable row level security;
alter table public.appointment_details force row level security;

revoke all on public.appointment_details from anon, authenticated;
grant select on public.appointment_details to authenticated;

create policy appointment_details_select_for_event_readers
  on public.appointment_details
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.events e
      where e.id = event_id
        and internal.can_read_resource(
          e.circle_id,
          'event'::public.access_resource_type,
          e.id,
          e.visibility,
          e.created_by,
          (select auth.uid())
        )
    )
  );
