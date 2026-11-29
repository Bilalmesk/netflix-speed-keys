'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test, expect, chromium } = require('@playwright/test');

const EXTENSION_PATH = path.resolve(__dirname, '../../netflix-speed-extension');

test.describe.configure({ mode: 'serial' });

let context;
let profileDir;
let extensionId;

test.beforeAll(async () => {
  profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'speed-keys-ext-'));
  context = await chromium.launchPersistentContext(profileDir, {
    channel: 'chromium',
    headless: true,
    chromiumSandbox: false,
    viewport: { width: 900, height: 760 },
    args: [
      `--disable-extensions-except=${EXTENSION_PATH}`,
      `--load-extension=${EXTENSION_PATH}`,
    ],
  });

  const admin = await context.newPage();
  await admin.goto('chrome://extensions/');
  await admin.waitForTimeout(1200);

  extensionId = await admin.evaluate(() => {
    const manager = document.querySelector('extensions-manager');
    const list = manager?.shadowRoot?.querySelector('extensions-item-list');
    const item = list?.shadowRoot?.querySelector('extensions-item');
    return item?.getAttribute('id') || null;
  });

  await admin.close();
  expect(extensionId).toBeTruthy();
});

test.afterAll(async () => {
  await context?.close();
  if (profileDir) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        fs.rmSync(profileDir, { recursive: true, force: true });
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  }
});

test('options page saves, persists, and resets settings', async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/options.html`);

  await expect(page.locator('.brand')).toContainText('Speed Keys Studio');
  await expect(page.locator('#step option')).toHaveCount(4);

  await page.selectOption('#step', '0.5');
  await expect
    .poll(async () => {
      const stored = await page.evaluate(() => chrome.storage.sync.get('speedKeysSettings'));
      return stored.speedKeysSettings?.step;
    })
    .toBe(0.5);

  await page.locator('#site-youtube').uncheck();
  await expect
    .poll(async () => {
      const stored = await page.evaluate(() => chrome.storage.sync.get('speedKeysSettings'));
      return stored.speedKeysSettings?.perSite?.youtube;
    })
    .toBe(false);

  await page.reload();
  await expect(page.locator('#step')).toHaveValue('0.5');
  await expect(page.locator('#site-youtube')).not.toBeChecked();

  await page.locator('#reset').click();
  await expect(page.locator('#step')).toHaveValue('0.25');
  await expect(page.locator('#site-youtube')).toBeChecked();

  await page.close();
});

test('popup explains when the active tab has no supported player', async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);

  await expect(page.locator('#unsupported')).toBeVisible();
  await expect(page.locator('#supported')).toBeHidden();
  await expect(page.locator('#unsupported')).toContainText('No supported player here');
  await expect(page.locator('#version')).toHaveText(/^v2\.0\.0$/);

  await page.close();
});
