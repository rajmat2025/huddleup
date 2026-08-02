-- Audit log foundation.
--
-- Records that a privileged or security-relevant action happened, never the
-- family content it acted on. An audit trail that quotes a child's medical note
-- has simply moved the sensitive data somewhere with weaker access controls.

create table public.audit_log (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),

  -- Nullable: the actor may be the system, and an account deletion must not
  -- erase the record that the deletion occurred.
  actor_user_id uuid references auth.users (id) on delete set null,

  -- No foreign key yet; public.circles arrives in Phase 02. Kept nullable
  -- because some actions (account-level operations) are not circle-scoped.
  circle_id uuid,

  action text not null
    constraint audit_log_action_format check (action ~ '^[a-z][a-z0-9_]{2,63}\.[a-z][a-z0-9_]{2,63}$'),
  resource_type text not null
    constraint audit_log_resource_type_format check (resource_type ~ '^[a-z][a-z0-9_]{2,63}$'),
  resource_id uuid,

  request_id uuid,

  -- Identifiers, counts, and outcomes only. The size cap is a blunt instrument
  -- against someone pasting a record body in here.
  metadata jsonb not null default '{}'::jsonb
    constraint audit_log_metadata_is_object check (jsonb_typeof(metadata) = 'object')
    constraint audit_log_metadata_size check (pg_column_size(metadata) <= 4096)
);

comment on table public.audit_log is
  'Append-only record of privileged and security-relevant actions. Never contains family content.';
comment on column public.audit_log.action is
  'Namespaced verb, e.g. circle.member_removed or invitation.accepted.';
comment on column public.audit_log.metadata is
  'Identifiers, counts, and outcomes only. Never raw content, tokens, signed URLs, or LLM context.';

create index audit_log_circle_occurred_at_idx
  on public.audit_log (circle_id, occurred_at desc)
  where circle_id is not null;

create index audit_log_actor_occurred_at_idx
  on public.audit_log (actor_user_id, occurred_at desc);

create index audit_log_resource_idx
  on public.audit_log (resource_type, resource_id)
  where resource_id is not null;

-- ---------------------------------------------------------------------------
-- Append-only enforcement
--
-- An audit trail that can be edited is not an audit trail. Revoking UPDATE and
-- DELETE covers the Data API; the trigger also covers any future role that is
-- granted table privileges by mistake.
-- ---------------------------------------------------------------------------

create or replace function internal.reject_audit_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'audit_log is append-only; % is not permitted', tg_op
    using errcode = 'restrict_violation';
end;
$$;

create trigger audit_log_is_append_only
  before update or delete on public.audit_log
  for each row
  execute function internal.reject_audit_mutation();

-- ---------------------------------------------------------------------------
-- Access
--
-- RLS is enabled with no policy for anon or authenticated, so the Data API
-- returns nothing to a client regardless of what it asks for. Writes go through
-- the security-definer function below; support-facing reads arrive in Phase 10
-- behind verified staff authorization.
-- ---------------------------------------------------------------------------

alter table public.audit_log enable row level security;
alter table public.audit_log force row level security;

revoke all on public.audit_log from anon, authenticated;

create or replace function internal.write_audit_log(
  p_action text,
  p_resource_type text,
  p_resource_id uuid default null,
  p_circle_id uuid default null,
  p_actor_user_id uuid default null,
  p_request_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id bigint;
begin
  insert into public.audit_log (
    actor_user_id, circle_id, action, resource_type, resource_id, request_id, metadata
  )
  values (
    -- Falls back to the caller's identity so a call site cannot quietly omit it,
    -- but an explicit actor is still required for system-initiated actions.
    coalesce(p_actor_user_id, auth.uid()),
    p_circle_id,
    p_action,
    p_resource_type,
    p_resource_id,
    p_request_id,
    coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into new_id;

  return new_id;
end;
$$;

comment on function internal.write_audit_log is
  'Sole write path for audit_log. Callers pass identifiers and outcomes only, never content.';

-- Deliberately not granted to `authenticated`: a client that could write audit
-- entries could forge or flood the trail. Edge Functions and privileged
-- server code use service_role.
revoke all on function internal.write_audit_log(text, text, uuid, uuid, uuid, uuid, jsonb) from public;
grant execute on function internal.write_audit_log(text, text, uuid, uuid, uuid, uuid, jsonb) to service_role;
