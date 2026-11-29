'use strict';

const harnessWindow = globalThis;
const rate = createRateModule();
const settings = createSettingsModule();
const keyboard = createKeyboardModule();
const stores = createStoreModule();
const players = createPlayerModule();
const apps = createAppModule();
const docks = createDockModule();
const videos = createVideoHostModule();

const site = Object.freeze({
  id: 'test',
  label: 'Test Site',
  accent: '#7c3aed',
  onAccent: '#ffffff',
  videoStrategy: 'largest',
  isWatchPath: () => true,
});

const settingsStore = stores.createLocalStore(
  harnessWindow.localStorage,
  settings.SETTINGS_KEY,
  harnessWindow,
);

const player = players.createPlayer({
  getVideo: () => videos.findLargestVisibleVideo(document),
  clampRate: rate.clampRate,
  initialRate: null,
});

const app = apps.createApp({
  site,
  settingsStore,
  player,
  rate,
  settings,
  keyboard,
  createDock: docks.createDock,
  loadRate: () => {
    try {
      return rate.parseRate(harnessWindow.localStorage.getItem('speed-keys:rate'));
    } catch {
      return null;
    }
  },
  saveRate: (value) => {
    try {
      harnessWindow.localStorage.setItem('speed-keys:rate', String(value));
    } catch {
      // Ignore storage failures in the harness.
    }
  },
  doc: document,
  win: harnessWindow,
});

harnessWindow.__speedKeysHarness = { app, site };
app.start();
