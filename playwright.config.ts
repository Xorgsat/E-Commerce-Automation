import { defineConfig, devices } from '@playwright/test';
import { config } from './config/environments';

/**
 * Senior SDET Production Playwright Configuration for Toolshop E2E.
 * Features deterministic parallel execution, conservative retry policy,
 * diagnostic trace capture on failure, and multi-reporter outputs.
 */
export default defineConfig({
  testDir: './tests',
  timeout: process.env['CI'] ? 60000 : config.defaultTimeout,
  expect: {
    timeout: process.env['CI'] ? 15000 : config.expectTimeout
  },
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: config.workers,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'artifacts/reports/html', open: 'never' }],
    ['junit', { outputFile: 'artifacts/reports/junit/results.xml' }]
  ],
  use: {
    baseURL: config.baseUrl,
    headless: config.headless,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    viewport: { width: 1280, height: 720 },
    actionTimeout: 15000,
    navigationTimeout: 30000,
    extraHTTPHeaders: {
      'Accept': 'application/json',
      'User-Agent': 'Toolshop-E2E-Automation/1.0'
    }
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: /tests\/api\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        // Locally leverage system Google Chrome if available; in CI use bundled chromium
        channel: process.env['CI'] ? undefined : (process.env['BROWSER_CHANNEL'] || 'chrome')
      }
    },
    {
      name: 'firefox',
      testIgnore: /tests\/api\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Firefox']
      }
    },
    {
      name: 'webkit',
      testIgnore: /tests\/api\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Safari']
      }
    },
    {
      name: 'mobile-chrome',
      testIgnore: /tests\/api\/.*\.spec\.ts/,
      use: {
        ...devices['Pixel 7'],
        channel: process.env['CI'] ? undefined : (process.env['BROWSER_CHANNEL'] || 'chrome')
      }
    },
    {
      name: 'api',
      testMatch: /tests\/api\/.*\.spec\.ts/,
      use: {
        baseURL: config.apiBaseUrl
      }
    }
  ],
  outputDir: 'artifacts/test-results'
});
