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

  // The player-frame branch has its own postMessage bridge; answering the
  // popup from an iframe would race the top frame's response.
  if (host && !host.frame) {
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
            binge: Array.isArray(host.site.binge) ? host.site.binge : [],
            rate: state.rate,
            remaining: state.remaining,
            settings: state.settings,
            watchPage: host.site.isWatchPath(speedKeysExtensionWindow.location.pathname),
            active: state.active,
            video: state.video,
            enabled: state.enabled,
            skippable: state.skippable,
          });
        });
        return true;
      }

      if (message.type === 'speedkeys:set-rate') {
        host.ready.then(() => {
          const rate = host.app.setRate(Number(message.rate));
          sendResponse({ ok: rate !== null, rate });
        });
        return true;
      }

      if (message.type === 'speedkeys:seek') {
        host.ready.then(() => {
          const valid = message.seconds === 10 || message.seconds === -10;
          sendResponse({ ok: valid && host.app.seekBy(message.seconds) });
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
        host.ready
          .then(() => host.skip(typeof message.kind === 'string' ? message.kind : ''))
          .then((result) => {
            sendResponse({
              ok: true,
              skipped: Boolean(result),
              kind: result?.kind ?? null,
            });
          })
          .catch(() => sendResponse({ ok: false, skipped: false }));
        return true;
      }

      return false;
    });
  }
}
