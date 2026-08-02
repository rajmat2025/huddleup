# ADR-005: Calendar events and appointments

## Status

Accepted — Phase 03 (`phase/03-calendar-appointments`)

## Context

HuddleUp needs a permission-aware calendar: family events, appointments with
preparation/transport fields, RSVP, visibility levels, and a bounded Today query.
Every record must stay inside Circle tenancy and reuse the existing
`can_read_resource` decision.

## Decision

1. **Tables:** `events`, `event_participants`, `event_reminders`, `appointment_details`.
   All carry `circle_id`. Recurrence columns exist as foundation only; no engine yet.

2. **Reads:** RLS SELECT policies call `internal.can_read_resource` with
   `access_resource_type = 'event'`. Child tables inherit access through their
   parent event.

3. **Writes:** No client INSERT/UPDATE/DELETE on calendar tables. Edge Functions
   call `internal.create_event`, `update_event`, `cancel_event`, and
   `respond_to_event` via service-role RPC wrappers.

4. **Visibility:** `selected_members` syncs `resource_access` rows on create/update.
   Creator is auto-added as an accepted participant. Circle-wide and adults-only
   events auto-enroll every member who can see and respond; others may self-enroll
   on first RSVP when they can read the event.

5. **Error codes:** Postgres `HU011`–`HU015` map to stable API codes for event
   not found, cancelled, invalid times, RSVP denial, and bad visibility grants.

## Consequences

- Mobile Today and agenda views query Supabase directly within date bounds; RLS
  filters rows server-side.
- Reminder rows are stored but delivery waits for the notifications phase.
- Full recurrence (RRULE, exclusions, DST tests) remains follow-up work within
  Phase 03 scope expansion or a later hardening pass.

## Authorization impact

- Teens and guests are excluded from `adults` and default `circle` visibility
  respectively, matching Circle content rules.
- Cross-Circle enumeration remains blocked by membership checks inside
  `can_read_resource`.
