# Maestro mobile end-to-end flows

Maestro drives a real Android emulator or device against a development build of
the app. It does not run against Expo Go, because Expo Go cannot claim the
`huddleup` scheme or register the production application identifier.

## Windows note

Maestro has no native Windows runner. Run these flows from WSL, or from the CI
Linux runner. Until WSL is configured locally, treat mobile end-to-end coverage
as CI-only.

## Running

```bash
pnpm --filter @huddleup/e2e test:mobile
```

Requires an Android emulator or attached device with a HuddleUp development
build installed.
