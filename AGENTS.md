# HuddleUp Agent Instructions

Read this file and all applicable `.cursor/rules/*.mdc` files before planning
or modifying the repository.

## Product objective

Build a secure, mobile-first private family operating system with strong daily
utility and a permission-aware family second brain.

## Required work pattern

1. Read the active phase prompt and all referenced documents.
2. Inspect the current repository; do not infer existing behavior.
3. Produce a concise implementation plan before editing.
4. Identify affected files, migrations, authorization impact, tests, and risks.
5. Implement the smallest complete vertical slice.
6. Run formatting, linting, type checks, tests, and database checks.
7. Report:
   - files changed,
   - schema changes,
   - RLS/storage policy changes,
   - commands run,
   - test results,
   - unresolved risks.
8. Update `IMPLEMENTATION_TRACKER.md` only after acceptance checks pass.

## Hard rules

- Never weaken or bypass RLS to make a feature work.
- Never expose Supabase service-role credentials to a client.
- Never trust client-supplied Circle IDs, roles, owners, creators, visibility, or ACLs.
- Never log raw family content, auth tokens, signed URLs, LLM context, or secrets.
- Never send unauthorized or excessive records to an LLM.
- Never rewrite a previously applied migration.
- Never implement an out-of-scope feature merely because a library supports it.
- Never leave placeholder authorization checks or skipped security tests.
- Never create microservices during the MVP.

## Code quality

- TypeScript strict mode.
- Validate all untrusted input with Zod.
- Avoid `any`; document unavoidable external boundaries.
- Keep domain rules out of UI components.
- Persist timestamps in UTC.
- Treat deep links, notification payloads, uploaded files, and AI output as untrusted.
- Add positive and negative authorization tests.
