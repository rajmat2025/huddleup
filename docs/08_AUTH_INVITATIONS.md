# Authentication and Invitations

## Authentication

MVP:

- Sign in with Apple
- Sign in with Google
- Email magic link or OTP

Phone OTP is deferred until cost and abuse controls are defined.

## Invitation flow

1. Admin requests an invitation.
2. Server checks permission and member quota.
3. Server creates a high-entropy token.
4. Store only its hash.
5. Send environment-specific deep link **or email the one-time code when `invited_email` is set**.
6. Recipient authenticates.
7. Server validates token, expiration, revocation, accepted state, and optional intended identity.
8. Create membership idempotently.
9. Mark invitation accepted.
10. Record audit event.

## Controls

- expiry,
- revocation,
- single use,
- rate limits,
- duplicate-member handling,
- no Circle data before membership activation,
- safe error messages that do not reveal account existence.
