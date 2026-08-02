# Phase 00 — Repository Bootstrap

## Read

- `docs/01_PRODUCT_REQUIREMENTS.md`
- `docs/02_MVP_SCOPE.md`
- `docs/05_TECH_ARCHITECTURE.md`
- `docs/19_TESTING_STRATEGY.md`

## Objective

Create the runnable TypeScript monorepo foundation. Do not implement product features.

## Required structure

```text
apps/mobile
apps/admin
packages/domain
packages/types
packages/validation
packages/api-client
packages/ai-contracts
supabase/functions
supabase/migrations
supabase/tests
e2e
```

## Implement

- pnpm workspaces
- Turborepo
- shared strict TypeScript
- Expo app with Expo Router
- Next.js App Router admin shell
- ESLint and formatting
- Vitest
- React Native Testing Library
- Playwright foundation
- Maestro foundation
- Supabase local config
- `.env.example` and environment schemas
- GitHub Actions
- root scripts for development and checks

## Acceptance

- clean install succeeds,
- mobile/admin shells run,
- lint/typecheck/tests pass,
- environment failures are explicit,
- setup documentation is complete.
