'use strict';

function createStoreModule() {
  const CHROME_SETTINGS_KEY = 'speedKeysSettings';

  function clone(value) {
    if (value === null || value === undefined) return value;
    if (typeof structuredClone === 'function') return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  function createMemoryStore(initial = null) {
    let value = clone(initial);
    const listeners = new Set();

    return {
      async get() {
        return clone(value);
      },
      async set(next) {
        value = clone(next);
        for (const listener of listeners) listener(clone(value));
      },
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
  }

  function createLocalStore(storage, key, eventTarget = globalThis) {
    return {
      async get() {
        try {
          const raw = storage.getItem(key);
          return raw === null ? null : JSON.parse(raw);
        } catch {
          return null;
        }
      },
      async set(value) {
        storage.setItem(key, JSON.stringify(value));
      },
      subscribe(listener) {
        const handler = (event) => {
          if (!event || event.key !== key) return;
          if (event.newValue === null) {
            listener(null);
            return;
          }

          try {
            listener(JSON.parse(event.newValue));
          } catch {
            // Ignore malformed values written by another context.
          }
        };

        eventTarget.addEventListener('storage', handler);
        return () => eventTarget.removeEventListener('storage', handler);
      },
    };
  }

  function createChromeStore(chromeApi, key) {
    return {
      async get() {
        const result = await chromeApi.storage.sync.get(key);
        const value = result ? result[key] : undefined;
        return value === undefined ? null : value;
      },
      async set(value) {
        await chromeApi.storage.sync.set({ [key]: value });
      },
      subscribe(listener) {
        const handler = (changes, areaName) => {
          if (areaName !== 'sync' || !changes || !Object.hasOwn(changes, key)) return;
          listener(changes[key].newValue ?? null);
        };

        chromeApi.storage.onChanged.addListener(handler);
        return () => chromeApi.storage.onChanged.removeListener(handler);
      },
    };
  }

  return { CHROME_SETTINGS_KEY, createMemoryStore, createLocalStore, createChromeStore };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createStoreModule };
}
