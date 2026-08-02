# Supabase key handling

HuddleUp uses three classes of credential. Confusing them is the fastest route to
a full data breach, because a privileged key bypasses every Row Level Security
policy the product depends on.

## Key classes

| Key                                                 | Where it may exist                                                | What it can do                                                             |
| --------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Publishable key (`sb_publishable_…`, legacy `anon`) | Mobile bundle, browser bundle, CI                                 | Nothing on its own. All access is decided by RLS against the caller's JWT. |
| User JWT                                            | Issued by Supabase Auth after sign-in, held in the client session | Exactly what that member is allowed to do, enforced by RLS.                |
| Secret key (`sb_secret_…`, legacy `service_role`)   | Server-only modules and Edge Function secrets                     | Everything. Bypasses RLS entirely.                                         |

## The rule

Normal admin-portal operations must use the signed-in administrator's JWT and an
RLS-scoped Supabase client. The secret key may be used only in dedicated
server-only handlers that have already verified authentication, application-level
staff authorisation, request validity, and audit context. The secret-key client
must be a separate instance from the session-aware client.

Running inside a Next.js route handler is **not** by itself a reason to use the
secret key.

## How this is enforced

Four independent mechanisms, because a written rule alone will eventually be
broken by accident.

1. **Module boundary.** `apps/admin/src/server/privileged-client.ts` imports
   `server-only`. Any client component that imports it, directly or transitively,
   fails the build instead of shipping the key.
2. **Unreachable by default.** `createPrivilegedClient` requires a
   `VerifiedStaffContext`. No constructor for that type exists yet, so no call
   site can obtain one. Staff identity arrives in Phase 10; until then the
   privileged path is unreachable rather than protected by a check that always
   passes.
3. **Lint rule.** `no-restricted-syntax` in `eslint.config.mjs` rejects reads of
   `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY`
   outside `src/server/**`, `supabase/functions/**`, config files, and scripts.
4. **Bundle canary.** CI builds the admin portal with a sentinel secret value and
   fails if that string appears anywhere under `.next/static`.

Additionally, `createSupabaseClient` in `@huddleup/api-client` throws if handed a
key that looks like a secret or service-role key, so a misconfigured environment
fails at startup rather than silently granting unrestricted access.

## Environment variables

`SUPABASE_SECRET_KEY` is deliberately absent from the shared admin environment
schema in `@huddleup/validation`. It is read directly, and only, by the
server-only module. This keeps it out of any object that could be serialised into
a page payload.

LLM keys never live in `.env` for staging or production. They are set with
`supabase secrets set` and are readable only by Edge Functions.
