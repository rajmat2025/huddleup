# Phase 10 — Admin and Billing Foundations

## Read

- `docs/17_ADMIN_SUPPORT.md`
- `docs/18_ANALYTICS_OBSERVABILITY.md`
- `docs/09_EDGE_FUNCTIONS.md`

## Objective

Build least-privilege support tools and configurable plan/quota foundations.

## Track

- member quota
- storage quota
- AI quota
- plan state
- billing period
- cancellation/grace state

## Implement

- subscriptions and usage
- verified idempotent billing webhook
- owner plan/quota screen
- support authentication and roles
- safe user/Circle lookup
- invitation/push diagnostics
- audit view
- export/deletion status
- feature flags

## Security

No service role in browser code. No unrestricted family-content browsing.
All privileged support actions require reason and audit metadata.
