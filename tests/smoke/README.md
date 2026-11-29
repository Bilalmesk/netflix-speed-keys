# Live smoke tests

The automated suite covers the dock, player math, storage, extension pages, and build. Live-site checks are manual because they need real accounts and DRM playback.

## Ground rules

- Use a throwaway browser profile.
- Never commit cookies, tokens, or exported session files.
- Delete the profile when finished.
- Install either the userscript or the extension, not both.

## Checklist

For each supported site:

1. Open a watch page and start playback.
2. Confirm the speed pill appears below the site header.
3. Press `+`, `-`, and `0`; confirm the video speed and pill update.
4. Expand the dock; try a preset and the slider.
5. Open the settings gear; change the step to `0.5×`; confirm `+` moves by `0.5×`.
6. Reload; confirm the saved speed and settings return.
7. Enable subtitles; confirm the caption text tracks the video at `1.5×` and `2×`.
8. Drag the dock; reload; confirm the position returns.

Site-specific notes:

- **Netflix** — watch pages use `/watch/...`; hidden preview videos are ignored.
- **Crunchyroll** — the player's own speed badge may stay at `1x`; the video rate is what matters. Concurrent-stream limits can show “Stream Limit Reached”; close other streams or wait.
- **Prime Video** — the keys only respond while `#dv-web-player` is open. Browse pages and the muted hero trailer are ignored.
- **YouTube** — `/watch` only; Shorts are not supported in 2.0.
