# ADR-001: Toolchain version pins

- Status: Accepted
- Date: 2026-08-01
- Owners: Project owner

## Context

Three version choices in the current npm ecosystem are not simply "take the
latest", and getting them wrong produces failures that are slow to diagnose.

TypeScript 7.0 (the native compiler port) is the current release, but
`typescript-eslint@8.65` declares a peer range of `>=4.8.4 <6.1.0`. Adopting
TypeScript 7 would silently disable type-aware linting, which is where the
`no-unsafe-*` rules that protect against untyped external input live.

ESLint 10 is current, but `eslint-config-next@16.2.12` pulls in
`eslint-plugin-react@7.37.5`, which calls a context API removed in ESLint 10 and
crashes with `contextOrFilename.getFilename is not a function`.

Node 26 is installed locally, but Hostinger's Node.js app runtime supports 18,
20, 22, and 24 only.

## Decision

- TypeScript pinned to exactly `6.0.3`, the newest release `typescript-eslint`
  supports.
- ESLint pinned to `^9.39.0` with `@eslint/js@^9.39.5`.
- Node pinned to 24 (LTS) via `.nvmrc` and the CI workflow; `engines.node` stays
  at `>=20` so the locally installed Node 26 does not block development.
- pnpm pinned to `9.15.0` via `packageManager`, matching the installed version.

## Alternatives considered

1. Adopt TypeScript 7 and drop type-aware linting. Rejected: the rules being
   lost are the ones that catch untyped values crossing trust boundaries.
2. Adopt ESLint 10 and drop `eslint-config-next`. Rejected: it supplies the
   React Hooks and Next.js correctness rules the admin portal needs.
3. Install a Node version manager and force Node 24 locally. Deferred: nothing
   currently fails on Node 26, and adding a version manager is the owner's call.

## Consequences

### Positive

- Type-aware linting is active across every package.
- Local, CI, and Hostinger runtimes agree on Node 24 semantics.

### Negative

- The repository intentionally trails the newest TypeScript and ESLint majors.
- Each pin needs revisiting when `typescript-eslint` and `eslint-plugin-react`
  publish compatible releases.

## Security and privacy impact

Type-aware linting is a security control here, not just hygiene: the
`no-restricted-syntax` rule that blocks privileged credential reads and the
`no-unsafe-*` family that flags untyped external input both depend on it.

## Migration/rollback considerations

Each pin is a single line in `package.json`. Raising TypeScript requires
`typescript-eslint` to widen its peer range first; raising ESLint requires
`eslint-plugin-react` to support ESLint 10.
