import { defineConfig, devices } from '@playwright/test';

/** Where the API listens during these tests (its own empty database: clube_web_test). */
export const E2E_API_URL = 'http://localhost:3100';

// End-to-end tests in a real browser, on a phone and on a desktop screen,
// against the real API. Needs the database up: `pnpm db:up` at the root.
export default defineConfig({
  testDir: 'e2e',
  // the API of the tests must reach its database before any test runs
  globalSetup: './e2e/support/global-setup.ts',
  fullyParallel: true,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    // the most common screen of low-cost Android phones
    { name: 'phone-360', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 800 } } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: [
    {
      command: 'pnpm --filter @clube/api build && pnpm --filter @clube/api serve:web-e2e',
      url: `${E2E_API_URL}/health`,
      // like homologação: every built stage open (T5 too), and fixed seeds for the trials
      env: { STAGE_AVAILABILITY: 'implemented' },
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      command: 'pnpm build && pnpm preview --port 4173 --strictPort',
      url: 'http://localhost:4173',
      // with the Laboratório, like homologação;
      // only this build lets the tests shorten the waits of the sounds (src/audio/sound-clock.ts)
      env: { VITE_API_URL: E2E_API_URL, VITE_TEST_SOUND_CLOCK: 'true', VITE_LAB_ENABLED: 'true' },
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
