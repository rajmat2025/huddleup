-- Explicit access control lists for selected-member content.
--
-- The grant targets a membership rather than a user. That single choice makes
-- "an ACL cannot name someone outside the Circle" a structural guarantee
-- enforced by a foreign key, instead of a rule that application code has to
-- remember to check on every write path.

create table public.resource_access (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,

  resource_type public.access_resource_type not null,
  resource_id uuid not null,

  member_id uuid not null,

  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),

  -- The composite reference is the point of this table's design: member_id and
  -- circle_id must together match a real membership, so a grant can never point
  -- at a member of a different Circle.
  constraint resource_access_member_in_circle
    foreign key (member_id, circle_id)
    references public.circle_members (id, circle_id)
    on delete cascade,

  constraint resource_access_unique_grant
    unique (resource_type, resource_id, member_id)
);

comment on table public.resource_access is
  'Selected-member grants. The composite foreign key to (circle_members.id, circle_id) makes cross-Circle grants impossible.';
comment on column public.resource_access.resource_id is
  'No foreign key: the target lives in one of several tables. Orphans are cleaned up by each owning table''s delete path.';

create index resource_access_resource_idx
  on public.resource_access (resource_type, resource_id);

create index resource_access_member_idx
  on public.resource_access (member_id);

create index resource_access_circle_idx
  on public.resource_access (circle_id);
