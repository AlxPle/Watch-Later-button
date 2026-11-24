# Extension Popup (`src/popup`)

## Overview
The `src/popup` component package implements the browser action popup UI (`popup.html`, `popup.css`, `popup.ts`, bundled to `popup/popup.js` by `scripts/build.mjs`). It provides a two-view sliding interface (Main Menu and Settings View) allowing users to open the Watch Later playlist, navigate to project resources, and configure extension preferences:
- Color selection via presets, color picker, or direct HEX/HEX8 entry with automatic hover darkening and luminance contrast calculations.
- Button size configuration (28px to 64px) with automatic icon proportion scaling (60%).
- Interactive preview player simulating video saving with circular countdown animations.
- Custom keyboard shortcut recording with browser hotkey collision protection.
- Configurable undo duration (Off, 10s default, 15s, or custom 1–60s).
- Independent surface visibility toggles (watch pages, Shorts, video cards).
- Dual-tier storage persistence (`extApi.storage.local` immediate writes and `extApi.storage.sync` debounced writes with Last-Write-Wins timestamp arbitration).

## Interface
- UI Controllers & Navigation:
  - `openSettings()`: Slides view slider to settings view, applies `inert` to main view, and recalculates dynamic slider height.
  - `closeSettings()`: Slides view slider back to main view, applies `inert` to settings view.
  - `syncSliderHeight(activeEl)`: Adjusts `#views-slider` container height dynamically to prevent scroll clipping.
- Theme & Appearance Engine:
  - `applyColor(hex, alpha, save, immediate)`: Parses color hex, calculates relative luminance (`getRelativeLuminance`), derives hover RGBA (`hexToHoverRgba`) and icon contrast (`#ffffff` vs `#0f0f0f`), updates CSS properties, and persists settings.
  - `applySize(px, isCustom, save)`: Clamps size within 28–64px range, scales icon size to 60%, and updates preview and UI pills.
- Shortcut & Behavior Engine:
  - `applyShortcut(shortcut, save)`: Records and sets keyboard shortcut configuration, sanitizing display names.
  - `applyUndoSeconds(seconds, isCustom, save)`: Sets undo timer between 0s (instant save) and 60s, updating pills, input, and badge.
  - `applySurfaces(surfaces, save)`: Toggles surface visibility flags for `watch`, `shorts`, and `cards`.
  - `persistUpdateNotification(enabled)`: Persists user preference for displaying update notification pages (`showUpdateNotification`) across `storage.local` and `storage.sync`.
- Storage Persistence & Synchronization:
  - `persistSetting(key, value, immediate)`: Stores to `storage.local` with an updated `${key}UpdatedAt` timestamp and queues a debounced (500ms) sync to `storage.sync`.
  - `flushSync()`: Synchronously flushes queued pending payloads to `storage.sync` during debounce expiry, `pagehide`, or `visibilitychange`.
  - `applyStoredSettings()`: Reconciles local and sync data according to highest revision timestamp, preserving fields currently focused or being edited by the user.
- Exported Top-Level Symbols (published on `globalThis` via `runtimeSurface` and accessed by `docs/scripts/popup-demo-adapter.js`):
  - DOM References: `colorPicker`, `colorHex`, `opacitySlider`, `previewBtn`, `updateNotificationToggle`, `customUndoInput`, `customSizeInput`.
  - State Variables: `currentShortcut`, `currentUndoSeconds`, `currentSurfaces`, `currentSize`, `isRecordingShortcut`, `previewTimer`, `storageReady`.
  - Functions: `openSettings()`.

## Invariants
- **Keyboard Shortcut Validation**: Shortcuts must include at least one modifier key (`Alt`, `Ctrl`, `Shift`, or `Meta`). Reserved browser hotkeys (`Ctrl/Cmd + W`, `R`, `T`, `N`, `Q`) are explicitly rejected by `isReservedBrowserShortcut`.
- **Active Input Isolation**: Storage updates from `extApi.storage.onChanged` will not overwrite fields currently being edited or focused by the user (`colorPicker`, `colorHex`, `opacitySlider`, `customUndoInput`, `customSizeInput`, or active shortcut recording).
- **Debounced Cloud Sync**: Changes write immediately to `storage.local`, while `storage.sync` writes are debounced by 500ms to respect Chrome extension storage quota rate limits. Unsaved sync state is flushed on `pagehide` or `visibilitychange`.
- **Accessibility & Focus Trapping**: Hidden views are marked with `inert` and dynamic `ResizeObserver` tracking ensures slider container height matches visible view bounds.

## Side Effects
- Reads and writes to `extApi.storage.local` and `extApi.storage.sync`.
- Copies text to the operating system clipboard via `navigator.clipboard.writeText` (or fallback `document.execCommand("copy")`).
- Directly modifies styles and attributes on the popup DOM and `#btn-preview`.

## Verification
- Run: `npm run test:demo`
