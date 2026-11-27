# Speed Keys for Netflix, Crunchyroll & Prime Video

Control playback speed from the keyboard on Netflix, Crunchyroll, and Prime Video. Subtitles stay in sync because each player renders them from the video's own timestamp.

## Keys

| Key | Action |
| --- | --- |
| `+` (or numpad `+`) | Speed up by `0.25×` |
| `-` (or numpad `-`) | Slow down by `0.25×` |
| `0` | Reset to normal speed (`1×`) |

The physical `=` key also works for speeding up, so you don't have to hold Shift.

- Range: `0.25×` to `4×`
- The current speed is shown in a small on-screen indicator.
- The speed is saved and automatically re-applied after reloads and episode changes.
- If the player resets the speed internally, the script puts it back.
- Pitch correction is enabled, so voices sound natural instead of chipmunk-like.
- The indicator uses the site's accent colour: red on Netflix, orange on Crunchyroll, blue on Prime Video.

## Supported sites

| Site | Where it works |
| --- | --- |
| Netflix | `www.netflix.com/watch/...` |
| Crunchyroll | `www.crunchyroll.com/watch/...` |
| Prime Video | `www.primevideo.com/detail/...` while the full player is open |

On Prime Video the script deliberately ignores browse pages and the muted hero trailer. The keys start working only when the full-screen player is open.

## How subtitles stay in sync

Subtitles are not a separate timeline that needs adjusting. Netflix, Crunchyroll, and Prime Video all render their subtitles from the video's current playback time. When the script changes `video.playbackRate`, the subtitle renderer follows the same clock, so captions speed up or slow down with the picture and remain aligned.

The script never touches subtitle tracks, caption styling, or the player's subtitle menus.

## Option 1: Tampermonkey userscript (easiest)

1. Install the [Tampermonkey](https://www.tampermonkey.net/) browser extension.
2. Open the Tampermonkey dashboard, go to **Utilities → Import from file**, and select `netflix-speed.user.js`.
3. Open a video on Netflix, Crunchyroll, or Prime Video, click the player once, and press `+` / `-`.

You can also create a new script, delete the template, paste the entire contents of `netflix-speed.user.js`, and save.

> **Important:** import from the file, or paste from a plain text editor. A stray line such as `line 8` inside the `==UserScript==` header prevents Tampermonkey from running the script.

## Option 2: Chrome / Edge extension

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the `netflix-speed-extension` folder.
5. Open a video on any supported site and press `+` / `-`.

Install only one of the two options. Both do the same thing, and running both at once would make every key press count twice.

## Notes and troubleshooting

- Click somewhere in the video page once so the player has keyboard focus.
- `+` is usually **Shift + =** on a US keyboard. The physical `=` key also works, as does the numpad `+`.
- The keys are ignored while you are typing in a search box or another text field.
- The site's own playback-speed menu may still show `1×` or `1x`. The script changes the video element directly, so use the `+` / `-` keys instead.
- On Crunchyroll, the player's speed badge can stay at `1x` even while the video is running faster. The script keeps the real rate applied.
- On Prime Video, the keys only respond while the full player is open, not on the title page or the muted background trailer.
- If an ad is playing on an ad-supported tier, the ad may also be sped up. That is a side effect of changing the shared video element.
- At very high or very low speeds, some browsers mute audio automatically. That is a browser limitation, not the script.
- If the indicator does not appear, check that the script or extension is enabled for the site, reload the watch page, and click the video once.
- If you previously installed an older Netflix-only copy, remove it before importing this one so the keys are not handled twice.

## Development

- `netflix-speed.user.js` is the source of truth.
- `node build.js` regenerates `netflix-speed-extension/content.js` from the userscript body.
- `node --check netflix-speed.user.js` and `node --check netflix-speed-extension/content.js` validate the syntax.

The repository name is historical; the script now supports all three sites.

## Changelog

- **1.2.0** — Crunchyroll and Prime Video support, site-specific video detection, per-site accent colours, shared rate storage with migration from the old Netflix key.
- **1.1.0** — Capture-phase key handling at `document-start`, numpad support, physical `=` key, rate-change guard.
- **1.0.0** — Initial Netflix release.

## License

MIT
