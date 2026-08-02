-- Extensions and private schema.
--
-- Extensions live in the `extensions` schema rather than `public` so that
-- application tables and vendor functions do not share a namespace, and so a
-- future extension upgrade cannot collide with a HuddleUp object.

create extension if not exists "pgcrypto" with schema extensions;
comment on extension "pgcrypto" is
  'Digest and random-byte functions. Invitation tokens are stored as hashes, never in plaintext.';

create extension if not exists "citext" with schema extensions;
comment on extension "citext" is
  'Case-insensitive text. Email comparison must not treat A@x.com and a@x.com as different people.';

-- ---------------------------------------------------------------------------
-- Private schema
--
-- `internal` is deliberately absent from `api.schemas` in config.toml, so
-- PostgREST will not expose anything defined here as a callable endpoint.
-- Row Level Security policies still need to call these helpers, and a policy
-- expression runs with the caller's privileges, so `authenticated` is granted
-- USAGE on the schema. Execute rights are then granted function by function.
-- ---------------------------------------------------------------------------

create schema if not exists internal;

comment on schema internal is
  'Server-side helpers and audit plumbing. Not exposed through the Data API.';

revoke all on schema internal from public;
grant usage on schema internal to authenticated, service_role;

-- New functions in `internal` must not be callable by default; each one is
-- granted explicitly where it is defined.
alter default privileges in schema internal revoke execute on functions from public;
