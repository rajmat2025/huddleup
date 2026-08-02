# Phase 12 — Release Preparation

## Read

- `docs/20_ROADMAP_ACCEPTANCE.md`
- `docs/18_ANALYTICS_OBSERVABILITY.md`
- `docs/19_TESTING_STRATEGY.md`
- `docs/SECURITY_REVIEW_REPORT.md`

## Objective

Prepare a controlled beta release for iOS and Android.

## Implement and verify

- staging and production environment separation
- EAS build profiles
- bundle identifiers and app configuration
- deep/universal links
- Apple/Google sign-in production configuration
- push credentials
- production migrations and rollback/forward-fix plan
- backup/restore rehearsal
- crash/error monitoring
- analytics privacy review
- privacy policy and terms placeholders
- AI disclosure and consent
- account/Circle export and deletion
- storage/AI/member quotas
- support runbook
- incident response contacts
- TestFlight/internal Android distribution
- end-to-end release smoke tests

## Deliverables

- `docs/RELEASE_RUNBOOK.md`
- `docs/INCIDENT_RUNBOOK.md`
- `docs/PRODUCTION_CHECKLIST.md`
- release notes
- known limitations

## Acceptance

All release gates in `docs/20_ROADMAP_ACCEPTANCE.md` pass or are explicitly
documented as non-blocking accepted risks.
