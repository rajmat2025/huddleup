-- Row Level Security for tenancy tables.
--
-- A theme runs through all of it: there are no INSERT, UPDATE, or DELETE
-- policies for `authenticated` on membership, invitations, or access grants.
-- Every write that changes who can see what goes through an Edge Function
-- running as service_role, which validates permission and records an audit
-- entry. Self-promotion is therefore not defended against by a policy that
-- could be written wrongly; the write path simply does not exist for clients.

-- ---------------------------------------------------------------------------
-- circles
-- ---------------------------------------------------------------------------

alter table public.circles enable row level security;
alter table public.circles force row level security;

revoke all on public.circles from anon, authenticated;
grant select, update (name, member_limit) on public.circles to authenticated;

create policy circles_select_for_members
  on public.circles
  for select
  to authenticated
  using (internal.is_active_circle_member(id, (select auth.uid())));

create policy circles_update_for_admins
  on public.circles
  for update
  to authenticated
  using (internal.can_admin_circle(id, (select auth.uid())))
  with check (internal.can_admin_circle(id, (select auth.uid())));

-- ---------------------------------------------------------------------------
-- circle_members
--
-- Read-only for clients. A guest sees only their own membership row, so being
-- invited as a caregiver does not hand over a directory of the family.
-- ---------------------------------------------------------------------------

alter table public.circle_members enable row level security;
alter table public.circle_members force row level security;

revoke all on public.circle_members from anon, authenticated;
grant select on public.circle_members to authenticated;

create policy circle_members_select_for_members
  on public.circle_members
  for select
  to authenticated
  using (
    internal.is_active_circle_member(circle_id, (select auth.uid()))
    and (
      internal.active_circle_role(circle_id, (select auth.uid())) <> 'guest'
      or user_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- circle_invitations
--
-- Administrators can review outstanding invitations. The token digest is
-- withheld at the column level: possessing it would not permit acceptance,
-- since acceptance hashes a presented token, but there is no reason for it to
-- leave the server.
-- ---------------------------------------------------------------------------

alter table public.circle_invitations enable row level security;
alter table public.circle_invitations force row level security;

revoke all on public.circle_invitations from anon, authenticated;
grant select (
  id, circle_id, invited_email, role, invited_by, status,
  expires_at, accepted_at, accepted_by, revoked_at, revoked_by,
  created_at, updated_at
) on public.circle_invitations to authenticated;

create policy circle_invitations_select_for_admins
  on public.circle_invitations
  for select
  to authenticated
  using (internal.can_admin_circle(circle_id, (select auth.uid())));

-- ---------------------------------------------------------------------------
-- resource_access
--
-- Administrators can audit who has been granted what. A member can see the
-- grants that name them, and nothing else.
-- ---------------------------------------------------------------------------

alter table public.resource_access enable row level security;
alter table public.resource_access force row level security;

revoke all on public.resource_access from anon, authenticated;
grant select on public.resource_access to authenticated;

create policy resource_access_select_for_admins_and_subject
  on public.resource_access
  for select
  to authenticated
  using (
    internal.can_admin_circle(circle_id, (select auth.uid()))
    or exists (
      select 1
      from public.circle_members m
      where m.id = resource_access.member_id
        and m.user_id = (select auth.uid())
        and m.status = 'active'
    )
  );

-- ---------------------------------------------------------------------------
-- profiles: circle-mate visibility
--
-- Phase 01 restricted profile reads to the owner because there was no
-- membership table to reason about. Now that there is, members of a shared
-- Circle can see each other's display name, avatar, and timezone. Guests are
-- excluded in both directions by shares_active_circle.
-- ---------------------------------------------------------------------------

create policy profiles_select_circle_mates
  on public.profiles
  for select
  to authenticated
  using (internal.shares_active_circle(id, (select auth.uid())));
