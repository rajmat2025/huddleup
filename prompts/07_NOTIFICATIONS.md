# Phase 07 — Notifications and Digests

## Read

- `docs/14_NOTIFICATIONS.md`
- `docs/09_EDGE_FUNCTIONS.md`
- `docs/18_ANALYTICS_OBSERVABILITY.md`

## Objective

Implement in-app notifications, Expo push registration, reminders, and
daily/weekly digests.

## Implement

- notifications
- preferences
- device tokens
- dedupe/job state
- token registration/revocation
- send-notification
- reminder worker
- digest function
- quiet hours
- batching
- notification inbox
- deep links with authorization refetch

## Tests

- job idempotency
- cancelled/completed resource suppression
- removed-member suppression
- timezone/quiet hours
- invalid token handling
- deep-link authorization
