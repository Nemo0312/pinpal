import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    // BASE_PATH=/some-path/ runs the whole suite as a build served under a sub-path would be.
    baseURL: `http://localhost:${PORT}${process.env.BASE_PATH ?? '/'}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Its own build folder, so tests don't overwrite a demo being served from dist/.
    command: `npm run build -- --outDir dist-e2e && npm run preview -- --outDir dist-e2e --port ${PORT} --strictPort --bypass-lock`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
});
