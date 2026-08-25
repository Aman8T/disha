import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: 1,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:8001',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'uv run uvicorn backend.app.main:app --host 127.0.0.1 --port 8001 --no-access-log',
    cwd: '..',
    url: 'http://127.0.0.1:8001/api/health',
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    { name: 'mobile-360', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 800 } } },
    { name: 'mobile-412', use: { ...devices['Desktop Chrome'], viewport: { width: 412, height: 915 } } },
  ],
});
