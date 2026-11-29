'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createStoreModule } = require('../src/core/store.js');

const stores = createStoreModule();

test('memory store reads, writes, and notifies subscribers', async () => {
  const store = stores.createMemoryStore({ step: 0.25 });
  assert.deepEqual(await store.get(), { step: 0.25 });

  await store.set({ step: 0.5 });
  assert.deepEqual(await store.get(), { step: 0.5 });

  let seen = null;
  const unsubscribe = store.subscribe((value) => {
    seen = value;
  });

  await store.set({ step: 1 });
  assert.deepEqual(seen, { step: 1 });

  unsubscribe();
  await store.set({ step: 2 });
  assert.deepEqual(seen, { step: 1 });
});

test('local store persists JSON and reacts to matching storage events', async () => {
  const values = new Map();
  const listeners = new Set();
  const storage = {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, value),
  };
  const target = {
    addEventListener: (type, listener) => listeners.add(listener),
    removeEventListener: (type, listener) => listeners.delete(listener),
  };

  const store = stores.createLocalStore(storage, 'speed-keys:settings', target);
  assert.equal(await store.get(), null);

  await store.set({ showDock: false });
  assert.equal(values.get('speed-keys:settings'), JSON.stringify({ showDock: false }));

  let seen = null;
  const unsubscribe = store.subscribe((value) => {
    seen = value;
  });

  for (const listener of listeners) {
    listener({ key: 'other', newValue: '{}' });
    listener({ key: 'speed-keys:settings', newValue: '{"step":0.1}' });
  }
  assert.deepEqual(seen, { step: 0.1 });

  unsubscribe();
  assert.equal(listeners.size, 0);
});

test('chrome store reads, writes, and reacts to sync changes', async () => {
  const values = {};
  const listeners = new Set();
  const chromeApi = {
    storage: {
      sync: {
        get: async (key) => ({ [key]: values[key] }),
        set: async (next) => Object.assign(values, next),
      },
      onChanged: {
        addListener: (listener) => listeners.add(listener),
        removeListener: (listener) => listeners.delete(listener),
      },
    },
  };

  const store = stores.createChromeStore(chromeApi, 'speedKeysSettings');
  assert.equal(await store.get(), null);

  await store.set({ showDock: true });
  assert.deepEqual(values.speedKeysSettings, { showDock: true });

  let seen = null;
  const unsubscribe = store.subscribe((value) => {
    seen = value;
  });

  for (const listener of listeners) {
    listener({ other: { newValue: {} } }, 'sync');
    listener({ other: { newValue: {} } }, 'local');
    listener({ speedKeysSettings: { newValue: { step: 0.5 } } }, 'sync');
  }
  assert.deepEqual(seen, { step: 0.5 });

  unsubscribe();
  assert.equal(listeners.size, 0);
});
