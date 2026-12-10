# Speed Keys Studio v2.1 — Binge Kit & Player Extras (Design)

Date: 2026-12-10
Status: approved direction, pending doc approval
Research basis: truedread/netflix-1080p, lkmvip/netflix-4K-DDplus, milaq/firefox_addon_netflix-1080p, Meowsbot/auto-skip, Streaming Enhanced, Intro Skipper, Aniskip feature sets.

## Intent and why

v2.0 is a speed dock. The user asked for a v2.1 upgrade inspired by the
netflix-1080p family of extensions. Research showed the 1080p/4K forcing those
projects do (patching Netflix's Cadmium playercore, DD+ audio) requires
`webRequest`/blocking permissions, breaks whenever Netflix rotates the player
core, and is DRM-adjacent gray area — it does not fit this project's
"storage-only permission, dependency-free, subtitles-in-sync" identity.

What *does* fit, and what every popular streaming enhancer (auto-skip,
Streaming Enhanced, Aniskip, Intro Skipper) ships, is binge automation on top
of the site's own UI plus small player conveniences. The user picked
**"Binge kit + player extras"** as the scope.

## Goals

1. **Binge kit** — automatic clicks on the sites' own skip/next controls:
   - Skip intro (default **on**)
   - Skip recap (default **on**)
   - Skip credits/outro (default **off**)
   - Auto next episode (default **off**)
   - Dismiss "Are you still watching?" idle prompt (default **on**)
2. **New keys** — `S` skips intro on demand; `J` / `L` seek ∓10 s on Netflix,
   Crunchyroll, Prime Video (YouTube's native `J`/`L` is left alone).
3. **Player extras** — mouse wheel over the player adjusts volume
   (Netflix, Crunchyroll, Prime Video — YouTube has native wheel volume);
   double-click toggles fullscreen on Crunchyroll and Prime Video (Netflix
   and YouTube have native double-click fullscreen).
4. **Netflix household check helper (opt-in, default off)** — patch
   `fetch`/XHR in the page main world, intercept `netflix.com/graphql`
   responses that carry `data.clcsInterstitialLolomo` or
   `data.clcsInterstitialPlaybackV2`, and return `{}` for those payloads so
   the household interstitial never reaches the player. Response patching
   (rather than request blocking) keeps the player UI and controls working.
   This is client-side, needs no new permissions, and is clearly labeled
   as unofficial / use-at-your-own-risk (Netflix ToS).
5. **Feedback** — a short dock toast ("Intro skipped") reusing the existing
   `flash()` surface; announce changes to screen readers via the dock's
   `aria-live` region.
6. **Settings plumbing** — a new `binge`, `interactions`, and
   `householdBypass` in settings (version 3, migrated from 2), editable in
   the extension options page and popup; everything still gated by the
   existing per-site master switch.
7. **Docs/site** — README, website details/FAQ sections, and release notes
   updated; version bumped to 2.1.0; userscript and extension rebuilt.

## Non-goals / anti-goals

- **No quality forcing.** No 1080p/4K/DD+ patching, no `webRequest`
  permissions, no playercore swaps.
- **No ad skipping on YouTube.** Skip-ad clicking is cat-and-mouse and
  against creator revenue; out of identity.
- **No network calls.** No TMDB ratings, no telemetry — keeps the
  "private by default" claim true.
- **No fighting native behavior.** Keys are disabled where the site already
  binds them (YouTube `J`/`L`, YouTube wheel volume).

## Constraints

- Dependency-free, build via existing `build.js` concat; no toolchain.
- Permissions stay `["storage"]` only.
- Every core module stays a factory with `module.exports` for the unit suite
  (`npm run verify`: 47 unit + 14 E2E tests must keep passing and grow).
- Skips are `video.currentTime` / real DOM clicks only; captions stay in
  sync automatically since playback is continuous.
- Toast respects `prefers-reduced-motion`; controls stay ≥24 px targets.
- Binge scanning must be cheap: piggyback the existing 1 s tick, plus a
  bounded extra scan after DOM mutations, never a new high-frequency timer.

## Approaches considered

**A. Per-site selectors, specific only** — each site gets exact selectors for
its skip buttons. Cleanest, but brittle: selectors change with A/B tests and
localizations, and this is exactly what breaks the netflix-1080p family.

**B. Generic keyword catch-all only** (Meowsbot style) — scan visible buttons
for labels matching `skip`/`intro`/`recap`/`credits`/`outro`/`next episode`.
Robust across redesigns and languages we ship, but can false-positive on
unrelated buttons ("Skip navigation" links).

**C. Specific selectors + generic fallback (chosen)** — known, tested
selectors per site first (Netflix `data-uia` skip attributes, Prime
`data-testid`, Crunchyroll skip-button classes); when none match, a generic
visible-label scan with a deny-list (`Skip navigation`, `Skip ad`, nav links).
Each found button is clicked once, tracked in a `WeakSet` so a sticky button
is never clicked twice. Trades a little complexity for the best
resilience/false-positive balance.

For player extras there is one sensible way: a passive `wheel` listener and a
`dblclick` listener scoped to the player region (the `<video>`'s container),
reusing the app's enabled/site gating. No alternative worth sketching.

## The parts decided

- New module `src/core/binge.js`: `createBingeModule({ doc, settings, actions })`
  with `scan(site, { reason })` → performs enabled actions, returns
  `{ kind, label }` of what was skipped so the app can toast.
- New module `src/core/interactions.js`: wheel-volume and dblclick-fullscreen
  attach/detach with per-site feature map.
- `keyboard.js` maps `S`, `J`, `L` (plus `s`/`j`/`l` codes); app routes
  `skip` → binge scan, `seekBack`/`seekFwd` → bounded `currentTime` seek;
  both no-op unless a video is present and the site is enabled.
- Settings: `version: 3`, defaults
  `binge: { skipIntro: true, skipRecap: true, skipCredits: false, nextEpisode: false, dismissStillWatching: true }`,
  `interactions: { wheelVolume: true, doubleClickFullscreen: true }`,
  `householdBypass: false`. `normalizeSettings` migrates v2 payloads silently.
- Household helper: `src/core/household.js` (pure response transform +
  guarded fetch/XHR installer). The extension ships a second content script
  `household-main.js` on netflix.com with `"world": "MAIN"` and
  `"minimum_chrome_version": "111"`; enablement crosses the world boundary
  via `document.documentElement.dataset.speedKeysHousehold` (`'on'`/`'off'`),
  written by the app from settings and checked per request. The userscript
  installs the same module directly (`@grant none` = page context). Default
  off; the options page carries a plain-language ToS warning. Attribution to
  lkmvip's MIT-licensed `netflix_skip_household.js` in the module header and
  README.
- Extension popup gains a "Skip intro" button and binge toggles summary;
  options page gains "Binge automation", "Player interactions", and a
  Netflix "Household check" section.
- Dock: toast plus collapsible settings groups for the userscript (see
  resolution 5 below); no other dock chrome.
- `docs/` website + README get a "Binge kit" feature block; FAQ updated.

## Builder check resolutions

Settled 2026-12-10 after the design review; these were the open questions.

1. **Site × action matrix.** YouTube is never scanned by the binge module.
   | Action | Netflix | Crunchyroll | Prime Video | YouTube |
   | --- | --- | --- | --- | --- |
   | skip intro | yes | yes | yes | — |
   | skip recap | yes | — | yes | — |
   | skip credits/outro | — | yes | yes | — |
   | auto next episode | yes | yes | yes | native autoplay |
   | dismiss still watching | yes | — | yes | — |
   Encoded in `sites.js` as a `binge` capability list; scanning runs only on
   the existing `isWatchPath` pages.
2. **Manual skip.** `S` and the popup button are on-demand: they ignore the
   automation toggles and only target intro/recap buttons — never Next
   Episode or credits. No visible button = no-op; the popup says "Nothing to
   skip", the key itself is silent.
3. **Live verification.** Uses the user's own exported sessions in a
   throwaway headed profile (cookies parsed in memory only; never printed,
   committed, or copied; Crunchyroll needs headed Chromium for Cloudflare).
   Only selector/behavior results are recorded.
4. **Player region.** Per-site container selector: Netflix `.watch-video`,
   Crunchyroll `#vilos-player`, Prime `#dv-web-player`, YouTube
   `#movie_player`; listeners attach there (document fallback filtered to the
   video rect). Fullscreen requests the container, not the `<video>`, so site
   controls survive; YouTube and Netflix are excluded (native).
5. **Userscript settings UI.** The dock settings panel gains collapsible
   "Binge", "Player", and (Netflix-only) "Household" groups. Existing
   step/site controls and the default collapsed state are unchanged.
6. **One click per scan.** Highest-priority visible match: intro > recap >
   credits > next > still-watching; tracked in a `WeakSet`.
7. **Toast rules.** Automatic skips flash the dock visually but stay silent
   for screen readers; manual `S` announces through a dedicated
   visually-hidden live region. The existing speed live region is untouched.

## What's left to the builder

- Exact skip-button selectors per site, verified live with the provided
  sessions (headed browser) before shipping.
- Unit tests for the new modules + settings v3 migration; E2E cases in the
  existing harness.
- Popup/options/dock-group layout details and final copy.
- Version bump, rebuild, checksum, release + Pages site updates.
