# Documentation & Interactive Demo Scripts (`docs/scripts`)

## Overview
The `docs/scripts` component package contains build-time generators, Chrome API mock adapters, and rating synchronization scripts powering the Jekyll static website and its interactive browser popup demonstration. It packages the extension popup (`src/popup/`) into a web-runnable iframe demo with in-memory storage mocks and postMessage state synchronization, simulating YouTube video saving and settings in real time.

## Interface
- Build Generators:
  - `build-popup-demo.mjs`:
    - Compiles `src/popup/` assets into `docs/assets/popup-demo/`.
    - Injects `demo-data.js` containing `{ version, locale, messages }` resolved from `src/_locales/`.
    - Injects `popup-demo-adapter.js` before `popup.js` to provide in-memory browser API mocks.
    - Resolves external link anchors (`watch-later-link`, `feedback-link`, etc.) using `docs/_data/stores.yml`.
  - `build-extension-data.mjs`:
    - Extracts `version` from `src/manifest.base.json` and writes `docs/_data/extension.json`.
  - `build-icons.mjs`:
    - Reads SVG icons from `docs/assets/icons/ui/` and compiles viewBox and inner markup into `docs/_data/ui_icons.json`.
  - `update-store-rating.mjs`:
    - CLI tool with `--dry-run` flag.
    - Scrapes public Chrome Web Store listing page, extracts rating value and review count with multi-regex fallbacks, and updates `docs/_data/store_rating.json`.
- Runtime Demo Controller & Mock Adapters:
  - `popup-demo-adapter.js`:
    - Runs inside the demo iframe.
    - Instantiates `window.browser` mocking `i18n`, `runtime`, and `storage` (`local` and `sync` via in-memory object maps with `storage.onChanged` dispatch).
    - Dispatches `window.parent.postMessage` messages with channel `'wl-popup-demo'` and types `'ready'`, `'settings'`, `'resize'`, and `'activate'`.
    - Extracts live state by reading variables and DOM elements defined in `src/popup/popup.js`.
  - `popup-demo-host.js`:
    - Runs in the documentation parent window (`_layouts/home.html`).
    - Validates incoming postMessage payloads (`validSettings`) matching schema requirements.
    - Simulates YouTube video saving (`toggleSave`, `resetSave`) with a 40ms interval radial countdown timer updating `--demo-undo-angle`.
    - Propagates received settings to CSS custom properties (`--demo-color`, `--demo-opacity`, `--demo-icon-color`, `--demo-size`, `--demo-icon-size`).

## Invariants
- **PostMessage Security**: `popup-demo-host.js` strictly validates `event.source === frame.contentWindow`, `event.origin === origin`, and `event.data.channel === 'wl-popup-demo'`. Unverified origins or foreign message channels are ignored.
- **Strict Settings Schema Validation**: `validSettings` enforces valid hex colors (`/^#[\da-f]{6}$/i`), alpha bounds (0–100), icon colors (`#ffffff` or `#0f0f0f`), boolean shortcut modifiers, undo bounds (0–60s), and size bounds (28–64px) before applying styles.
- **Zero Extension Storage Pollution**: The interactive demo uses an isolated in-memory storage dictionary inside the iframe and never accesses or modifies user extension storage.
- **Scraper Fallback Guarantee**: `update-store-rating.mjs` retains existing data if network requests to the Chrome Web Store fail or return unexpected status codes.

## Side Effects
- Generates assets in `docs/assets/popup-demo/`.
- Writes JSON data files in `docs/_data/` (`extension.json`, `ui_icons.json`, `store_rating.json`).
- Performs outbound HTTPS fetch requests to `chromewebstore.google.com` during `update-store-rating.mjs`.

## Verification
- Run: `npm run test:demo`
