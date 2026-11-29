'use strict';

const speedKeysWindow = globalThis;

if (!speedKeysWindow.__speedKeysStudioStarted) {
  speedKeysWindow.__speedKeysStudioStarted = true;

  let storage = null;
  try {
    storage = speedKeysWindow.localStorage;
  } catch {
    // Fall back to a session-only store below.
  }

  if (!storage) {
    const memory = new Map();
    storage = {
      getItem: (key) => (memory.has(key) ? memory.get(key) : null),
      setItem: (key, value) => memory.set(key, String(value)),
      removeItem: (key) => memory.delete(key),
    };
  }

  createHostModule().startSpeedKeys({
    storageKind: 'local',
    storage,
    doc: document,
    win: speedKeysWindow,
  });
}
