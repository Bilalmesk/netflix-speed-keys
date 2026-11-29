'use strict';

function createAppModule() {
  function createApp({
    site,
    settingsStore,
    player,
    rate,
    settings,
    keyboard,
    createDock,
    loadRate = () => null,
    saveRate = () => {},
    doc = globalThis.document,
    win = globalThis,
    now = () => Date.now(),
  }) {
    let dock = null;
    let started = false;
    let intervalId = 0;
    let observer = null;
    let unsubscribeSettings = null;
    let lastPath = doc?.location?.pathname || '';
    let scanQueued = false;

    const state = {
      settings: settings.normalizeSettings(null),
      rate: null,
      active: false,
    };

    function isEnabled() {
      return settings.isSiteEnabled(state.settings, site.id);
    }

    function settingsEqual(a, b) {
      return JSON.stringify(a) === JSON.stringify(b);
    }

    function syncDock() {
      if (!dock) return;
      dock.setSettings(state.settings);
      dock.setEnabled(isEnabled());
      dock.update(state.rate ?? rate.DEFAULT_RATE);
    }

    function setRate(value, source = 'api') {
      if (!isEnabled()) return null;

      const next = rate.clampRate(value);
      state.rate = next;
      player.setRate(next);
      saveRate(next);

      if (dock) {
        dock.update(next);
        if (source === 'key' || source === 'dock') dock.flash();
      }

      return next;
    }

    function changeRate(direction) {
      const current = state.rate ?? rate.parseRate(player.getRate()) ?? rate.DEFAULT_RATE;
      return setRate(rate.stepRate(current, direction, state.settings.step), 'key');
    }

    function handleKeyDown(event) {
      if (!started || event.isComposing || !isEnabled()) return;

      const target = event.composedPath?.()[0] || event.target;
      if (keyboard.shouldIgnoreTarget(target)) return;

      const action = keyboard.mapKeyEvent(event);
      if (!action) return;

      if (!player.scan()) return;

      event.preventDefault();
      event.stopPropagation();

      if (action === 'reset') {
        setRate(rate.DEFAULT_RATE, 'key');
        return;
      }

      changeRate(action === 'plus' ? 1 : -1);
    }

    function scan() {
      if (!started) return null;

      const video = player.scan();
      state.active = Boolean(video);

      if (dock) dock.setActive(state.active && isEnabled());
      return video;
    }

    function queueScan() {
      if (scanQueued) return;
      scanQueued = true;

      const schedule = win.setTimeout ? win.setTimeout.bind(win) : setTimeout;
      schedule(() => {
        scanQueued = false;
        scan();
      }, 150);
    }

    function tick() {
      const path = doc?.location?.pathname || '';
      if (path !== lastPath) {
        lastPath = path;
        scan();
        return;
      }

      scan();
    }

    function applyExternalSettings(value) {
      const next = settings.normalizeSettings(value);
      if (settingsEqual(next, state.settings)) return;

      state.settings = next;
      syncDock();

      if (isEnabled()) {
        scan();
      } else if (dock) {
        dock.setActive(false);
      }
    }

    async function updateSettings(patch, { persist = true } = {}) {
      state.settings = settings.mergeSettings(state.settings, patch);
      syncDock();

      if (persist) await settingsStore.set(state.settings);

      if (isEnabled()) {
        scan();
      } else if (dock) {
        dock.setActive(false);
      }

      return state.settings;
    }

    function createDockInstance() {
      if (dock) return dock;

      dock = createDock({
        site,
        settings: state.settings,
        rate: state.rate ?? rate.DEFAULT_RATE,
        rateModule: rate,
        stepOptions: settings.VALID_STEPS,
        clampPosition: settings.clampPosition,
        onChange: (value) => setRate(value, 'dock'),
        onStep: (direction) => {
          if (player.scan()) changeRate(direction);
        },
        onSettingsChange: (patch) => updateSettings(patch),
        onResetSettings: () => updateSettings(settings.DEFAULT_SETTINGS),
        doc,
        win,
      });

      return dock;
    }

    async function start() {
      if (started) return;

      const [storedSettings, storedRate] = await Promise.all([
        settingsStore.get().catch(() => null),
        Promise.resolve().then(() => loadRate()).catch(() => null),
      ]);

      state.settings = settings.normalizeSettings(storedSettings);
      state.rate = storedRate === null || storedRate === undefined ? null : rate.clampRate(storedRate);

      createDockInstance();
      syncDock();

      if (state.rate !== null) player.setRate(state.rate);

      win.addEventListener('keydown', handleKeyDown, true);
      intervalId = win.setInterval(tick, 1000);

      const Observer = win.MutationObserver || globalThis.MutationObserver;
      if (Observer && doc?.documentElement) {
        observer = new Observer((records) => {
          for (const record of records) {
            for (const node of record.addedNodes || []) {
              if (node.nodeType !== 1) continue;
              if (
                node.tagName === 'VIDEO' ||
                (typeof node.querySelector === 'function' && node.querySelector('video'))
              ) {
                queueScan();
                return;
              }
            }
          }
        });
        observer.observe(doc.documentElement, { childList: true, subtree: true });
      }

      if (typeof win.addEventListener === 'function') {
        win.addEventListener('popstate', queueScan);
        win.addEventListener('pageshow', queueScan);
      }

      if (typeof doc?.addEventListener === 'function') {
        doc.addEventListener('visibilitychange', () => {
          if (!doc.hidden) scan();
        });
      }

      unsubscribeSettings = settingsStore.subscribe(applyExternalSettings);
      started = true;
      scan();
    }

    function stop() {
      if (!started) return;

      win.removeEventListener?.('keydown', handleKeyDown, true);
      win.clearInterval?.(intervalId);
      observer?.disconnect();
      unsubscribeSettings?.();

      if (dock) {
        dock.destroy?.();
        dock = null;
      }

      started = false;
    }

    function getState() {
      return {
        settings: state.settings,
        rate: state.rate,
        active: state.active,
        enabled: isEnabled(),
      };
    }

    return {
      start,
      stop,
      getState,
      setRate: (value) => setRate(value, 'api'),
      setRateFromKey: (value) => setRate(value, 'key'),
      updateSettings,
      scan,
      handleKeyDown,
    };
  }

  return { createApp };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createAppModule };
}
