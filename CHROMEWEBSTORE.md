# Chrome Web Store prep — Speed Keys Studio

## Listing

**Name:** Speed Keys Studio  
**Short description (132 chars max):**  
A draggable speed dock for Netflix, Crunchyroll, Prime Video, and YouTube. Presets, fine steps, and synced settings.

**Category:** Productivity  
**Language:** English

**Detailed description:**

Speed Keys Studio puts playback speed where you can see it.

Open the compact pill on Netflix, Crunchyroll, Prime Video, or YouTube and get a draggable dock with presets, a slider, fine `0.05×` steps, and one-click reset. Keyboard users can keep the dock collapsed and use `+`, `-`, and `0`; the current speed stays visible in the pill.

- `+` / numpad `+` / `=` speed up
- `-` / numpad `-` / `_` slow down
- `0` resets to `1×`
- Range `0.25×` to `4×`
- Pitch correction keeps voices natural
- The speed is restored after reloads and episode changes
- Subtitles stay in sync because the player renders them from the video clock
- Per-site on/off, step size, dock visibility, and start-collapsed preferences
- Extension settings sync with `chrome.storage.sync`

No analytics. No accounts. No remote code. Settings and speed stay in your browser.

## Single purpose

Change the playback speed of HTML5 video players on supported streaming sites and provide a visible speed control with persistent preferences.

## Permissions justification

| Permission | Why it is needed |
| --- | --- |
| `storage` | Saves the user's step size, dock visibility, start-collapsed preference, per-site switches, and dock position. In the extension these preferences sync with `chrome.storage.sync`. |
| `activeTab` | Lets the popup identify the video tab the user opened it on and send that tab a speed change or site toggle. |

## Host access

Content scripts are limited to:

- `https://www.netflix.com/*`
- `https://www.crunchyroll.com/*`
- `https://www.primevideo.com/*`
- `https://www.youtube.com/*`

They need host access to find the page's `<video>` element, change its playback rate, and render the dock. The extension does not read page content beyond the video element, its dimensions, and the player container needed to locate it.

## Data use / privacy

- No personal data is collected.
- No cookies, tokens, passwords, watch history, or page content are read.
- No analytics, telemetry, advertising, or remote configuration.
- Settings are stored locally (`localStorage`) or in `chrome.storage.sync`.
- No remote code. All JavaScript ships in the extension package.
- Privacy policy: `PRIVACY.md` (publish at a public URL before submitting).

## Assets

| Asset | Status |
| --- | --- |
| `icons/icon16.png` | Present |
| `icons/icon48.png` | Present |
| `icons/icon128.png` | Present |
| Screenshot 1280×800 — dock | `docs/screenshots/dock-expanded.png` |
| Screenshot 1280×800 — options | `docs/screenshots/options.png` |
| Screenshot — popup | `docs/screenshots/popup.png` (320×370; compose a 1280×800 store capture) |
| Privacy policy URL | Publish `PRIVACY.md` |
| ZIP | Exclude `.git/`, `node_modules/`, tests, docs, and `CHROMEWEBSTORE.md` |

## Reviewer test instructions

1. Load the unpacked extension.
2. Open a public YouTube video, for example `https://www.youtube.com/watch?v=dQw4w9WgXcQ`.
3. Confirm the speed pill appears below the YouTube header.
4. Press `+` and confirm the video's playback rate increases; press `0` to reset.
5. Click the pill, choose a preset, and move the slider.
6. Open the extension popup; confirm it shows YouTube, the current speed, and the site toggle.
7. Open the options page and change the step size; reload the video tab and confirm it persists.

No login is required for the YouTube test. Netflix, Crunchyroll, and Prime Video need the reviewer's own account.

## Version history

- **2.0.0** — Initial store candidate. Dock, presets, slider, settings, YouTube support, popup/options, synced preferences.

## Pre-publish checklist

- [x] Manifest V3
- [x] Icons exist at 16/48/128
- [x] No remote code or `eval`
- [x] Permissions limited to `storage` and `activeTab`
- [x] Host access limited to four sites
- [x] Privacy policy drafted
- [x] Store listing copy drafted
- [ ] Privacy policy published at a public URL
- [x] 1280×800 dock and options screenshots captured
- [ ] 1280×800 popup composition captured
- [ ] ZIP built without dev files
- [x] Manual test in a clean Chrome profile (YouTube live)
- [ ] Chrome Web Store developer account and $5 registration
