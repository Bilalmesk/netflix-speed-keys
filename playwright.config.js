'use strict';

const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  // The extension spec launches a real persistent Chromium with the unpacked
  // extension and shares chrome.storage.sync across its tests. Running two
  // browsers at once made startup and storage assertions flaky.
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    viewport: { width: 1280, height: 900 },
  },
  webServer: {
    command: 'node tests/harness/server.js',
    url: 'http://127.0.0.1:4173/',
    reuseExistingServer: true,
    timeout: 15_000,
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
