-- Invitations.
--
-- The invitation token is never stored. Only its SHA-256 digest is kept, so a
-- database dump or a compromised backup cannot be used to join a family's
-- Circle. Verification hashes the presented token and compares digests.

create table public.circle_invitations (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,

  token_hash bytea not null
    constraint circle_invitations_token_hash_length check (octet_length(token_hash) = 32),

  -- Optional intended recipient. When set, acceptance additionally requires the
  -- signed-in address to match, so a forwarded invitation cannot be used by
  -- someone else. Stored case-insensitively.
  invited_email extensions.citext,

  role public.circle_role not null
    -- Ownership is transferred through a dedicated flow, never granted by
    -- invitation. Managed child profiles have no login and cannot be invited.
    constraint circle_invitations_role_is_invitable check (role in ('admin', 'adult', 'teen', 'guest')),

  invited_by uuid not null references auth.users (id) on delete restrict,

  status public.invitation_status not null default 'pending',
  expires_at timestamptz not null,

  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  revoked_at timestamptz,
  revoked_by uuid references auth.users (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint circle_invitations_accepted_is_consistent check (
    (status = 'accepted') = (accepted_at is not null)
  ),
  constraint circle_invitations_revoked_is_consistent check (
    (status = 'revoked') = (revoked_at is not null)
  )
);

comment on table public.circle_invitations is
  'Pending and historical invitations. Tokens are stored only as SHA-256 digests.';
comment on column public.circle_invitations.token_hash is
  'SHA-256 of the invitation token. The token itself is shown once, at creation, and never persisted.';
comment on column public.circle_invitations.invited_email is
  'Optional intended identity. When present, the accepting account must match this address.';

-- Only one live invitation may exist per digest. Historical rows are allowed to
-- collide in theory but cannot in practice given the token entropy.
create unique index circle_invitations_token_hash_key
  on public.circle_invitations (token_hash);

create index circle_invitations_circle_status_idx
  on public.circle_invitations (circle_id, status, expires_at desc);

create index circle_invitations_pending_email_idx
  on public.circle_invitations (invited_email)
  where status = 'pending' and invited_email is not null;

create trigger circle_invitations_set_updated_at
  before update on public.circle_invitations
  for each row
  execute function internal.set_updated_at();

create trigger circle_invitations_protect_immutable_columns
  before update on public.circle_invitations
  for each row
  execute function internal.reject_immutable_column_change(
    'id', 'circle_id', 'token_hash', 'role', 'invited_by', 'created_at'
  );
