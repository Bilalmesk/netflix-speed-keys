# Speed Keys Studio v2.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Speed Keys Studio 2.0 — a dock-based speed controller for Netflix, Crunchyroll, Prime Video, and YouTube, with settings, extension popup/options, tests, and CI.

**Architecture:** Dependency-free modular core (`src/core`), shadow-DOM dock (`src/ui`), thin host bootstraps (`src/host`), and a concatenating `build.js` that emits the userscript and extension content script. Settings use localStorage in the userscript and `chrome.storage.sync` in the extension.

**Tech Stack:** Vanilla ES2020, Node `node:test`, Playwright, GitHub Actions, MV3.

**Spec:** `docs/superpowers/specs/2026-11-29-speed-keys-studio-design.md`

**Status (2026-11-29):** Tasks 1–6 are implemented and verified. The code review findings were addressed: disabled-site rate enforcement, slider step reachability, expanded-position clamping, in-dock per-site toggle, extension content-script/popup E2E, active-preset contrast, and the minor lifecycle/registry items. `npm run verify`: 47 unit tests, 14 Playwright tests. YouTube was live-tested (dock, keys, popup, site toggle, SPA navigation); Prime Video and Crunchyroll v2 re-runs were blocked because the supplied cookie files are no longer present, while their v1.2.0 live runs passed.

## Global Constraints

- Runtime dependencies: none.
- Userscript output: `netflix-speed.user.js`; extension output: `netflix-speed-extension/`.
- Current rate key: `speed-keys:rate`; migrate `nf-speed-keys:rate`.
- Settings key: `speed-keys:settings` (localStorage), `speedKeysSettings` (chrome.storage.sync).
- Rate range `0.25`–`4`; default `1`.
- Preserve `+`, `=`, numpad `+`, `-`, `_`, numpad `-`, `0`.
- Extension permissions: `storage`, `activeTab` only.
- Dock must be keyboard accessible and respect `prefers-reduced-motion`.

## Review Focus

- A missing or malformed settings object must not break the dock or playback.
- A site not listed in `perSite` must default to enabled, not disabled.
- The slider must clamp and round to the configured step without floating-point drift.
- Rate changes from the player's own UI must not fight the dock in a loop.
- The dock must survive SPA navigation, fullscreen, reload, and extension storage changes.

---

### Task 1: Pure core + unit tests

**Files:**
- Create: `src/core/rate.js`, `src/core/settings.js`, `src/core/keyboard.js`, `src/core/sites.js`
- Test: `tests/rate.test.js`, `tests/settings.test.js`, `tests/keyboard.test.js`, `tests/sites.test.js`

**Interfaces:**
- `createRateModule() -> { DEFAULT_RATE, MIN_RATE, MAX_RATE, clampRate, formatRate, parseRate, stepRate }`
- `createSettingsModule() -> { DEFAULT_SETTINGS, SETTINGS_KEY, normalizeSettings, mergeSettings, isSiteEnabled, clampPosition }`
- `createKeyboardModule() -> { mapKeyEvent, shouldIgnoreTarget }`
- `createSitesModule() -> { SITES, detectSite }`

- [ ] Write failing tests for clamping/step/format, invalid settings, per-site defaults, key mapping, and site hosts/paths.
- [ ] Run `node --test tests/*.test.js` and confirm failures.
- [ ] Implement the four modules with UMD-style CJS exports.
- [ ] Re-run tests; confirm pass.
- [ ] Commit.

### Task 2: Storage, player, app wiring

**Files:**
- Create: `src/core/store.js`, `src/core/player.js`, `src/core/app.js`
- Test: `tests/store.test.js`, `tests/player.test.js`, `tests/app.test.js`

**Interfaces:**
- `createStoreModule() -> { createLocalStore, createChromeStore, createMemoryStore }`
- `createPlayerModule() -> { createPlayer }`; player: `setRate`, `getRate`, `step`, `reset`, `attach`, `scan`, `destroy`
- `createAppModule() -> { createApp }`; app: `start`, `stop`, `getState`, `setRate`, `setSettings`, `handleKey`

- [ ] Write failing tests with fake storage and fake video objects.
- [ ] Implement store adapters, rate watcher/guard, and app orchestration.
- [ ] Re-run tests; confirm pass.
- [ ] Commit.

### Task 3: Dock UI + harness build

**Files:**
- Create: `src/ui/styles.js`, `src/ui/dock.js`, `src/host/userscript.js`, `src/host/extension.js`, `src/host/shared.js`
- Modify: `build.js`
- Create: `tests/harness/index.html`, `tests/harness/server.js`
- Test: `tests/e2e/dock.spec.js` (written before implementation for red)

**Interfaces:**
- `createDock({ site, settings, rate, onChange, onSettingsChange, onCollapse }) -> { update, setSettings, destroy, element }`
- `startSpeedKeys({ site, store, rateStore, dockFactory })`

- [ ] Write the failing E2E spec for pill/dock, presets, slider, keys, and persistence.
- [ ] Implement styles and dock with shadow DOM, drag, collapse, settings panel.
- [ ] Implement shared host wiring and both host bootstraps.
- [ ] Update `build.js` to concatenate modules and generate the harness bundle.
- [ ] Run `npm run build` and E2E; confirm pass.
- [ ] Commit.

### Task 4: Extension popup, options, and manifest

**Files:**
- Create: `src/extension/popup.html`, `popup.js`, `popup.css`, `options.html`, `options.js`, `options.css`
- Modify: `netflix-speed-extension/manifest.json`, `build.js`
- Test: `tests/e2e/extension.spec.js` (load unpacked in Chromium, test popup/options)

- [ ] Write the failing extension E2E spec.
- [ ] Implement popup messaging (`get-state`, `set-rate`, `set-settings`) and options storage form.
- [ ] Update manifest with `action`, `options_ui`, `storage`, `activeTab`.
- [ ] Run E2E; confirm pass.
- [ ] Commit.

### Task 5: CI, package metadata, docs

**Files:**
- Create: `package.json`, `playwright.config.js`, `.github/workflows/ci.yml`, `PRIVACY.md`, `CHROMEWEBSTORE.md`
- Modify: `README.md`, `build.js`

- [ ] Add scripts `build`, `test`, `test:e2e`, `verify`.
- [ ] Add CI workflow: npm ci, build, unit tests, Playwright install, E2E.
- [ ] Rewrite README for v2 (dock, settings, YouTube, development).
- [ ] Add store-prep and privacy docs.
- [ ] Run `npm run verify`; confirm pass.
- [ ] Commit.

### Task 6: Real-site smoke tests + screenshots

**Files:**
- Create: `tests/smoke/README.md`, `docs/screenshots/*.png`
- Modify: none

- [ ] Run the userscript on YouTube, Prime Video, and Crunchyroll.
- [ ] Verify keys, dock, settings, and subtitle rendering.
- [ ] Capture dock screenshots from the harness.
- [ ] Commit screenshots/docs.
- [ ] Merge `v2-studio` to `main`, push, and confirm CI.
