'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const https = require('node:https');
const { test, expect, chromium } = require('@playwright/test');
const selfsigned = require('selfsigned');

const EXTENSION_PATH = path.resolve(__dirname, '../../netflix-speed-extension');
const SITE_HTML = fs.readFileSync(path.join(__dirname, '../harness/site.html'), 'utf8');
const SITE_PORT = 4174;

test.describe.configure({ mode: 'serial' });

let context;
let profileDir;
let extensionId;
let siteServer;

test.beforeAll(async () => {
  const pems = await selfsigned.generate(
    [{ name: 'commonName', value: 'www.youtube.com' }],
    {
      days: 1,
      keySize: 2048,
      extensions: [
        {
          name: 'subjectAltName',
          altNames: [{ type: 2, value: 'www.youtube.com' }],
        },
      ],
    },
  );

  siteServer = https.createServer(
    { key: pems.private, cert: pems.cert },
    (request, response) => {
      if (request.url === '/watch' || request.url?.startsWith('/watch?')) {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        response.end(SITE_HTML);
        return;
      }

      response.writeHead(404);
      response.end('Not found');
    },
  );

  await new Promise((resolve) => siteServer.listen(SITE_PORT, '127.0.0.1', resolve));

  profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'speed-keys-ext-'));
  context = await chromium.launchPersistentContext(profileDir, {
    channel: 'chromium',
    headless: true,
    chromiumSandbox: false,
    viewport: { width: 900, height: 760 },
    args: [
      `--disable-extensions-except=${EXTENSION_PATH}`,
      `--load-extension=${EXTENSION_PATH}`,
      '--host-resolver-rules=MAP www.youtube.com 127.0.0.1',
      '--ignore-certificate-errors',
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

  if (siteServer) {
    await new Promise((resolve) => siteServer.close(resolve));
  }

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
  await expect(page.locator('#version')).toHaveText(/^v2\.1\.0$/);

  await page.close();
});

test('content script, popup messaging, and site toggle work on a supported page', async () => {
  const page = await context.newPage();
  await page.goto(`https://www.youtube.com:${SITE_PORT}/watch`);

  const dock = page.locator('#speed-keys-dock');
  await expect(dock).toBeVisible();
  await expect(dock.locator('.sk-pill-rate')).toHaveText('1×');

  await page.keyboard.press('+');
  await expect
    .poll(() => page.evaluate(() => document.querySelector('video').playbackRate))
    .toBe(1.25);

  const cdp = await context.newCDPSession(page);
  const popupPromise = context.waitForEvent('page', { timeout: 5_000 });
  await cdp.send('Target.createTarget', {
    url: `chrome-extension://${extensionId}/popup.html`,
    background: true,
  });

  const popup = await popupPromise;
  await page.bringToFront();
  await popup.reload();

  await expect(popup.locator('#supported')).toBeVisible();
  await expect(popup.locator('#site-label')).toHaveText('YouTube');
  await expect(popup.locator('#rate')).toHaveText('1.25×');

  await popup.locator('.preset', { hasText: '2×' }).click();
  await expect
    .poll(() => page.evaluate(() => document.querySelector('video').playbackRate))
    .toBe(2);
  await expect(popup.locator('#rate')).toHaveText('2×');

  await popup.locator('#site-enabled').uncheck();
  await expect(dock.locator('.sk-pill-rate')).toHaveText('Off');
  await expect(popup.locator('#rate')).toHaveText('Off');

  await popup.locator('#site-enabled').check();
  await expect
    .poll(() => page.evaluate(() => document.querySelector('video').playbackRate))
    .toBe(2);
  await expect(dock.locator('.sk-pill-rate')).toHaveText('2×');
  await expect(popup.locator('#rate')).toHaveText('2×');

  await popup.close();
  await page.close();
});

test('popup skip button reports nothing to skip on the harness page', async () => {
  const page = await context.newPage();
  await page.goto(`https://www.youtube.com:${SITE_PORT}/watch`);
  const dock = page.locator('#speed-keys-dock');
  await expect(dock).toBeVisible();

  const cdp = await context.newCDPSession(page);
  const popupPromise = context.waitForEvent('page', { timeout: 5_000 });
  await cdp.send('Target.createTarget', {
    url: `chrome-extension://${extensionId}/popup.html`,
    background: true,
  });

  const popup = await popupPromise;
  await page.bringToFront();
  await popup.reload();

  await expect(popup.locator('#supported')).toBeVisible();
  await expect(popup.locator('#skip-intro')).toBeVisible();

  await popup.locator('#skip-intro').click();
  await expect(popup.locator('#status')).toHaveText('Nothing to skip');

  await popup.close();
  await page.close();
});

test('options page exposes binge, player, and household cards that persist', async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/options.html`);

  await expect(page.locator('#binge-skip-intro')).toBeChecked();
  await expect(page.locator('#binge-skip-recap')).toBeChecked();
  await expect(page.locator('#binge-skip-credits')).not.toBeChecked();
  await expect(page.locator('#binge-next')).not.toBeChecked();
  await expect(page.locator('#binge-still')).toBeChecked();
  await expect(page.locator('#wheel-volume')).toBeChecked();
  await expect(page.locator('#dblclick-fullscreen')).toBeChecked();
  await expect(page.locator('#household-bypass')).not.toBeChecked();
  await expect(page.locator('.card', { hasText: 'household check' })).toContainText(
    'Unofficial',
  );

  await page.locator('#binge-skip-intro').uncheck();
  await page.locator('#household-bypass').check();

  await expect
    .poll(async () => {
      const stored = await page.evaluate(() => chrome.storage.sync.get('speedKeysSettings'));
      return stored.speedKeysSettings?.binge?.skipIntro;
    })
    .toBe(false);

  await expect
    .poll(async () => {
      const stored = await page.evaluate(() => chrome.storage.sync.get('speedKeysSettings'));
      return stored.speedKeysSettings?.householdBypass;
    })
    .toBe(true);

  await page.locator('#reset').click();
  await expect(page.locator('#binge-skip-intro')).toBeChecked();
  await expect(page.locator('#household-bypass')).not.toBeChecked();

  await page.close();
});
