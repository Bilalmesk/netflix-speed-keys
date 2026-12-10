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
    const household = createHouseholdModule();
    const binge = createBingeModule();
    const interactions = createInteractionsModule();

    // Opt-in household-check helper: the flag is written by the app from
    // settings; the patch only acts while it reads 'on'.
    try {
      household.install({
        win,
        isEnabled: () => doc?.documentElement?.dataset?.speedKeysHousehold === 'on',
      });
    } catch {
      // The page keeps working if the patch cannot install.
    }

    const settingsStore =
      storageKind === 'chrome'
        ? stores.createChromeStore(storage, stores.CHROME_SETTINGS_KEY)
        : stores.createLocalStore(storage, settings.SETTINGS_KEY, win);

    const player = players.createPlayer({
      getVideo: () => videos.findVideo(site, doc),
      clampRate: rate.clampRate,
      initialRate: null,
    });

    const bingeModule = binge;
    const interactionsModule = interactions;
    const videosModule = videos;

    const app = apps.createApp({
      site,
      settingsStore,
      player,
      rate,
      settings,
      keyboard,
      createDock: docks.createDock,
      binge: bingeModule.createBinge({
        site,
        doc,
        win,
        getSettings: () => {
          try {
            return app?.getState().settings ?? null;
          } catch {
            return null;
          }
        },
      }),
      createInteractions: interactionsModule.createInteractions,
      loadRate: () => {
        try {
          const current = win.localStorage.getItem('speed-keys:rate');
          const legacy = win.localStorage.getItem('nf-speed-keys:rate');

          if (current === null && legacy !== null) {
            win.localStorage.setItem('speed-keys:rate', legacy);
            win.localStorage.removeItem('nf-speed-keys:rate');
            return rate.parseRate(legacy);
          }

          return rate.parseRate(current ?? legacy);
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

    const ready = app.start().catch((error) => {
      if (globalThis.console?.warn) console.warn('[Speed Keys] start failed', error);
    });

    return { app, site, rate, settings, player, ready };
  }

  return { startSpeedKeys };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createHostModule };
}
