# Extension Information Pages (`src/pages`)

## Overview
The `src/pages` component package contains static HTML pages, styles, and a shared client script displayed to users on extension lifecycle milestones:
- `welcome.html`: Onboarding guide and visual walkthrough opened immediately upon initial extension installation.
- `update.html`: "What's New" release notes page opened automatically after the extension updates to a new version.
- `pages.js`: Shared controller script that handles multi-language localization via `chrome.i18n`, populates version identifiers from `chrome.runtime.getManifest()`, listens for theme settings changes, and powers an interactive demo button.
- `pages.css`: Unified stylesheet ensuring consistent visual styling and responsive layout across both pages.

## Interface
- Functions & Entry Points:
  - `initPages()`: Asynchronous page bootstrap routine executing on `DOMContentLoaded` or immediately if the document has already loaded.
  - `setDemoState(isAdded, isUndoActive)`: Updates `#demo-btn` classes (`is-added`, `is-undo-active`), accessible labels, and tooltip titles to demonstrate button saving and undo animations.
  - `applyCurrentSettings()`: Queries `storage.local` and `storage.sync` for `buttonColor` and `buttonUndoSeconds`, arbitrating conflicts via `${key}UpdatedAt` timestamps, and assigns CSS variables to `document.documentElement`.
- Storage Event Listener:
  - `extApi.storage.onChanged`: Listens for `local` and `sync` area changes to update the `#demo-btn` theme in real-time without reloading the page.
- DOM Markers & Selectors:
  - `[data-i18n]`: Elements localized with `chrome.i18n.getMessage`.
  - `.version-num`, `.version-chip`, `.version-label`: Elements dynamically displaying the manifest version.
  - `#demo-btn`: Interactive preview button element.

## Invariants
- **Read-Only Storage Consumption**: `pages.js` never writes to `extApi.storage.local` or `extApi.storage.sync`. It only reads settings to theme the page.
- **Graceful API Fallback**: If extension APIs (`storage`, `i18n`, `runtime`) are missing or if `getManifest()` returns an empty version, the script fails safely and displays fallback content without throwing unhandled exceptions.
- **Language Code Normalization**: Normalizes underscore-delimited locale codes (e.g. `zh_CN`) to RFC 5646 hyphenated identifiers (e.g. `zh-CN`) on `document.documentElement.lang`.

## Side Effects
- Mutates DOM text, attributes, and visibility based on localized string bundles and manifest version.
- Sets CSS custom properties on `document.documentElement`: `--wl-color-default`, `--wl-color-default-hover`, `--wl-icon-color`, and `--wl-undo-ms`.

## Verification
- Run: `npm test`
