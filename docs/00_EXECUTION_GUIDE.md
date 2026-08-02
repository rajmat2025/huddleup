# Cursor Execution Guide

## Execution method

Implement HuddleUp through sequential vertical slices. Do not ask Cursor to build
the entire application in one run.

For each phase:

1. Start a fresh Cursor Agent conversation.
2. Ask it to read `AGENTS.md`, applicable rules, the phase prompt, and referenced docs.
3. Require Plan Mode before editing.
4. Review proposed files, migrations, authorization, tests, and risks.
5. Approve only the smallest complete vertical slice.
6. Review generated SQL and policy changes manually.
7. Require all checks to run.
8. Commit only after acceptance criteria pass.
9. Update `IMPLEMENTATION_TRACKER.md`.

## Prompt order

1. Repository bootstrap
2. Supabase foundation
3. Authentication and Family Circles
4. Today, calendar, appointments
5. Tasks, chores, lists
6. Family Board and polls
7. Photos and memories
8. Notifications and digests
9. Knowledge Cards
10. Ask HuddleUp RAG
11. Admin and billing
12. Security hardening
13. Release preparation

## Mandatory human reviews

Pause after:

- initial schema conventions,
- membership/RLS implementation,
- private media policies,
- notification scheduling,
- RAG authorization,
- billing webhooks,
- production configuration.

## Definition of a vertical slice

A complete slice includes:

- schema and migration,
- constraints and indexes,
- RLS/storage policies,
- Edge Function if required,
- client data layer,
- UI,
- loading/error/empty states,
- analytics event,
- tests,
- negative authorization tests,
- documentation.

A screen without access-control tests is incomplete.
