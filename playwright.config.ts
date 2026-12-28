import { defineConfig } from '@playwright/test';

/** Set SITE to check a published copy instead of the local build. */
const site = process.env.SITE;

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  // The shared Macs of GitHub are about three times slower.
  timeout: process.env.CI ? 180_000 : 60_000,
  expect: { timeout: process.env.CI ? 45_000 : 15_000 },
  workers: 2,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: site ?? 'http://localhost:4173/',
    channel: 'chrome',
    launchOptions: { args: ['--use-angle=metal', '--ignore-gpu-blocklist'] },
  },
  projects: [
    { name: 'laptop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: site ? undefined : { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: false },
});
