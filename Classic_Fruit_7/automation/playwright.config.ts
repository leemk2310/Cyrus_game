import { defineConfig, devices } from '@playwright/test';

/**
 * Classic Fruit 7 is portrait-first, so the main project emulates a phone.
 * Tests tagged @desktop (Spacebar, desktop layout) run on a 1920x1080 desktop project.
 */
export default defineConfig({
  testDir: './tests',
  // Software WebGL + video recording is slow; long flows raise this per test with test.setTimeout.
  timeout: 300_000,
  expect: {
    timeout: 15_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.03, animations: 'disabled' },
  },
  // The game renders WebGL in software when headless; parallel browsers slowed it past the timeouts.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{testFilePath}/{arg}{ext}',
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // VIDEO_MODE=on records every test so expected failures (known defects, test.fail) keep their video too.
    video: (process.env.VIDEO_MODE as 'on' | 'retain-on-failure' | undefined) ?? 'retain-on-failure',
  },
  projects: [
    {
      name: 'mobile',
      use: { ...devices['iPhone 13'], browserName: 'chromium' },
      grepInvert: /@desktop/,
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } },
      grep: /@desktop/,
      // 1920x1080 software rendering + video is much slower than the phone viewport.
      timeout: 600_000,
    },
  ],
});
