# ADR-003: Identity and audit foundations

- Status: Accepted
- Date: 2026-08-01
- Owners: Project owner

## Context

Phase 01 creates the first two tables. Both decisions below are hard to reverse
later: `profiles` is referenced by every Circle-scoped table that follows, and an
audit trail that starts out mutable cannot be retroactively trusted.

## Decision

### Profiles do not store the email address

`auth.users.email` is the single copy. `public.profiles` holds display name,
avatar path, timezone, and locale only.

### Profiles are provisioned by a trigger

`internal.handle_new_user()` fires `AFTER INSERT ON auth.users`. Clients have no
`INSERT` privilege on `profiles` at all.

### Display name is never derived from the email address

A user with no sign-up metadata gets the placeholder `New member`.

### A private `internal` schema holds server-side helpers

`internal` is absent from `api.schemas` in `config.toml`, so PostgREST does not
expose it. `authenticated` is granted `USAGE` because Row Level Security policy
expressions execute with the caller's privileges, but `EXECUTE` is granted
function by function.

### The audit log is append-only and unreadable by clients

`UPDATE` and `DELETE` raise `restrict_violation` from a trigger, in addition to
the privileges being revoked. RLS is enabled with no policy for `anon` or
`authenticated`, so the Data API returns nothing. Writes go only through
`internal.write_audit_log`, granted to `service_role` alone.

## Alternatives considered

1. **Mirror the email onto `profiles`** for convenient joins. Rejected: it
   creates a second place for the address to leak, a synchronisation burden on
   email change, and a column that circle-mate read policies would eventually
   expose. The join to `auth.users` from privileged code is cheap.
2. **Insert the profile from the client after sign-up.** Rejected: a client can
   skip the call, retry it, or aim it at another user's id, and a user with no
   profile is a broken state every later query must defend against.
3. **Default the display name to the email local part.** Rejected: local parts
   routinely contain a full real name or employer, and `display_name` becomes
   visible to other circle members in Phase 02. That would leak identity
   information the person never chose to share.
4. **Put helpers in `public`.** Rejected: any function in `public` is a callable
   RPC endpoint for authenticated users unless privileges are carefully
   stripped. Defaulting to a non-exposed schema fails safe.
5. **Allow support staff to read the audit log directly via RLS.** Deferred to
   Phase 10, where staff identity and its own authorization exist.

## Consequences

### Positive

- Every authenticated user is guaranteed exactly one profile whose id matches
  their auth id, so later foreign keys are safe.
- The email address has exactly one home.
- The audit trail cannot be edited or erased by anything reachable from a client.
- A whole-schema pgTAP assertion fails the build if any future table in `public`
  is added without RLS, or if any security-definer function omits a pinned
  `search_path`.

### Negative

- Showing a member's email in the admin portal requires a privileged join rather
  than a plain select.
- The audit log grows without bound; a retention policy is needed before launch
  and is not addressed here.
- `internal` functions must be granted explicitly, which is easy to forget. The
  hardening test checks the grants that exist today but cannot anticipate new
  functions.

## Security and privacy impact

This is the phase that establishes the authorization posture. Profile reads are
restricted to the owner; widening that to circle-mates happens in Phase 02 with
the membership table, deliberately rather than by leaving a permissive policy in
place now. `search_path` is pinned on every security-definer function so a caller
cannot prepend a schema of their own and have the elevated function run their
code.

## Migration/rollback considerations

Adding an email column later is a straightforward migration but would require
backfill and a review of every profile read policy. Making the audit log mutable
later would be trivial mechanically and would invalidate every prior entry's
evidentiary value, which is the point of deciding now.
