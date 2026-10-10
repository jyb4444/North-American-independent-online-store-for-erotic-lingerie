import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { defineConfig } from '@playwright/test';

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

// Load the test environment into this process (and therefore every worker).
const testEnv = parseEnv(fs.readFileSync(path.join(__dirname, 'tests/e2e.env'), 'utf8')) as Record<string, string>;

// Any key that exists in .env.local but not in tests/e2e.env is blanked out, so the
// test server can never silently fall back to a real credential from .env.local.
const localEnvPath = path.join(__dirname, '.env.local');
if (fs.existsSync(localEnvPath)) {
  for (const key of Object.keys(parseEnv(fs.readFileSync(localEnvPath, 'utf8')))) {
    if (!(key in testEnv)) testEnv[key] = '';
  }
}

Object.assign(process.env, testEnv);

if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(testEnv.NEXT_PUBLIC_SUPABASE_URL ?? '')) {
  throw new Error('Refusing to run: NEXT_PUBLIC_SUPABASE_URL in tests/e2e.env must point at the local Supabase stack.');
}

export default defineConfig({
  testDir: 'tests',
  testMatch: ['api/**/*.spec.ts', 'e2e/**/*.spec.ts'],
  globalSetup: './tests/global-setup.ts',
  // All specs share one local database; run serially until specs get their own data sets.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'api', testMatch: 'api/**/*.spec.ts' },
  ],
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    url: BASE_URL,
    env: { ...testEnv, NEXT_DIST_DIR: '.next-e2e', NEXT_TELEMETRY_DISABLED: '1' },
    timeout: 300_000,
    reuseExistingServer: !process.env.CI,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
