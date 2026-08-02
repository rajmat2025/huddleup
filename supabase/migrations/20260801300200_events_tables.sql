-- Calendar events, participants, reminders, and appointment extensions.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete restrict,

  event_type public.event_type not null default 'event',
  title text not null
    constraint events_title_length check (char_length(btrim(title)) between 1 and 120),
  description text
    constraint events_description_length check (description is null or char_length(description) <= 4000),

  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  timezone text not null
    constraint events_timezone_length check (char_length(btrim(timezone)) between 1 and 64),

  location text
    constraint events_location_length check (location is null or char_length(location) <= 500),

  visibility public.content_visibility not null default 'circle',

  -- Recurrence foundation: full engine arrives later; columns allow series linkage now.
  recurrence_rule text
    constraint events_recurrence_rule_length check (recurrence_rule is null or char_length(recurrence_rule) <= 512),
  recurrence_timezone text
    constraint events_recurrence_timezone_length check (recurrence_timezone is null or char_length(recurrence_timezone) <= 64),
  series_parent_id uuid references public.events (id) on delete set null,

  status public.event_status not null default 'scheduled',
  cancelled_at timestamptz,
  cancelled_by uuid references auth.users (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint events_time_order check (ends_at >= starts_at),
  constraint events_cancelled_metadata check (
    (status = 'scheduled' and cancelled_at is null and cancelled_by is null)
    or (status = 'cancelled' and cancelled_at is not null)
  )
);

comment on table public.events is
  'Circle-owned calendar events and appointments. Every row carries circle_id for tenancy.';
comment on column public.events.series_parent_id is
  'Links an occurrence to its recurring series parent. Null for standalone and series headers.';

create index events_circle_starts_at_idx
  on public.events (circle_id, starts_at)
  where status = 'scheduled';

create index events_circle_status_starts_at_idx
  on public.events (circle_id, status, starts_at);

create index events_creator_idx
  on public.events (created_by);

create trigger events_set_updated_at
  before update on public.events
  for each row
  execute function internal.set_updated_at();

create trigger events_protect_immutable_columns
  before update on public.events
  for each row
  execute function internal.reject_immutable_column_change(
    'id', 'circle_id', 'created_by', 'created_at'
  );

-- ---------------------------------------------------------------------------
-- Participants
-- ---------------------------------------------------------------------------

create table public.event_participants (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  member_id uuid not null,

  rsvp_status public.rsvp_status not null default 'pending',
  invited_by uuid references auth.users (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint event_participants_member_in_circle
    foreign key (member_id, circle_id)
    references public.circle_members (id, circle_id)
    on delete cascade,

  constraint event_participants_unique_member
    unique (event_id, member_id)
);

comment on table public.event_participants is
  'Who is invited to an event. Targets circle_members so managed children can participate without a login.';

create index event_participants_event_idx
  on public.event_participants (event_id);

create index event_participants_member_idx
  on public.event_participants (member_id);

create trigger event_participants_set_updated_at
  before update on public.event_participants
  for each row
  execute function internal.set_updated_at();

create trigger event_participants_protect_immutable_columns
  before update on public.event_participants
  for each row
  execute function internal.reject_immutable_column_change(
    'id', 'circle_id', 'event_id', 'member_id', 'created_at'
  );

-- ---------------------------------------------------------------------------
-- Reminders
-- ---------------------------------------------------------------------------

create table public.event_reminders (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  member_id uuid not null,

  offset_minutes integer not null
    constraint event_reminders_offset_range check (offset_minutes between 0 and 10080),

  created_at timestamptz not null default now(),

  constraint event_reminders_member_in_circle
    foreign key (member_id, circle_id)
    references public.circle_members (id, circle_id)
    on delete cascade,

  constraint event_reminders_unique_offset
    unique (event_id, member_id, offset_minutes)
);

comment on table public.event_reminders is
  'Per-member reminder offsets in minutes before event start. Delivery is handled in the notifications phase.';

create index event_reminders_event_idx
  on public.event_reminders (event_id);

-- ---------------------------------------------------------------------------
-- Appointment extension (1:1 with events where event_type = appointment)
-- ---------------------------------------------------------------------------

create table public.appointment_details (
  event_id uuid primary key references public.events (id) on delete cascade,
  circle_id uuid not null references public.circles (id) on delete cascade,

  provider_name text
    constraint appointment_details_provider_length check (provider_name is null or char_length(provider_name) <= 120),
  contact_phone text
    constraint appointment_details_phone_length check (contact_phone is null or char_length(contact_phone) <= 40),
  contact_address text
    constraint appointment_details_address_length check (contact_address is null or char_length(contact_address) <= 500),
  confirmation_number text
    constraint appointment_details_confirmation_length check (confirmation_number is null or char_length(confirmation_number) <= 80),

  preparation_notes text
    constraint appointment_details_preparation_length check (preparation_notes is null or char_length(preparation_notes) <= 2000),
  documents_to_bring text
    constraint appointment_details_documents_length check (documents_to_bring is null or char_length(documents_to_bring) <= 2000),
  transport_notes text
    constraint appointment_details_transport_length check (transport_notes is null or char_length(transport_notes) <= 2000),

  follow_up_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.appointment_details is
  'Extended fields for medical, school, and other appointments. Not for clinical diagnoses or records.';

create trigger appointment_details_set_updated_at
  before update on public.appointment_details
  for each row
  execute function internal.set_updated_at();

create trigger appointment_details_protect_immutable_columns
  before update on public.appointment_details
  for each row
  execute function internal.reject_immutable_column_change('event_id', 'circle_id', 'created_at');
