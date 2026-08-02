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
`apps/mobile/.env.local` and `apps/admin/.env.local`. Expo only loads env from
`apps/mobile`, not the repository root.

Until `.env.local` exists, the mobile boot screen deliberately reports
"Configuration incomplete" and names the missing variables rather than crashing.

## Running the apps

```bash
pnpm mobile   # Expo dev server — always starts from apps/mobile
pnpm admin    # Next.js admin portal on http://localhost:3000
```

Run **`pnpm mobile` from the repository root**, not `npx expo start` in a random
folder. If Metro reports `Unable to resolve "../../App"`, Expo was started from
the wrong directory or a stale cache is loaded. Stop Metro (Ctrl+C), then:

```bash
pnpm --dir apps/mobile exec expo start --clear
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

Physical iPhone: Play Store Expo Go may also lag behind SDK 57. Use
[expo.dev/go](https://expo.dev/go?sdkVersion=57&platform=ios&device=true) or
`eas go` for a matching client. No Apple Developer account is needed for Expo Go
testing.

Expo Go cannot register the `huddleup` scheme, universal links, app links, or
remote push notifications. Deep-link _routing_ is still testable through
`exp://<host>:8081/--/<path>`; only OS-level registration needs a development
build. Sign-in uses six-digit email codes precisely so that authentication works
without a URL callback.

### Android

**Do not use Expo Go from the Play Store** for this project. As of SDK 57, Play Store
Expo Go is still SDK 54 and shows “incompatible SDK version”.

Install **Expo Go for SDK 57** instead:

1. On your PC, get the APK URL:

   ```bash
   npx expo-go url android 57
   ```

   (Currently: https://github.com/expo/expo-go-releases/releases/download/Expo-Go-57.0.2/Expo-Go-57.0.2.apk)

2. **USB install (recommended):** enable USB debugging on the phone, connect by
   USB, then from `apps/mobile`:

   ```bash
   npx expo-go download android 57
   adb install -r Expo-Go-57.0.2.apk
   ```

   Or use [Expo Orbit](https://expo.dev/go?sdkVersion=57&platform=android&device=true)
   with the phone plugged in.

3. **Manual sideload:** download the APK on the phone (same GitHub link), allow
   installs from your browser/files app, and open the APK. You may need to
   uninstall Play Store Expo Go first if Android reports a signature conflict.

4. Run `pnpm mobile -- --clear`, open **Expo Go 57** (not the Play Store build),
   and scan the QR code.

From Phase 07, push notifications require a development build, which EAS can
produce in the cloud and you sideload once.

## Local Supabase (from Phase 01)

```bash
pnpm db:start   # supabase start  (Docker Desktop must be running)
pnpm db:reset   # rebuild from migrations and seeds
pnpm db:test    # pgTAP authorization tests
pnpm db:types   # regenerate packages/types/src/database.generated.ts
```

Email in the local stack is captured by Mailpit at <http://localhost:54324>
rather than delivered. Sign-in emails use a **six-digit code** template (not a
clickable magic link). After changing `supabase/config.toml` or
`supabase/templates/`, restart the local stack:

```bash
pnpm db:stop
pnpm db:start
```

`pnpm db:reset` rebuilds the database but does **not** always reload auth email
templates. If Mailpit suddenly shows a clickable sign-in link instead of a code,
run `pnpm db:stop` then `pnpm db:start` again.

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
pnpm env:local --force
pnpm exec supabase functions serve --env-file supabase/functions/.env.local
```

Invitation codes are emailed automatically when you enter the invitee's address. Locally,
those messages appear in Mailpit at <http://localhost:54324> alongside sign-in codes.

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
