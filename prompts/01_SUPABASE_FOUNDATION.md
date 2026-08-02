# Phase 01 — Supabase Foundation

## Read

- `docs/05_TECH_ARCHITECTURE.md`
- `docs/06_DATABASE_SCHEMA.md`
- `docs/07_SECURITY_RLS.md`

## Objective

Establish reproducible local Supabase development, schema conventions, migration
testing, profiles, audit foundation, and generated types.

## Implement

- required extensions
- shared enums only where justified
- profiles
- safe profile provisioning
- audit-log foundation
- migration/reset scripts
- generated TypeScript types
- SQL test harness
- test utilities for multiple users and Circles
- synthetic seed strategy

## Acceptance

- database resets from zero,
- migrations apply cleanly,
- generated types compile,
- RLS tests prove unrelated profile data is not exposed,
- no private data exists in seeds.
