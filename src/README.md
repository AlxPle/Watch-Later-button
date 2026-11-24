# Extension Source Package (`src`)

## Overview
The `src` package contains the complete browser extension implementation for Watch Later Button across Chrome, Firefox, and Edge. It follows a zero-background-fetch architecture built on Manifest V3. State management is completely decoupled: the background service worker handles browser lifecycle events, while in-page UI scripts communicate directly with YouTube's client framework without service worker intermediary messaging.

## Interface
- Top-Level Source Files:
  - `background.ts`:
    - Imports `extApi` from `./shared/browser` and `getEffectiveSettings` from `./shared/storage`.
    - `extApi.runtime.onInstalled`: Lifecycle listener. On `"install"`, opens `pages/welcome.html`. On `"update"`, checks `getEffectiveSettings(["showUpdateNotification"])` and opens `pages/update.html` unless `showUpdateNotification === false` (falling back to opening `pages/update.html` on error).
    - `extApi.runtime.onStartup?.addListener`: Registers a no-op startup listener when supported.
  - `manifest.base.json`:
    - Base Manifest V3 specification declaring `"storage"` permission, in-page content scripts (`js/youtube-bridge.js` in `MAIN` world at `document_start`, `js/saveto.js` and `assets/styles/style.css` in `ISOLATED` world), default popup action (`popup/popup.html`), and icons.
- Subdirectories:
  - [Shared Modules (`./shared`)](./shared/README.md): TypeScript-only modules imported across entry points (`browser.ts`, `storage.ts`, `protocol.ts`). Excluded from the build by the builder (`shared/` in `IGNORED_DIRS`) and erased by esbuild via type-only imports.
  - [Content Scripts (`./ts`)](./ts/README.md): In-page YouTube API bridge (`youtube-bridge.ts`) and UI injector (`saveto.ts`).
  - [Extension Popup (`./popup`)](./popup/README.md): Action popup UI and settings manager (`popup.ts`).
  - [Information Pages (`./pages`)](./pages/README.md): Welcome (`welcome.html`) and update (`update.html`) pages and shared controller (`pages.ts`).
  - Localization (`./_locales`): 26 language translation directories containing `messages.json` bundles for Manifest V3 localization.
  - Static Assets (`./assets`): Extension icons (`app-icons/`), self-hosted web fonts (`fonts/` Inter & Manrope), and content styles (`styles/style.css`).

## Invariants
- **Zero Background Message Passing**: `background.ts` attaches zero `runtime.onMessage` listeners. The service worker is never woken by content script activities and remains idle (0MB memory overhead).
- **No Background Remote Fetch**: All network requests to YouTube's API are performed strictly by the in-page bridge (`youtube-bridge.ts`) within the user's active YouTube tab session.
- **Minimal Permissions Model**: Only requests the `"storage"` permission. Does not request `"tabs"`, `"scripting"`, or broad origin permissions. Tab creation on install/update uses `extApi.tabs.create` with internal extension URLs, which requires no extra permissions.
- **Multi-Browser Manifest Base**: `manifest.base.json` excludes browser-specific entries (`service_worker`, `scripts`, `browser_specific_settings`). Target-specific manifests are generated at build time by `scripts/build.mjs`.

## Side Effects
- Opens browser tabs on installation and update events via `extApi.tabs.create`.
- Injects content scripts and styles into `https://www.youtube.com/*`.
- Reads and writes to `extApi.storage.local` and `extApi.storage.sync`.

## Verification
- Run: `npm run typecheck && npm test && npm run test:content`
