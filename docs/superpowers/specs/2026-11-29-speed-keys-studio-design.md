# Speed Keys Studio — Design

**Date:** 2026-11-29
**Status:** Approved by delegation (“you chose and go”)
**Version:** 2.0.0

## Intent

Turn the working three-site speed utility into a small, polished product: a control deck users can see and operate, real settings, a fourth high-value site, and the engineering spine that makes future changes safe.

## Goals

- Replace the transient HUD with a compact pill that expands into a draggable control deck.
- Add presets, a native range slider, step controls, reset, and an in-page settings panel.
- Keep the existing keyboard contract: `+`, `=`, numpad `+`, `-`, `_`, numpad `-`, `0`.
- Add YouTube (`/watch`) as a fourth supported site.
- Add an extension popup and options page backed by `chrome.storage.sync`.
- Add unit tests, Playwright E2E tests, and GitHub Actions CI.
- Keep the userscript and extension generated from one source.

## Non-goals

- More sites beyond YouTube in this release.
- Subtitle offset / delay controls; subtitles remain untouched and follow the player clock.
- Analytics, accounts, or remote configuration.
- Chrome Web Store submission; store-prep docs are included but publishing is separate.

## Constraints

- Runtime must stay dependency-free: no framework, no bundler required at install time.
- Userscript remains a single file; extension remains an unpacked MV3 folder.
- Shadow DOM for the dock so site CSS cannot break it.
- Native `<input type="range">` for the slider for accessibility and keyboard support.
- The extension must request only `storage`; no broad host permissions.
- Settings sync across devices in the extension; localStorage in the userscript.
- Per-origin rate persistence stays in `localStorage` so reload/episode behavior is unchanged.

## Alternatives Considered

1. **Monolithic upgrade** — keep one file and bolt on UI. Fastest, but settings, popup, and tests would duplicate logic. Rejected.
2. **Framework/bundler** — React/Vite for the dock and popup. Better component ergonomics, but adds a build toolchain and bundle weight to a content script. Rejected for this size.
3. **Add many sites first** — YouTube, Disney+, Max, Hulu. Broad reach, but each player needs live verification and ongoing maintenance. Deferred; YouTube is the one free-to-test addition.

## Chosen Approach

A dependency-free modular core plus thin host bootstraps:

- `src/core` — pure logic: rate math, settings normalization, site detection, key mapping, player watcher, storage adapters.
- `src/ui` — dock and settings panel, rendered in a shadow root.
- `src/host` — userscript and extension wiring.
- `src/extension` — popup and options page assets.
- `build.js` — concatenates modules into the userscript and extension content script, generates extension defaults, and copies static assets.

## User Experience

### Collapsed pill

```text
┌──────────────────┐
│ ● 1.50×      ⌃   │
└──────────────────┘
```

- Always visible when the dock is enabled.
- Site-coloured dot and accent.
- Draggable by the pill or header; position clamped to the viewport.
- Click or `Enter` expands.

### Expanded deck

```text
┌────────────────────────────────┐
│ ⠿  Speed Keys        Netflix ⌄  │
│  1.50×   subtitles in sync     │
│  ─────────●─────────────       │
│  [0.5] [0.75] [1] [1.25] [1.5] │
│  [1.75] [2]                    │
│  [−] [Reset] [+]        [⚙]    │
│  + / − adjust · 0 reset        │
└────────────────────────────────┘
```

- Key press expands the deck briefly, then it collapses back to the pill.
- Hover/focus keeps it open; `Escape` collapses.
- The slider uses a fine `0.05×` granularity, independent of the keyboard step; the key step only controls `+` / `−`.
- Preset buttons show the active state.
- Settings gear opens an inline panel: key step size, show dock, start collapsed, per-site enable, reset settings.

## Settings

```js
{
  step: 0.25,                 // keyboard step: 0.05 | 0.1 | 0.25 | 0.5
  showDock: true,
  startCollapsed: true,
  perSite: {
    netflix: true,
    crunchyroll: true,
    primevideo: true,
    youtube: true
  },
  position: { x: null, y: null }, // null = default top-right
  version: 2
}
```

Invalid or missing values normalize to defaults. Unknown sites default to enabled.

## Site Adapters

| Site | Hosts | Watch condition | Video |
| --- | --- | --- | --- |
| Netflix | `*.netflix.com` | path contains `/watch/` | largest visible video |
| Crunchyroll | `*.crunchyroll.com` | path contains `/watch/` | largest visible video |
| Prime Video | `*.primevideo.com` | `#dv-web-player` visible with a video | player video |
| YouTube | `*.youtube.com` | path is `/watch` | largest visible video |

## Persistence

- Current rate: `localStorage` key `speed-keys:rate` (migrates `nf-speed-keys:rate`).
- Settings: `localStorage` key `speed-keys:settings` in the userscript; `chrome.storage.sync` key `speedKeysSettings` in the extension.
- Dock position lives in settings.

## Testing

- Node `node:test` unit tests for rate math, settings, key mapping, site detection, store adapters, and the player watcher using a fake video.
- Playwright E2E against a local harness page with a real `<video>`; covers pill/dock, presets, slider, keyboard, settings persistence, and drag. A second E2E maps `www.youtube.com` to a local HTTPS page, loads the unpacked extension, and covers the content script, popup messaging, and site toggle.
- GitHub Actions: build, unit tests, E2E on Chromium.

## Risks

- Content-script isolated world and shadow DOM differences: E2E harness plus real-site smoke tests.
- YouTube player resets: the existing ratechange guard retries once per second.
- Settings sync races: last write wins; content script listens for storage changes.
- Dock overlap with player controls: default top-right, draggable, collapsible.
