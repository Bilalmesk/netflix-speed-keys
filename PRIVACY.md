# Privacy

StreamCue does not collect, transmit, sell, or share personal data.

## What is stored

- **Current playback speed** — stored in the browser's `localStorage` for the streaming site you are using (`speed-keys:rate`). It never leaves your browser.
- **Preferences** — step size, dock visibility, start-collapsed, per-site switches, binge/player switches, household preference, and dock position.
  - In the userscript: `localStorage` (`speed-keys:settings`).
  - In the extension: `chrome.storage.sync` (`speedKeysSettings`). Chrome may sync this small settings object between browsers signed in to the same Chrome profile, under Google's sync terms.

## What is not accessed

- No cookies, passwords, tokens, watch history, or page content are read or transmitted.
- No analytics, telemetry, advertising, or remote configuration.
- No external network requests. The extension only runs content scripts on the supported sites (including Crunchyroll's own player frame) and talks to the active tab when you open its popup.

## Permissions

- `storage` — save and sync the preferences above.
- Content scripts on `netflix.com`, `crunchyroll.com` (plus its `static.crunchyroll.com` player frame), `primevideo.com`, and `youtube.com` — change the playback rate, click the site's own skip controls, and render the dock. The popup talks only to those declared content scripts.

## Removing data

Clear the extension's data from `chrome://extensions` or clear site data for the streaming site. Uninstalling the extension removes its stored settings.
