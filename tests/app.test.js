'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAppModule } = require('../src/core/app.js');
const { createRateModule } = require('../src/core/rate.js');
const { createSettingsModule } = require('../src/core/settings.js');
const { createKeyboardModule } = require('../src/core/keyboard.js');
const { createStoreModule } = require('../src/core/store.js');

const rate = createRateModule();
const settings = createSettingsModule();
const keyboard = createKeyboardModule();
const stores = createStoreModule();
const apps = createAppModule();

function createWindow() {
  const listeners = {};
  return {
    listeners,
    addEventListener(type, listener) {
      (listeners[type] ||= []).push(listener);
    },
    removeEventListener() {},
    setInterval: () => 1,
    clearInterval: () => {},
    MutationObserver: null,
  };
}

function createDocument() {
  return {
    location: { pathname: '/watch/1' },
    documentElement: {},
    hidden: false,
    addEventListener() {},
    querySelector: () => null,
  };
}

function createDock() {
  return {
    updates: [],
    settings: [],
    active: [],
    flashes: 0,
    enabled: true,
    update(value) {
      this.updates.push(value);
    },
    setSettings(value) {
      this.settings.push(value);
    },
    setActive(value) {
      this.active.push(value);
    },
    setEnabled(value) {
      this.enabled = value;
    },
    flash() {
      this.flashes += 1;
    },
    destroy() {},
  };
}

async function setup(overrides = {}) {
  const dock = createDock();
  const saved = [];
  const player = {
    rate: null,
    enabled: true,
    applied: [],
    scan: () => ({ id: 'video' }),
    setEnabled(value) {
      this.enabled = Boolean(value);
      if (this.enabled && this.rate !== null) this.applied.push(this.rate);
    },
    setRate(value) {
      this.rate = value;
      if (this.enabled) this.applied.push(value);
    },
    getRate() {
      return this.rate;
    },
  };
  const store = stores.createMemoryStore(overrides.storedSettings ?? null);
  const win = createWindow();
  const doc = createDocument();

  const app = apps.createApp({
    site: overrides.site ?? { id: 'test', label: 'Test', accent: '#000', videoStrategy: 'largest' },
    settingsStore: store,
    player,
    rate,
    settings,
    keyboard,
    createDock: () => dock,
    loadRate: () => overrides.savedRate ?? null,
    saveRate: (value) => saved.push(value),
    doc,
    win,
  });

  await app.start();
  return { app, dock, player, saved, win, doc };
}

function keydown(win, init) {
  const event = {
    isComposing: false,
    key: init.key,
    code: init.code,
    shiftKey: Boolean(init.shiftKey),
    ctrlKey: Boolean(init.ctrlKey),
    metaKey: Boolean(init.metaKey),
    altKey: Boolean(init.altKey),
    target: null,
    composedPath: () => [null],
    prevented: false,
    stopped: false,
    preventDefault() {
      this.prevented = true;
    },
    stopPropagation() {
      this.stopped = true;
    },
  };

  for (const listener of win.listeners.keydown || []) listener(event);
  return event;
}

test('start creates the dock, marks the player active, and applies a saved rate', async () => {
  const { dock, player } = await setup({ savedRate: 1.5, storedSettings: { step: 0.25 } });
  assert.equal(player.rate, 1.5);
  assert.deepEqual(dock.active, [true]);
});

test('plus, minus, and reset update the player, dock, and rate store', async () => {
  const { win, player, dock, saved } = await setup();

  const plus = keydown(win, { key: '+', code: 'Equal' });
  assert.equal(plus.prevented, true);
  assert.equal(player.rate, 1.25);
  assert.equal(saved.at(-1), 1.25);
  assert.equal(dock.updates.at(-1), 1.25);
  assert.ok(dock.flashes > 0);

  keydown(win, { key: '-', code: 'Minus' });
  assert.equal(player.rate, 1);

  keydown(win, { key: '0', code: 'Digit0' });
  assert.equal(player.rate, 1);
});

test('step size flows from settings into keyboard changes', async () => {
  const { app, win, player } = await setup();
  await app.updateSettings({ step: 0.5 });

  keydown(win, { key: '+', code: 'Equal' });
  assert.equal(player.rate, 1.5);
});

test('a disabled site ignores keys and hides the dock', async () => {
  const { app, win, player, dock } = await setup();
  await app.updateSettings({ perSite: { test: false } });

  const event = keydown(win, { key: '+', code: 'Equal' });
  assert.equal(event.prevented, false);
  assert.equal(player.rate, null);
  assert.equal(dock.enabled, false);
});

test('a saved rate is not applied on a disabled site and applies when re-enabled', async () => {
  const { app, player } = await setup({
    savedRate: 2,
    storedSettings: { perSite: { test: false } },
  });

  assert.equal(player.enabled, false);
  assert.deepEqual(player.applied, []);

  await app.updateSettings({ perSite: { test: true } });
  assert.equal(player.enabled, true);
  assert.deepEqual(player.applied, [2]);
});

test('an invalid stored settings object falls back to defaults', async () => {
  const { app } = await setup({ storedSettings: { step: 99, showDock: 'yes' } });
  assert.equal(app.getState().settings.step, 0.25);
  assert.equal(app.getState().settings.showDock, true);
});
