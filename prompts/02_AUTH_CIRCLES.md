# Phase 02 — Authentication and Family Circles

## Read

- `docs/03_ROLES_PERMISSIONS.md`
- `docs/07_SECURITY_RLS.md`
- `docs/08_AUTH_INVITATIONS.md`
- `docs/09_EDGE_FUNCTIONS.md`

## Objective

Implement authentication, Circle creation, invitations, membership, roles,
Circle switching, and foundational visibility.

## Database

- circles
- circle_members
- circle_invitations
- resource_access
- role/status/visibility types
- RLS helpers
- audit records

## Edge Functions

- create-circle
- create-invitation
- accept-invitation
- change-member-role
- remove-circle-member

## Mobile

- sign-in/onboarding
- profile completion
- create Circle
- invite/accept
- Circle switcher
- member list
- owner/admin controls
- expired/revoked/permission-denied states

## Required tests

- cross-Circle denial
- spoofed Circle ID denial
- self-promotion denial
- owner protection
- invitation expiry/replay/revocation
- immediate access loss after removal
- ACL cannot target a non-member
