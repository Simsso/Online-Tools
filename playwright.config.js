// End-to-end tests live next to each tool: site/tools/<slug>/tool.spec.js (plus tests/e2e/ for site-wide checks).
import { defineConfig, devices } from '@playwright/test';

// PORT, DIST_DIR and PW_OUTPUT let several builds be tested side by side.
const PORT = Number(process.env.PORT ?? 4791);

export default defineConfig({
  testDir: '.',
  testMatch: ['site/tools/*/tool.spec.js', 'tests/e2e/*.spec.js'],
  fullyParallel: true,
  outputDir: process.env.PW_OUTPUT ?? 'test-results',
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  webServer: { command: `node scripts/serve.mjs ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: true },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
  ],
});
