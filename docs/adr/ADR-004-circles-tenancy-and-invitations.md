# ADR-004: Circles, tenancy, and invitations

- Status: Accepted
- Date: 2026-08-01
- Owners: Project owner

## Context

Phase 02 introduces the tenancy boundary every later feature depends on. Several
product decisions from earlier planning must be encoded so they cannot drift:

- guests have no broad Circle visibility
- children are managed profiles without logins; teens have independent logins
- membership writes must not be available as direct client CRUD
- invitation tokens must not be recoverable from the database

## Decision

### `circle` visibility excludes guests

`content_visibility = 'circle'` means all active non-guest members. Guests see
Circle-wide content only when an explicit `resource_access` row names them.

### Managed children are memberships with null `user_id`

A child profile is a `circle_members` row with `role = 'child'`, a
`managed_display_name`, and no `user_id`. Because `auth.uid()` is never null,
these rows never match a caller and grant no access by themselves.

### Membership and invitation writes are service-role only

Clients have SELECT (and limited Circle UPDATE for admins). Creating Circles,
inviting, accepting, changing roles, removing members, and creating managed
children all go through Edge Functions that call privileged SQL. Self-promotion
is impossible because the client write path does not exist.

### Invitation tokens are stored only as SHA-256 digests

The Edge Function generates a high-entropy token, hashes it before the database
sees it, and returns the plaintext once. Acceptance hashes the presented token
and compares digests.

### Public wrappers exist only for PostgREST

`internal.*` holds the real logic. Thin `public.*` wrappers with
`EXECUTE` granted solely to `service_role` exist because PostgREST does not
expose the `internal` schema.

## Alternatives considered

1. **Allow client INSERT into `circle_members` with RLS checks.** Rejected: a
   policy bug would be a privilege-escalation path; privileged SQL with audit is
   harder to get wrong.
2. **Treat child and teen as one restricted role with a login.** Rejected: young
   children typically have no email/Apple/Google account; managed profiles match
   the product decision.
3. **Include guests in `circle` visibility.** Rejected: contradicts
   `docs/03_ROLES_PERMISSIONS.md` and the finalized technology decisions.

## Consequences

- Every later content table's SELECT policy should call
  `internal.can_read_resource(...)`.
- Edge Functions must authenticate the JWT, then re-check authorization inside
  SQL; the secret key never reaches the mobile app.
- Ownership transfer remains a separate flow; role change cannot grant `owner`.
