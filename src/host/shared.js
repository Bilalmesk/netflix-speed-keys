'use strict';

function createHostModule() {
  function startSpeedKeys({
    storageKind = 'local',
    storage = globalThis.localStorage,
    doc = globalThis.document,
    win = globalThis,
  } = {}) {
    const sites = createSitesModule();
    const site = sites.detectSite(doc?.location?.hostname || '', doc?.location?.pathname || '');
    if (!site) return null;

    const rate = createRateModule();
    const settings = createSettingsModule();
    const keyboard = createKeyboardModule();
    const stores = createStoreModule();
    const players = createPlayerModule();
    const apps = createAppModule();
    const docks = createDockModule();
    const videos = createVideoHostModule();

    const settingsStore =
      storageKind === 'chrome'
        ? stores.createChromeStore(storage, stores.CHROME_SETTINGS_KEY)
        : stores.createLocalStore(storage, settings.SETTINGS_KEY, win);

    const player = players.createPlayer({
      getVideo: () => videos.findVideo(site, doc),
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
          const raw =
            win.localStorage.getItem('speed-keys:rate') ??
            win.localStorage.getItem('nf-speed-keys:rate');
          return rate.parseRate(raw);
        } catch {
          return null;
        }
      },
      saveRate: (value) => {
        try {
          win.localStorage.setItem('speed-keys:rate', String(value));
          win.localStorage.removeItem('nf-speed-keys:rate');
        } catch {
          // Storage can be unavailable; the in-memory rate still works for this page.
        }
      },
      doc,
      win,
    });

    const ready = app.start().catch(() => {});

    return { app, site, rate, settings, player, ready };
  }

  return { startSpeedKeys };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createHostModule };
}
