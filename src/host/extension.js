'use strict';

const speedKeysExtensionWindow = globalThis;

if (!speedKeysExtensionWindow.__speedKeysStudioStarted && typeof chrome !== 'undefined') {
  speedKeysExtensionWindow.__speedKeysStudioStarted = true;

  const host = createHostModule().startSpeedKeys({
    storageKind: 'chrome',
    storage: chrome,
    doc: document,
    win: speedKeysExtensionWindow,
  });

  if (host) {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!message || typeof message.type !== 'string') return false;

      if (message.type === 'speedkeys:get-state') {
        host.ready.then(() => {
          const state = host.app.getState();
          sendResponse({
            ok: true,
            site: {
              id: host.site.id,
              label: host.site.label,
              accent: host.site.accent,
              onAccent: host.site.onAccent,
            },
            rate: state.rate,
            settings: state.settings,
            active: state.active,
            enabled: state.enabled,
          });
        });
        return true;
      }

      if (message.type === 'speedkeys:set-rate') {
        host.ready.then(() => {
          host.app.setRate(Number(message.rate));
          sendResponse({ ok: true, rate: host.app.getState().rate });
        });
        return true;
      }

      if (message.type === 'speedkeys:set-settings') {
        host.ready
          .then(() => host.app.updateSettings(message.patch))
          .then(() => sendResponse({ ok: true, settings: host.app.getState().settings }))
          .catch(() => sendResponse({ ok: false }));
        return true;
      }

      if (message.type === 'speedkeys:skip') {
        host.ready.then(() => {
          try {
            const result = host.app.manualSkip();
            sendResponse({
              ok: true,
              skipped: Boolean(result),
              kind: result?.kind ?? null,
            });
          } catch {
            sendResponse({ ok: false });
          }
        });
        return true;
      }

      return false;
    });
  }
}
