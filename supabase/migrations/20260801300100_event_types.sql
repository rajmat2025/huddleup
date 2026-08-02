-- Enumerated types for calendar events and appointments.

create type public.event_type as enum (
  'event',
  'appointment'
);

comment on type public.event_type is
  'General family event or an appointment with extended preparation/transport fields.';

create type public.event_status as enum (
  'scheduled',
  'cancelled'
);

comment on type public.event_status is
  'Scheduled events appear on Today and calendar views. Cancelled events remain for audit but are filtered from upcoming queries.';

create type public.rsvp_status as enum (
  'pending',
  'accepted',
  'declined',
  'tentative'
);

comment on type public.rsvp_status is
  'Participant response to an invitation. Managed child profiles are invited by member_id, not user login.';
