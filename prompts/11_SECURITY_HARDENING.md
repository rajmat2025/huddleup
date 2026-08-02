# Phase 11 — Security and Test Hardening

## Read

- `docs/07_SECURITY_RLS.md`
- `docs/19_TESTING_STRATEGY.md`
- all `.cursor/rules/*.mdc`

## Objective

Perform a dedicated authorization, privacy, data-lifecycle, abuse, and
resilience review.

## Work

- inventory all tables, buckets, channels, functions, and admin routes
- verify authentication/authorization/tests for each
- execute all documented threat cases
- test export/deletion/media/embedding cleanup
- test invitation, AI, upload, and notification rate limits
- test idempotency and provider failures
- review secrets, dependencies, environment separation, and error redaction

## Deliverable

Create `docs/SECURITY_REVIEW_REPORT.md` with:

- inventory
- findings by severity
- fixes
- accepted risks
- release blockers
- follow-up ownership

## Acceptance

No unresolved critical or high-severity authorization or data-exposure issue.
