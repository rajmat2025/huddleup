-- Circles and membership: the tenancy boundary the whole product rests on.

create table public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null
    constraint circles_name_length check (char_length(btrim(name)) between 1 and 80),
  created_by uuid not null references auth.users (id) on delete restrict,

  -- Quota lives on the row so the invitation path can enforce it inside the
  -- same transaction that creates a membership, with no read-then-write race.
  member_limit integer not null default 25
    constraint circles_member_limit_range check (member_limit between 1 and 200),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.circles is
  'A private family group. Every Circle-owned record in the product carries this id.';
comment on column public.circles.created_by is
  'ON DELETE RESTRICT: deleting the creating account must not silently orphan a Circle that other families members still use.';

create trigger circles_set_updated_at
  before update on public.circles
  for each row
  execute function internal.set_updated_at();

create trigger circles_protect_immutable_columns
  before update on public.circles
  for each row
  execute function internal.reject_immutable_column_change('id', 'created_by', 'created_at');

-- ---------------------------------------------------------------------------
-- Membership
-- ---------------------------------------------------------------------------

create table public.circle_members (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,

  -- Null for a managed child profile: a person who exists in the Circle and can
  -- be assigned chores, but has no login. auth.uid() is never null, so a null
  -- here can never match a caller and these rows grant no access by themselves.
  user_id uuid references auth.users (id) on delete cascade,
  managed_display_name text
    constraint circle_members_managed_name_length
      check (managed_display_name is null or char_length(btrim(managed_display_name)) between 1 and 80),

  role public.circle_role not null,
  status public.circle_member_status not null default 'active',

  invited_by uuid references auth.users (id) on delete set null,
  joined_at timestamptz not null default now(),
  status_changed_at timestamptz not null default now(),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint circle_members_identity_is_exclusive check (
    (user_id is not null and managed_display_name is null)
    or (user_id is null and managed_display_name is not null and role = 'child')
  ),

  -- Enables the composite foreign key from resource_access, which is what makes
  -- it structurally impossible to grant access to a member of another Circle.
  constraint circle_members_id_circle_id_key unique (id, circle_id)
);

comment on table public.circle_members is
  'Membership of one person in one Circle. Only status = active grants access.';
comment on column public.circle_members.managed_display_name is
  'Set only for managed child profiles, which have no login. Mutually exclusive with user_id.';

-- One membership per person per Circle. Managed profiles are excluded because
-- they have no user_id to deduplicate on.
create unique index circle_members_unique_user_per_circle
  on public.circle_members (circle_id, user_id)
  where user_id is not null;

-- Exactly one active owner per Circle, enforced by the database rather than by
-- application logic that a concurrent request could interleave with.
create unique index circle_members_single_active_owner
  on public.circle_members (circle_id)
  where role = 'owner' and status = 'active';

create index circle_members_user_active_idx
  on public.circle_members (user_id, circle_id)
  where status = 'active' and user_id is not null;

create index circle_members_circle_status_idx
  on public.circle_members (circle_id, status);

create trigger circle_members_set_updated_at
  before update on public.circle_members
  for each row
  execute function internal.set_updated_at();

create trigger circle_members_protect_immutable_columns
  before update on public.circle_members
  for each row
  execute function internal.reject_immutable_column_change('id', 'circle_id', 'created_at');

-- Records when access was granted or withdrawn, which the audit trail and any
-- future "removed member" reporting depends on.
create or replace function internal.track_member_status_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at := clock_timestamp();
  end if;

  return new;
end;
$$;

create trigger circle_members_track_status_change
  before update on public.circle_members
  for each row
  execute function internal.track_member_status_change();

-- ---------------------------------------------------------------------------
-- Audit log can now reference a real Circle.
-- ---------------------------------------------------------------------------

alter table public.audit_log
  add constraint audit_log_circle_id_fkey
  foreign key (circle_id) references public.circles (id) on delete set null;
