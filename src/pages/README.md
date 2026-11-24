# Extension Information Pages (`src/pages`)

## Overview
The `src/pages` component package contains static HTML pages, styles, and a shared client script displayed to users on extension lifecycle milestones:
- `welcome.html`: Onboarding guide and visual walkthrough opened immediately upon initial extension installation.
- `update.html`: "What's New" release notes page opened automatically after the extension updates to a new version.
- `pages.ts`: Shared TypeScript controller script that handles multi-language localization via `extApi.i18n`, populates version identifiers from `extApi.runtime.getManifest()`, listens for theme settings changes via `src/shared/storage.ts`, and powers an interactive demo button (bundled to `pages/pages.js` by `scripts/build.mjs`).
- `pages.css`: Unified stylesheet ensuring consistent visual styling and responsive layout across both pages.

## Interface
- Functions & Entry Points (`pages.ts`):
  - `initPages()`: Asynchronous page bootstrap routine executing on `DOMContentLoaded` or immediately if `document.readyState !== "loading"`.
  - `setDemoState(demoBtn, isAdded, isUndoActive, defaultTitle, deleteTitle)`: Updates `#demo-btn` classes (`is-added`, `is-undo-active`), accessible `aria-label`, and tooltip `title` to demonstrate button saving and undo animations.
  - `applyCurrentSettings(settings)`: Assigns `--wl-color-default`, `--wl-color-default-hover`, and `--wl-icon-color` CSS custom properties to `document.documentElement` and updates `currentUndoSeconds`.
- Storage & Browser Integration:
  - `getEffectiveSettings(["buttonColor", "buttonUndoSeconds"])` and `listenSettingsChanges(["buttonColor", "buttonUndoSeconds"], ...)` from `../shared/storage.js` (and `extApi` from `../shared/browser.js`): Reconciles `local` and `sync` storage and updates `#demo-btn` styling in real time without reloading the page.
- DOM Markers & Selectors:
  - `[data-i18n]`: Elements localized with `extApi.i18n.getMessage`.
  - `.version-num`, `.version-chip`, `.version-label`: Elements dynamically displaying the manifest version.
  - `#demo-btn`: Interactive preview button element.

## Invariants
- **Read-Only Storage Consumption**: `pages.ts` never writes to `extApi.storage.local` or `extApi.storage.sync`. It only reads settings to theme the page.
- **Graceful API Fallback**: If extension APIs (`storage`, `i18n`, `runtime`) are missing or if `getManifest()` returns an empty version, the script fails safely and hides version-dependent UI (`.version-chip`, `.version-label`, `[data-i18n="updateVersionMessage"]`) without throwing unhandled exceptions.
- **Language Code Normalization**: Normalizes underscore-delimited locale codes (e.g. `zh_CN`) to RFC 5646 hyphenated identifiers (e.g. `zh-CN`) on `document.documentElement.lang`.

## Side Effects
- Mutates DOM text, attributes, and visibility based on localized string bundles and manifest version.
- Sets CSS custom properties on `document.documentElement`: `--wl-color-default`, `--wl-color-default-hover`, `--wl-icon-color`, and `--wl-undo-ms`.

## Verification
- Run: `npm test`
