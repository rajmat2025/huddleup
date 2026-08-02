# Technical Architecture

```text
Expo React Native app
        |
        | user JWT + Supabase client
        v
Supabase
  - PostgreSQL
  - Auth
  - Private Storage
  - Realtime
  - Edge Functions
        |
        +--> Expo Push / APNs / FCM
        +--> LLM and embedding provider
        +--> Email/SMS provider
        +--> Billing provider

Next.js admin/support portal
```

## Client responsibilities

- render authorized data,
- validate user input,
- maintain bounded cache,
- provide optimistic updates with rollback,
- upload media through authorized flows,
- register push tokens,
- display AI sources,
- never make final authorization decisions.

## Database responsibilities

- tenant isolation,
- referential integrity,
- RLS,
- visibility,
- indexes,
- notification state,
- usage/quota state,
- full-text and vector search.

## Edge Function responsibilities

- Circle creation and invitations,
- role/ownership changes,
- push fan-out,
- scheduled digests,
- media authorization/finalization,
- knowledge indexing,
- Ask HuddleUp,
- export/deletion,
- billing webhooks,
- privileged support actions.

## Environments

- local
- staging
- production

Each has separate Supabase, storage, auth, push, AI, analytics, billing,
and application identifiers.
