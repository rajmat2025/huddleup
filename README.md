# HuddleUp

A private family and extended-family operating system for schedules, appointments,
chores, shared lists, photos, notifications, and a permission-aware family second
brain.

HuddleUp is deliberately not a social network. There are no public profiles, no
followers, and no engagement feed. Every Family Circle is private, and every
record is scoped to a `circle_id` and protected by PostgreSQL Row Level Security.

## Repository layout

```text
apps/mobile        Expo + React Native app (iOS and Android)
apps/admin         Next.js support and operations portal
packages/types     Shared primitives and generated database types
packages/validation Zod schemas, including environment validation
packages/domain    Pure domain logic, no UI or I/O
packages/api-client Supabase client construction and URL resolution
packages/ai-contracts Provider-neutral AI contracts and model constants
supabase/          Migrations, Edge Functions, and pgTAP tests
e2e/               Playwright (web) and Maestro (mobile) suites
docs/              Product, architecture, and security specifications
prompts/           Phased implementation prompts
```

## Technology

- Mobile: React Native, Expo SDK 57, Expo Router, TypeScript
- Admin portal: Next.js 16 App Router, deployed to Hostinger Business as a Node app
- Backend: Supabase (PostgreSQL, Auth, private Storage, Realtime, Edge Functions)
- Authorization: PostgreSQL Row Level Security
- AI: Gemini 3.6 Flash with `gemini-embedding-2` at 1536 dimensions, server-side only
- Monorepo: pnpm workspaces and Turborepo
- CI/CD: GitHub Actions and Expo EAS

## Getting started

See [docs/DEVELOPMENT_SETUP.md](docs/DEVELOPMENT_SETUP.md).

```bash
pnpm install
pnpm check
```

## Critical invariants

- Every Circle-owned record contains `circle_id`.
- Every exposed table has RLS enabled, with positive and negative tests.
- UI visibility is never treated as authorization.
- Removed members lose access immediately.
- Photos and attachments are private by default, behind short-lived signed URLs.
- LLM retrieval is permission-filtered before content reaches a model.
- AI-created events, tasks, and appointments remain drafts until confirmed.
- No secret key, service-role key, or LLM key reaches a mobile or browser client.
  See [docs/SECURITY_KEY_HANDLING.md](docs/SECURITY_KEY_HANDLING.md).

## Contributing

Work proceeds in phases. Each phase is implemented on a `phase/NN-name` branch,
opened as a pull request so CI runs the full suite, and squash merged.
`IMPLEMENTATION_TRACKER.md` records progress.
