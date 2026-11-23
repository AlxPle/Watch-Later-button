# Documentation & Interactive Demo Scripts (`docs/scripts`)

## Overview
The `docs/scripts` component package contains build-time generators, Chrome API mock adapters, and rating synchronization scripts powering the Jekyll static website and its interactive browser popup demonstration. It packages the extension popup (`src/popup/`) into a web-runnable iframe demo with in-memory storage mocks and postMessage state synchronization, simulating YouTube video saving and settings in real time.

## Interface
- Build Generators:
  - `build-popup-demo.mjs`:
    - Compiles `src/popup/` assets into `docs/assets/popup-demo/`, enforcing a strict local path sandbox during resource crawl.
    - Bundles the TypeScript popup entry point (`src/popup/popup.ts`, falling back to `popup.js`) with esbuild (`bundle: true`, `format: 'iife'`, `minify: false`, `target: 'es2022'`, `write: false`) and emits the result as `popup/popup.js` in the demo output, so the real popup source is reused unchanged.
    - Injects `demo-data.js` containing `{ version, locale, messages }` resolved from `src/_locales/`.
    - Injects `popup-demo-adapter.js` before `popup.js` to provide in-memory browser API mocks.
    - Copies `popup/demo.css` with layout overrides (`body { max-width: 100vw; } #settings-view { max-height: none; overflow: visible; }`) to ensure clean rendering inside host frames.
    - Emits `docs/assets/popup-demo/host.js` copied directly from `docs/scripts/popup-demo-host.js`.
    - Resolves external link anchors (`watch-later-link`, `feedback-link`, etc.) using `docs/_data/stores.yml`.
  - `build-extension-data.mjs`:
    - Extracts `version` from `src/manifest.base.json` and writes `docs/_data/extension.json`.
  - `build-icons.mjs`:
    - Reads SVG icons from `docs/assets/icons/ui/` and compiles viewBox and inner markup into `docs/_data/ui_icons.json`.
  - `update-store-rating.mjs`:
    - CLI tool with `--dry-run` flag.
    - Scrapes public Chrome Web Store listing page, extracts rating value (normalized to 1 decimal) and review count, and updates `docs/_data/store_rating.json` with an ISO `lastCheckedAt` timestamp.
- Runtime Demo Controller & Mock Adapters:
  - `popup-demo-adapter.js`:
    - Runs inside the demo iframe.
    - Deletes `window.WL_DEMO_DATA` immediately after initialization to prevent global namespace pollution.
    - Automatically opens settings (`openSettings()`) on `DOMContentLoaded` via `requestAnimationFrame`.
    - Explicitly leaves `browser.runtime.sendMessage` undefined to block unhandled runtime messaging attempts.
    - Instantiates `window.browser` mocking `i18n`, `runtime`, and `storage` (`local` and `sync` via in-memory object maps with `structuredClone` isolation and `storage.onChanged` dispatch).
    - Dispatches `window.parent.postMessage` messages with channel `'wl-popup-demo'` and types `'ready'`, `'settings'`, `'resize'`, and `'activate'`.
    - Extracts live state by reading variables and DOM elements defined in `src/popup/popup.ts`.
  - `popup-demo-host.js`:
    - Runs in the documentation parent window (`_layouts/home.html`).
    - Validates incoming postMessage payloads (`validSettings`) matching schema requirements.
    - Enforces iframe resize height bounds (`100 <= height <= 3000`).
    - Defers iframe loading (`frame.src = frame.dataset.src`) until all event listeners are registered.
    - Simulates YouTube video saving (`toggleSave`, `resetSave`) with an 800ms instant feedback (when undo is 0s) or a 40ms interval radial countdown timer updating `--demo-undo-angle`.
    - Suppresses save actions when `buttonSurfaces.watch` is false.
    - Propagates received settings to CSS custom properties (`--demo-color`, `--demo-opacity`, `--demo-icon-color`, `--demo-size`, `--demo-icon-size`).

## Invariants
- **PostMessage Security**: `popup-demo-host.js` strictly validates `event.source === frame.contentWindow`, `event.origin === origin`, and `event.data.channel === 'wl-popup-demo'`. Unverified origins or foreign message channels are ignored.
- **Strict Settings Schema Validation**: `validSettings` enforces valid hex colors (`/^#[\da-f]{6}$/i`), alpha bounds (0–100), icon colors (`#ffffff` or `#0f0f0f`), boolean shortcut modifiers, undo bounds (0–60s), and size bounds (28–64px) before applying styles.
- **Zero Extension Storage Pollution**: The interactive demo uses an isolated in-memory storage dictionary inside the iframe and never accesses or modifies user extension storage. All storage entries are cloned with `structuredClone` to prevent reference leaks.
- **Strict Local Crawl Sandbox**: `build-popup-demo.mjs` throws an error if any asset reference escapes `src/`, uses an absolute/remote URL, or has an unapproved file extension.
- **Scraper Fallback Guarantee**: `update-store-rating.mjs` retains existing data if network requests to the Chrome Web Store fail or return unexpected status codes.

## Side Effects
- Generates assets in `docs/assets/popup-demo/`.
- Writes JSON data files in `docs/_data/` (`extension.json`, `ui_icons.json`, `store_rating.json`).
- Performs outbound HTTPS fetch requests to `chromewebstore.google.com` during `update-store-rating.mjs`.

## Verification
- Run: `npm run test:demo`
