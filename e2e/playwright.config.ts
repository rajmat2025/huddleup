import { defineConfig, devices } from '@playwright/test';

const ADMIN_URL = process.env.ADMIN_BASE_URL ?? 'http://127.0.0.1:3000';

export default defineConfig({
  testDir: './web',
  outputDir: './artifacts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: ADMIN_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // An externally supplied URL means the app is already running, so Playwright
  // must not start a second server.
  ...(process.env.ADMIN_BASE_URL
    ? {}
    : {
        webServer: {
          command: 'pnpm --filter @huddleup/admin dev --port 3000',
          url: ADMIN_URL,
          cwd: '..',
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      }),
});
