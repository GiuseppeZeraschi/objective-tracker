import { defineConfig, devices } from '@playwright/test';

/**
 * E2E tests run against the local Supabase stack (`npx supabase start` + `npx supabase db reset`)
 * and the Vite dev server. See specs/001-objective-tracker/quickstart.md.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'laptop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
      testIgnore: /reminders\.spec\.ts/,
    },
    {
      name: 'android',
      use: { ...devices['Pixel 7'] },
      testMatch: /(reminders|layout)\.spec\.ts/,
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
