import { defineConfig, devices } from '@playwright/test'

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL, ...devices['iPhone 14'], browserName: 'chromium' },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: 'npm run build && npm run start', url: baseURL, reuseExistingServer: true, timeout: 180_000, env: { PATUNGAN_FAKE_AI: '1' } },
})
