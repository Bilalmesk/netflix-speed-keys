'use strict';

// MAIN-world host for the optional Netflix household-check helper.
// MV3 content scripts run in an isolated world by default, so they cannot
// see the page's own fetch/XHR. This tiny file is built separately and
// registered in the manifest with "world": "MAIN" so the patch can wrap the
// page's network functions. It installs immediately and stays passive until
// the isolated world's app writes the 'on' flag to
// document.documentElement.dataset.speedKeysHousehold (settings-driven).

(() => {
  'use strict';

  if (globalThis.__speedKeysHouseholdHostStarted) return;
  globalThis.__speedKeysHouseholdHostStarted = true;

  try {
    createHouseholdModule().install({
      win: globalThis,
      isEnabled: () => {
        try {
          return document.documentElement?.dataset?.speedKeysHousehold === 'on';
        } catch {
          return false;
        }
      },
    });
  } catch {
    // Never break the page: the helper is opt-in and best-effort.
  }
})();
