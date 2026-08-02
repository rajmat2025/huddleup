-- Enumerated types for tenancy and visibility.
--
-- These are enums rather than free text because every authorization decision in
-- the product branches on them. A typo in a text column would silently widen or
-- narrow access; a typo in an enum fails at write time.

create type public.circle_role as enum (
  'owner',
  'admin',
  'adult',
  'teen',
  'child',
  'guest'
);

comment on type public.circle_role is
  'Role within one Circle. "child" covers managed profiles with no login; "teen" has an independent login with restricted permissions.';

create type public.circle_member_status as enum (
  'active',
  'suspended',
  'removed'
);

comment on type public.circle_member_status is
  'Only "active" grants access. Suspension and removal take effect immediately because every policy tests this column.';

create type public.content_visibility as enum (
  'circle',
  'adults',
  'selected_members',
  'creator_only'
);

-- The meaning of `circle` is a product decision, not an obvious default:
-- guests are explicitly excluded, because a guest relative or caregiver is
-- invited for a specific purpose and must not gain a view of everything.
comment on type public.content_visibility is
  'circle = all active non-guest members. adults = owner, admin, and adult. selected_members = explicit resource_access rows. creator_only = the creator alone.';

create type public.invitation_status as enum (
  'pending',
  'accepted',
  'revoked'
);

-- Expiry is deliberately absent: it is derived from expires_at rather than
-- stored, so an invitation cannot be left "pending" past its expiry by a job
-- that failed to run.
comment on type public.invitation_status is
  'Lifecycle of an invitation. Expiry is derived from expires_at, not stored as a status.';

create type public.access_resource_type as enum (
  'event',
  'task',
  'list',
  'post',
  'album',
  'media_asset',
  'knowledge_card'
);

comment on type public.access_resource_type is
  'Resource kinds that support selected-member access control lists.';
