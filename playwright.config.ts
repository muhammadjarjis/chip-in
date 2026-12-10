import { defineConfig, devices } from '@playwright/test'

const port = 3100
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`
// Fresh embedded database per run; no Docker or Supabase needed.
const db = 'pglite:./.pglite-e2e'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: { baseURL, ...devices['iPhone 14'], browserName: 'chromium' },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `rm -rf .pglite-e2e && npm run db:migrate && npm run build && npm run start -- -p ${port}`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 300_000,
        env: { PATUNGAN_FAKE_AI: '1', DATABASE_URL: db },
      },
})
