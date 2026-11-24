# Watch Later Button

Save YouTube videos to Watch Later in one click. Clean, minimal, privacy-first extension for Chrome, Firefox, and Edge. Zero data collection.

## Download & Install

<div align="center">

<a href="https://chromewebstore.google.com/detail/watch-later-button/igehcnnhegiagilpnablldbbcnjabkab">
  <img src="/banner/get_for_chrome.svg" alt="Chrome Web Store" width="220" height="60">
</a>
<a href="https://addons.mozilla.org/en-US/firefox/addon/watchlaterbutton/">
  <img src="/banner/get_for_firefox.svg" alt="Firefox Add-ons" width="220" height="60">
</a>
<a href="https://microsoftedge.microsoft.com/addons/detail/poopocdoinnkiddflgklibkgmmlidfpa">
  <img src="/banner/get_for_edge.svg" alt="Microsoft Edge Add-ons" width="220" height="60">
</a>

</div>

## Key Features

- **One-click save** - Add videos to your YouTube Watch Later playlist without opening extra menus, with a loading indicator and confirmation when YouTube completes the action.
- **Watch pages, Shorts & video cards** - Save from regular video pages (`/watch`), YouTube Shorts (`/shorts`), and video cards across Home, Subscriptions, Channel pages, and Search results.
- **Configurable undo** - Click the same button again during the circular countdown to remove the saved video. Choose Off, 10 seconds (default), 15 seconds, or a custom duration from 1 to 60 seconds. Saving does not wait for the countdown to finish.
- **Custom keyboard shortcut** - Save or undo with `Alt + W` by default, or record your own combination in Settings. Button tooltips show your configured shortcut, and the hotkey does not trigger while typing in input fields.
- **Appearance controls** - Choose a color preset, use the color picker, or enter HEX/HEX8 values; adjust opacity from 0% to 100% and test the button in the interactive preview. Hover tone and icon contrast are calculated automatically.
- **Per-surface controls** - Independently enable or disable buttons on watch pages, Shorts, and video cards. The keyboard shortcut also respects these switches.
- **Live settings updates** - Changes apply across open YouTube tabs without a reload. Preferences persist across browser restarts, with a one-click reset to defaults.
- **Playlist & update access** - Open Watch Later directly from the popup and choose whether the What's new tab opens automatically after extension updates.
- **26 languages** - Localized interface and button tooltips, with bundled Cyrillic and Latin-Extended fonts for supported languages.
- **Privacy-first** - Zero analytics, zero tracking, no remote scripts, and no user data collection.

## How to Use

Sign in to YouTube in your browser so videos can be saved to your account's Watch Later playlist.

1. **Watch Page:** Click the button beneath the video player, next to YouTube's action buttons.
2. **Shorts:** Click the button in the vertical action panel beside the active Short.
3. **Feeds & Search:** Click the button on a video card. On Home it appears in the thumbnail's upper-left corner; in Search it appears beside the card's menu.
4. **Keyboard:** Press `Alt + W` (or your custom shortcut) for the current video or Short, or hover over a card in a feed and press the shortcut.
5. **Undo:** After a confirmed save, click the same button or repeat the shortcut before the countdown ends. With the undo timer set to Off, only a brief confirmation is shown.
6. **Settings:** Click the extension icon, then Settings to customize appearance, record a shortcut, adjust the undo timer, select button locations, or turn update notifications on or off. Changes save automatically.
7. **Saved Videos:** Open the extension popup and click Watch Later to open your playlist on YouTube.

## Privacy & Security

This extension does **not**:
- Collect personal data
- Track user activity or browsing history
- Communicate with external analytics or tracking servers
- Request unnecessary host or identity permissions

The extension runs in your browser and sends playlist changes to YouTube through your existing signed-in session. Preferences are stored locally and can sync through your browser's built-in settings storage. Content scripts run only on YouTube, and the only additional permission is `storage`.

## Feedback & Support

- [📖 Official Website & Blog](https://watchlater.alxple.com/) - Documentation and release notes
- [🐛 Report an Issue](https://github.com/alxple/Watch-Later-button/issues) - GitHub Issues
- [⭐ Chrome Reviews](https://chromewebstore.google.com/detail/watch-later-button/igehcnnhegiagilpnablldbbcnjabkab/reviews) - Rate on Chrome Web Store
- [⭐ Firefox Reviews](https://addons.mozilla.org/firefox/addon/watchlaterbutton/reviews/) - Rate on Mozilla Add-ons
- [☕ Buy Me a Coffee](https://www.buymeacoffee.com/pletnovalex) - Support project development

## License

This project is licensed under the GNU General Public License v3.0 - see the [LICENSE](LICENSE) file for details.

Crafted with ❤️ in 🇩🇪 for YouTube lovers everywhere.


---

## System Overview
Watch Later Button is a Manifest V3 browser extension for Chrome, Firefox, and Edge backed by an esbuild TypeScript build pipeline and a Jekyll + Tailwind CSS documentation/demo site. The extension uses a zero-background-fetch architecture: `background.ts` handles only install/update lifecycle tabs, while in-page content scripts (`src/ts/saveto.ts` in the `ISOLATED` world and `src/ts/youtube-bridge.ts` in the `MAIN` world) communicate over DOM `CustomEvent`s to dispatch YouTube `yt-action` playlist mutations directly within the user's authenticated session.

## Subdirectories & System Boundaries
- [Extension Source (`./src`)](./src/README.md) - Manifest V3 extension source: `background.ts`, `manifest.base.json`, [shared contracts (`./src/shared/README.md`)](./src/shared/README.md), [content scripts (`./src/ts/README.md`)](./src/ts/README.md), [popup UI (`./src/popup/README.md`)](./src/popup/README.md), and [info pages (`./src/pages/README.md`)](./src/pages/README.md).
- [Build & Automation Tooling (`./scripts`)](./scripts/README.md) - esbuild bundler, Chrome/Firefox manifest generator, store-policy linter, ZIP packager (`build.mjs`), local telemetry relay (`devtools-relay.mjs`), and debug Chrome launchers.
- [Documentation & Demo Site (`./docs`)](./docs/README.md) - Jekyll + Tailwind CSS site and [build/demo scripts (`./docs/scripts/README.md`)](./docs/scripts/README.md) that synchronize extension version/assets and host an in-browser popup demo.

## Global Invariants
- **Zero Background Message Passing & Remote Fetch**: `src/background.ts` registers no `runtime.onMessage` listeners; all YouTube playlist mutations occur in-page via `src/ts/youtube-bridge.ts` (`yt-action` / `/youtubei/v1/browse/edit_playlist`) within the active YouTube tab.
- **Strict Cross-Realm Isolation**: `src/ts/saveto.ts` (`ISOLATED`) and `src/ts/youtube-bridge.ts` (`MAIN`) communicate exclusively via validated JSON-serialized `wl-playlist-request` / `wl-playlist-response` DOM `CustomEvent`s (`src/shared/protocol.ts`).
- **Dual-Tier Last-Write-Wins Storage**: Settings across `src/shared/storage.ts`, `src/popup/popup.ts`, `src/pages/pages.ts`, `src/ts/saveto.ts`, and `src/background.ts` arbitrate `local` and `sync` storage using monotonic `<key>UpdatedAt` timestamps (`localTime >= syncTime`).
- **Deterministic Store-Compliant Packaging**: `scripts/build.mjs` compiles TypeScript entry points to IIFE `.js` outputs, generates target-specific Chrome (`service_worker`) and Firefox (`scripts` + `browser_specific_settings.gecko`) manifests, and fails the build on unresolved `{{[A-Z_]+}}` tokens or `chromewebstore.google.com` references in Firefox builds.
- **Offline Site & Demo Isolation**: `docs/` builds deterministically offline (network store-rating scraping is isolated to `rating:update` / `build:seo`), and `docs/scripts/popup-demo-adapter.js` sandboxes popup storage in-memory with `structuredClone` and validates `wl-popup-demo` `postMessage` frames.

## Global Side Effects
- Builds target extension bundles and release ZIP archives in `dist/` (`scripts/build.mjs`).
- Injects Watch Later buttons and styles into `https://www.youtube.com/*` and dispatches YouTube `yt-action` POST requests (`src/ts/`).
- Reads and writes browser `storage.local` and `storage.sync` and opens `pages/welcome.html` / `pages/update.html` tabs on install/update (`src/`).
- Generates `docs/assets/popup-demo/`, `docs/_data/*.json`, `docs/assets/css/tailwind.css`, and static Jekyll output (`docs/`).

## System Verification
- Run: `npm run typecheck`
- Run: `npm run ci`
- Run: `npm run test:demo`
