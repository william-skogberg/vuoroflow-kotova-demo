import { defineConfig, devices } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://127.0.0.1:8000', ...devices['Desktop Chrome'] },
  webServer: {
    command: 'python -m uvicorn app.main:app --host 127.0.0.1 --port 8000',
    cwd: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../backend'),
    url: 'http://127.0.0.1:8000/api/health',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
