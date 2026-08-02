# ADR-002: Shared packages are consumed as TypeScript source

- Status: Accepted
- Date: 2026-08-01
- Owners: Project owner

## Context

The workspace has five shared packages consumed by an Expo app, a Next.js app,
and later by Supabase Edge Functions. They can either be compiled to `dist/` and
consumed as JavaScript, or consumed directly as TypeScript source.

## Decision

Packages expose `./src/index.ts` through `main`, `types`, and `exports`, with no
build step. Metro watches the workspace root; Next.js lists the packages in
`transpilePackages`; Vitest transforms them natively.

## Alternatives considered

1. Compile each package with `tsc` and consume `dist/`. Rejected: adds build
   ordering to every task, and stale `dist/` output is a recurring source of
   confusing failures during development.
2. Publish packages to a private registry. Rejected: unnecessary for a single
   repository with one consumer team.

## Consequences

### Positive

- No build ordering, no stale artefacts, and go-to-definition lands on real
  source rather than a declaration file.
- A change in a shared package hot-reloads in both apps immediately.

### Negative

- Every consumer must know to transpile these packages. A new consumer that
  forgets will fail with a syntax error on TypeScript syntax.
- Edge Functions run on Deno and will need their own import strategy, decided in
  Phase 02.

## Security and privacy impact

None directly. Shared packages contain no credentials; `@huddleup/api-client`
actively rejects secret keys.

## Migration/rollback considerations

Reversible by adding a `build` script per package and repointing `main` and
`exports` at `dist/`. Turborepo's `dependsOn: ["^build"]` is already configured
for that case.
