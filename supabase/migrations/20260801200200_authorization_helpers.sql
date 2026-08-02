-- Authorization helpers.
--
-- Every one of these is SECURITY DEFINER for a specific reason: a Row Level
-- Security policy on circle_members that queried circle_members would recurse
-- infinitely. Running the lookup as the owner breaks the cycle.
--
-- That makes them privileged code, so each one:
--   * pins search_path to '' and schema-qualifies every reference, so a caller
--     cannot prepend a schema and have the elevated function run their code;
--   * is STABLE, so the planner may evaluate it once per query rather than per
--     row;
--   * takes the user id explicitly rather than defaulting to auth.uid(), so a
--     call site can never silently authorize the wrong person;
--   * lives in `internal`, which is not exposed through the Data API.
--
-- Call them from policies as `internal.fn(circle_id, (select auth.uid()))`. The
-- scalar subquery form lets Postgres evaluate auth.uid() once for the statement
-- instead of once per candidate row.

create or replace function internal.is_active_circle_member(
  p_circle_id uuid,
  p_user_id uuid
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
    where m.circle_id = p_circle_id
      and m.user_id = p_user_id
      and m.status = 'active'
  );
$$;

comment on function internal.is_active_circle_member(uuid, uuid) is
  'True only for an active membership. Suspended and removed members fail here, so access ends the moment status changes.';

create or replace function internal.active_circle_role(
  p_circle_id uuid,
  p_user_id uuid
)
returns public.circle_role
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.circle_members m
  where m.circle_id = p_circle_id
    and m.user_id = p_user_id
    and m.status = 'active';
$$;

comment on function internal.active_circle_role(uuid, uuid) is
  'Role of an active member, or null when the caller is not an active member of that Circle.';

create or replace function internal.can_admin_circle(
  p_circle_id uuid,
  p_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select internal.active_circle_role(p_circle_id, p_user_id) in ('owner', 'admin');
$$;

comment on function internal.can_admin_circle(uuid, uuid) is
  'Owner or administrator. Governs member management and Circle settings.';

create or replace function internal.is_adult_member(
  p_circle_id uuid,
  p_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select internal.active_circle_role(p_circle_id, p_user_id) in ('owner', 'admin', 'adult');
$$;

comment on function internal.is_adult_member(uuid, uuid) is
  'Governs the "adults" visibility level. Teens, children, and guests are excluded.';

create or replace function internal.is_non_guest_member(
  p_circle_id uuid,
  p_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select internal.active_circle_role(p_circle_id, p_user_id)
    in ('owner', 'admin', 'adult', 'teen', 'child');
$$;

comment on function internal.is_non_guest_member(uuid, uuid) is
  'Governs the "circle" visibility level, which deliberately excludes guests.';

-- ---------------------------------------------------------------------------
-- Explicit access control list lookup
-- ---------------------------------------------------------------------------

create or replace function internal.has_explicit_resource_access(
  p_resource_type public.access_resource_type,
  p_resource_id uuid,
  p_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.resource_access ra
    join public.circle_members m on m.id = ra.member_id
    where ra.resource_type = p_resource_type
      and ra.resource_id = p_resource_id
      and m.user_id = p_user_id
      -- An access grant to a member who has since been suspended or removed
      -- confers nothing. The grant row is left in place so that restoring a
      -- membership restores the intended access.
      and m.status = 'active'
  );
$$;

comment on function internal.has_explicit_resource_access(public.access_resource_type, uuid, uuid) is
  'Selected-member access. Requires the grant to point at a membership that is still active.';

-- ---------------------------------------------------------------------------
-- The single read decision
--
-- Later phases call this from the SELECT policy of every content table, so the
-- visibility rules are defined once instead of being restated (and eventually
-- mis-stated) per table.
-- ---------------------------------------------------------------------------

create or replace function internal.can_read_resource(
  p_circle_id uuid,
  p_resource_type public.access_resource_type,
  p_resource_id uuid,
  p_visibility public.content_visibility,
  p_creator_user_id uuid,
  p_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    -- Active membership of the owning Circle is a precondition for every
    -- visibility level. Checking it first means a spoofed circle_id cannot
    -- reach any of the branches below.
    internal.is_active_circle_member(p_circle_id, p_user_id)
    and (
      p_creator_user_id = p_user_id
      or case p_visibility
        -- Deliberately no administrator override: an administrator moderates
        -- shared content, and creator_only content is not shared.
        when 'creator_only' then false
        when 'selected_members' then
          internal.has_explicit_resource_access(p_resource_type, p_resource_id, p_user_id)
        when 'adults' then
          internal.is_adult_member(p_circle_id, p_user_id)
        when 'circle' then
          internal.is_non_guest_member(p_circle_id, p_user_id)
          -- A guest sees Circle-wide content only where it was shared with them
          -- by name, which is what "no broad Circle visibility" means.
          or internal.has_explicit_resource_access(p_resource_type, p_resource_id, p_user_id)
      end
    );
$$;

comment on function internal.can_read_resource is
  'Single read decision for Circle content. Membership is required first, then the visibility level is applied.';

-- ---------------------------------------------------------------------------
-- Cross-Circle profile visibility
-- ---------------------------------------------------------------------------

create or replace function internal.shares_active_circle(
  p_other_user_id uuid,
  p_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.circle_members viewer
    join public.circle_members subject on subject.circle_id = viewer.circle_id
    where viewer.user_id = p_user_id
      and viewer.status = 'active'
      -- A guest is present for a narrow purpose and does not get a directory of
      -- the whole family.
      and viewer.role <> 'guest'
      and subject.user_id = p_other_user_id
      and subject.status = 'active'
      and subject.role <> 'guest'
  );
$$;

comment on function internal.shares_active_circle(uuid, uuid) is
  'True when both users are active non-guest members of at least one Circle in common.';

-- ---------------------------------------------------------------------------
-- Grants
--
-- Policies execute with the caller's privileges, so `authenticated` needs
-- EXECUTE. These functions return booleans and a role, never row data, and are
-- unreachable through PostgREST because `internal` is not an exposed schema.
-- ---------------------------------------------------------------------------

grant execute on function internal.is_active_circle_member(uuid, uuid) to authenticated;
grant execute on function internal.active_circle_role(uuid, uuid) to authenticated;
grant execute on function internal.can_admin_circle(uuid, uuid) to authenticated;
grant execute on function internal.is_adult_member(uuid, uuid) to authenticated;
grant execute on function internal.is_non_guest_member(uuid, uuid) to authenticated;
grant execute on function internal.has_explicit_resource_access(public.access_resource_type, uuid, uuid) to authenticated;
grant execute on function internal.can_read_resource(uuid, public.access_resource_type, uuid, public.content_visibility, uuid, uuid) to authenticated;
grant execute on function internal.shares_active_circle(uuid, uuid) to authenticated;
