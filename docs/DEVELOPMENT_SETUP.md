# Development setup

## Prerequisites

| Tool           | Version    | Notes                                                                          |
| -------------- | ---------- | ------------------------------------------------------------------------------ |
| Node.js        | 24 LTS     | `.nvmrc` pins 24. Node 26 works locally, but 24 matches CI and Hostinger.      |
| pnpm           | 9.15.0     | `corepack enable` will honour the `packageManager` field.                      |
| Git            | any recent |                                                                                |
| Docker Desktop | any recent | Required from Phase 01 for the local Supabase stack. Not needed in production. |
| Android Studio | optional   | Only for an emulator. A physical Android phone works without it.               |

## First run

```bash
pnpm install
pnpm db:start                # starts the local Supabase stack in Docker
pnpm env:local               # writes .env.local from the running stack
pnpm check                   # format, lint, types, unit tests
```

`pnpm env:local` reads the local stack's fixed demo credentials and writes
`.env.local` for you. It refuses to overwrite an existing file unless you pass
`--force`. If you would rather do it by hand, copy `.env.example` instead.

Until `.env.local` exists, the mobile boot screen deliberately reports
"Configuration incomplete" and names the missing variables rather than crashing.

## Running the apps

```bash
pnpm mobile   # Expo dev server
pnpm admin    # Next.js admin portal on http://localhost:3000
```

## Testing on a physical phone

Both phones and the development machine must be on the same Wi-Fi network.

The app cannot use `localhost`, because on a phone that resolves to the phone
itself. In local development the Supabase URL is therefore derived automatically
from the Metro bundler address, which the phone is already reaching. Leave
`EXPO_PUBLIC_SUPABASE_URL` blank locally and it will resolve to
`http://<your-lan-ip>:54321`. Set it explicitly only to override.

Windows Firewall blocks these by default. Allow inbound TCP on:

- `8081` — Metro bundler
- `54321` — Supabase API
- `54324` — Mailpit, if you want to read it from another device

### iOS

Install Expo Go from the App Store and scan the QR code. This works today with no
Apple Developer account.

Expo Go cannot register the `huddleup` scheme, universal links, app links, or
remote push notifications. Deep-link _routing_ is still testable through
`exp://<host>:8081/--/<path>`; only OS-level registration needs a development
build. Sign-in uses six-digit email codes precisely so that authentication works
without a URL callback.

### Android

Expo Go works the same way. From Phase 07, push notifications require a
development build, which EAS can produce in the cloud and you sideload once.

## Local Supabase (from Phase 01)

```bash
pnpm db:start   # supabase start  (Docker Desktop must be running)
pnpm db:reset   # rebuild from migrations and seeds
pnpm db:test    # pgTAP authorization tests
pnpm db:types   # regenerate packages/types/src/database.generated.ts
```

Email in the local stack is captured by Mailpit at <http://localhost:54324>
rather than delivered. Sign-in codes are read from there.

Never expose a local Supabase stack through a public tunnel: the local
service-role key is well known and grants unrestricted access.

## Auth and Circles (Phase 02)

Sign-in uses six-digit email OTP codes. On a physical phone:

1. Start the local stack (`pnpm db:start`) and write env (`pnpm env:local`).
2. Run `pnpm mobile` and open the app in Expo Go.
3. Enter your email; read the code from Mailpit at <http://localhost:54324>.
4. Create a Circle, invite someone (copy the one-time token), and accept it on
   another account via **Accept invite**.

Privileged Circle operations run as Edge Functions. Serve them locally with:

```bash
pnpm exec supabase functions serve --env-file .env.local
```

The mobile app calls those functions with the signed-in user's JWT. The secret
key never leaves the Edge Function runtime.

## Task reference

| Command                                   | Purpose                                 |
| ----------------------------------------- | --------------------------------------- |
| `pnpm check`                              | Everything CI runs on a pull request    |
| `pnpm format`                             | Apply Prettier                          |
| `pnpm lint`                               | ESLint across all packages              |
| `pnpm typecheck`                          | `tsc --noEmit` across all packages      |
| `pnpm test`                               | Vitest, plus Jest for the mobile app    |
| `pnpm --filter @huddleup/e2e test:web`    | Playwright against the admin portal     |
| `pnpm --filter @huddleup/e2e test:mobile` | Maestro flows (requires WSL on Windows) |

## Known Windows constraints

- No iOS simulator. Use Expo Go on a physical iPhone, or EAS builds plus
  TestFlight once an Apple Developer account exists.
- Maestro has no native Windows runner; mobile end-to-end flows run in WSL or CI.
