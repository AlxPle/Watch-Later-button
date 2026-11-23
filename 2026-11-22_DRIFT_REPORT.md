# EGM Architecture & Contract Drift Report

**Audit Date:** 2026-11-22  
**Target Version:** v1.6.6  
**Auditor:** Agent Auditor (Swarm Architectural & Code Quality Auditor)  
**Status:** Audit Completed — Remediation Items Verified  

---

## 1. Executive Summary

This drift report evaluates the alignment between the newly authored Executable Graph Model (EGM) contracts (`SETUP.md`, `README.md`, `src/README.md`, `src/ts/README.md`, `src/popup/README.md`, `src/pages/README.md`, `scripts/README.md`, `docs/README.md`, `docs/scripts/README.md`) and the underlying implementation across `src/`, `scripts/`, `docs/`, and `tests/`.

Overall architectural alignment is exceptionally high: the zero-background-fetch model, Manifest V3 multi-browser manifest synthesis, cross-realm event protocol, and standalone popup demo harness are fundamentally intact and accurately represented. However, this audit identified several concrete contract drift items, including version discrepancies, omitted subdirectories and data models, unspecified runtime parameters, and implicit state machine invariants.

No critical architectural regressions or false-positive defects were detected in the source code. All verified drift items can be remediated purely within the documentation and contract specification layer.

---

## 2. Audit Scope & Verification Matrix

| Component | Target Contract | Primary Source Implementation | Verification Status |
| :--- | :--- | :--- | :--- |
| **System Blueprint** | `SETUP.md` | `package.json`, `src/manifest.base.json` | **Divergence Detected** (Version & Directory Scope) |
| **Root Blueprint** | `README.md` | Whole repository | **Aligned** |
| **Extension Core** | `src/README.md` | `src/background.ts`, `src/manifest.base.json` | **Divergence Detected** (Omitted subdirectories) |
| **Content Scripts** | `src/ts/README.md` | `src/ts/saveto.ts`, `src/ts/youtube-bridge.ts` | **Divergence Detected** (Omitted schemas & guards) |
| **Action Popup** | `src/popup/README.md` | `src/popup/popup.ts`, `popup.html`, `popup.css` | **Minor Gap** (Omitted update toggle interface) |
| **Lifecycle Pages** | `src/pages/README.md` | `src/pages/pages.ts`, `welcome.html`, `update.html` | **Aligned** (No drift detected) |
| **Tooling & Build** | `scripts/README.md` | `scripts/build.mjs`, `start-chrome-debug.*` | **Divergence Detected** (Launcher parameters & zip names) |
| **Docs Website** | `docs/README.md` | `docs/_config.yml`, `docs/_data/`, `layouts/` | **Divergence Detected** (Missing schema & analytics nuance) |
| **Docs Automation** | `docs/scripts/README.md` | `docs/scripts/*.mjs`, `popup-demo-*.js` | **Divergence Detected** (Incomplete runtime models) |

---

## 3. Detailed Drift Findings by Contract Component

### 3.1. System Architecture Blueprint (`SETUP.md`)

- **Finding 1.1 (Version String Drift - High Priority)**:
  - *Location*: `SETUP.md` line 5.
  - *Current Contract*: `1. **Watch Later Button Extension (v1.6.5 unified architecture)**`.
  - *Actual Codebase*: `1.6.6` (confirmed in `package.json` line 3: `"version": "1.6.6"` and `src/manifest.base.json` line 7: `"version": "1.6.6"`).
  - *Impact*: Contract displays stale release versioning, misleading contributors regarding the active branch milestone.
  - *Remediation*: Update header to `v1.6.6 unified architecture`.

- **Finding 1.2 (Subdirectory Enumeration Scope - Medium Priority)**:
  - *Location*: `SETUP.md` lines 18–21 (`Subdirectories & System Boundaries`).
  - *Current Contract*: Only details `src/ts`, `src/popup`, and `src/pages`.
  - *Actual Codebase*: `src/_locales` (26 locale translation sets) and `src/assets` (app icons, self-hosted web fonts, content script stylesheet) are vital top-level components of `src/`.
  - *Impact*: System architecture diagram fails to map localization assets and static styling resources.
  - *Remediation*: Add entries for `_locales` and `assets` under the `src` system boundary.

---

### 3.2. Extension Source Blueprint (`src/README.md`)

- **Finding 2.1 (Omitted Subdirectories in Interface Specification - Medium Priority)**:
  - *Location*: `src/README.md` lines 13–16 (`Subdirectories`).
  - *Current Contract*: Lists only `[Content Scripts (./ts)]`, `[Extension Popup (./popup)]`, and `[Information Pages (./pages)]`.
  - *Actual Codebase*:
    - `src/_locales/`: 26 localized string directories containing `messages.json` required for Manifest V3 localization.
    - `src/assets/`: Holds `app-icons/` (PNG and SVG icons), `fonts/` (self-hosted Inter and Manrope WOFF2 fonts), and `styles/style.css` (injected with `saveto.js`).
  - *Remediation*: Explicitly enumerate `_locales/` and `assets/` in the Subdirectories table.

---

### 3.3. Content Scripts Component Package (`src/ts/README.md`)

- **Finding 3.1 (Omitted YouTube Action Payload Schemas - Medium Priority)**:
  - *Location*: `src/ts/README.md` lines 10–12 (`## Interface`).
  - *Current Contract*: Specifies `ytd-app.dispatchEvent` targeting `playlistEditEndpoint` with `playlistId: "WL"`, but does not define the internal YouTube action dictionary schemas.
  - *Actual Codebase*: In `src/ts/youtube-bridge.ts` lines 19–21:
    - Add Action: `{ action: "ACTION_ADD_VIDEO", addedVideoId: request.videoId }`
    - Remove Action: `{ action: "ACTION_REMOVE_VIDEO_BY_VIDEO_ID", removedVideoId: request.videoId }`
  - *Remediation*: Document the exact JSON structures dispatched to YouTube's in-page command processor.

- **Finding 3.2 (Omitted Concurrency Invariant - Medium Priority)**:
  - *Location*: `src/ts/README.md` lines 23–30 (`## Invariants`).
  - *Current Contract*: Lacks documentation on how rapid concurrent clicks on the same or multiple buttons are throttled.
  - *Actual Codebase*: In `src/ts/saveto.ts` lines 250 and 356–362, the script maintains a module-level `pendingVideos` (`Set<string>`) alongside `buttonPendingState` (`WeakMap`) to prevent concurrent duplicate requests for the identical video ID while an asynchronous playlist edit request is in-flight.
  - *Remediation*: Add a "Concurrency & In-Flight Request Guard" invariant.

---

### 3.4. Extension Action Popup Package (`src/popup/README.md`)

- **Finding 4.1 (Function Enumeration Gap - Low Priority)**:
  - *Location*: `src/popup/README.md` lines 21–24 (`Shortcut & Behavior Engine`).
  - *Current Contract*: Lists `applyShortcut`, `applyUndoSeconds`, and `applySurfaces`, but omits `persistUpdateNotification(enabled)` and toggle binding for `updateNotificationToggle`.
  - *Actual Codebase*: `persistUpdateNotification(enabled)` is declared at line 261 of `src/popup/popup.ts` and controls the `showUpdateNotification` key in `storage.local` and `storage.sync`.
  - *Remediation*: Add `persistUpdateNotification(enabled)` to the interface list.

---

### 3.5. Extension Information Pages Package (`src/pages/README.md`)

- **Finding 5.1 (Alignment Check)**:
  - *Status*: **No drift detected**.
  - All contracts, entry points (`initPages`, `setDemoState`, `applyCurrentSettings`), storage read-only invariants, and DOM markers match `src/pages/pages.ts`, `welcome.html`, and `update.html`.

---

### 3.6. Build & Automation Tooling Package (`scripts/README.md`)

- **Finding 6.1 (Debug Launcher Parameters & Auto-Build Logic - Medium Priority)**:
  - *Location*: `scripts/README.md` lines 21–23 (`Debug Launchers`).
  - *Current Contract*: States: *"Launches Google Chrome with `--remote-debugging-port=9222` and an isolated temporary user data profile."*
  - *Actual Codebase*: Both `scripts/start-chrome-debug.ps1` and `scripts/start-chrome-debug.sh`:
    - Accept configurable CLI arguments (`Port` default 9222, `TargetUrl` default `https://www.youtube.com`).
    - Automatically check if `dist/chrome` exists; if not, invoke `node scripts/build.mjs --no-zip` automatically.
    - Pass `--load-extension` and `--disable-extensions-except` pointing directly to `dist/chrome`.
  - *Remediation*: Expand the launcher specification to document parameters, auto-build trigger, and extension injection flags.

- **Finding 6.2 (Distribution Archive Naming - Low Priority)**:
  - *Location*: `scripts/README.md` line 13.
  - *Current Contract*: Mentions *"compressed `.zip` distribution archives"*.
  - *Actual Codebase*: `scripts/build.mjs` lines 238–239 creates deterministically named archives:
    - `dist/watch-later-chrome-v${version}.zip`
    - `dist/watch-later-firefox-v${version}.zip`
  - *Remediation*: Specify the exact file naming template.

---

### 3.7. Documentation Website Blueprint (`docs/README.md`)

- **Finding 7.1 (Missing Data Schema in Table of Models - Medium Priority)**:
  - *Location*: `docs/README.md` lines 12–16 (`Data Schemas`).
  - *Current Contract*: Lists `extension.json`, `stores.yml`, `store_rating.json`, and `ui_icons.json`.
  - *Actual Codebase*: `docs/_data/navigation.yml` exists and supplies structured routes for `_includes/top-nav.html` and `_includes/footer.html` (`home_anchors`, `pages`, `footer`).
  - *Remediation*: Add `navigation.yml` to the Data Schemas section.

- **Finding 7.2 (Privacy Policy & Analytics Nuance - Medium Priority)**:
  - *Location*: `docs/README.md` line 21 (`Invariants`).
  - *Current Contract*: States: *"No Remote Telemetry or Tracking: The documentation website adheres to strict privacy principles and loads no third-party tracking or analytics scripts."*
  - *Actual Codebase*: `docs/privacy_policy.md` lines 76–127 explicitly notes that the website utilizes **self-hosted Umami Analytics** (`https://umami.alxple.com/`) under GDPR Article 6(1)(f) legitimate interest.
  - *Remediation*: Clarify that while the browser extension has zero tracking/analytics, the documentation site collects non-identifying aggregate page metrics using a self-hosted, privacy-first Umami instance with zero third-party data sharing.

- **Finding 7.3 (Verification Execution Context - Low Priority)**:
  - *Location*: `docs/README.md` lines 24–25 (`Verification`).
  - *Current Contract*: `Run: npm run test:docs`.
  - *Actual Codebase*: `test:docs` is defined in root `package.json` (`node tests/check-docs-puppeteer.cjs`), not in `docs/package.json`. Running this command from within `docs/` fails.
  - *Remediation*: Note that the command must be executed from the repository root.

---

### 3.8. Documentation & Interactive Demo Scripts Package (`docs/scripts/README.md`)

- **Finding 8.1 (`build-popup-demo.mjs` Layout Overrides & Output Assets - Medium Priority)**:
  - *Location*: `docs/scripts/README.md` lines 8–12.
  - *Actual Codebase*:
    - Injects `popup/demo.css` with explicit layout overrides (`body { max-width: 100vw; } #settings-view { max-height: none; overflow: visible; }`).
    - Outputs `docs/assets/popup-demo/host.js` copied directly from `docs/scripts/popup-demo-host.js`.
    - Recursively crawls dependencies in `popup/popup.html` enforcing a strict local path sandbox.
  - *Remediation*: Add these invariants and generated artifacts to `docs/scripts/README.md`.

- **Finding 8.2 (`popup-demo-adapter.js` Runtime Invariants - Medium Priority)**:
  - *Location*: `docs/scripts/README.md` lines 21–25.
  - *Actual Codebase*:
    - Deletes `window.WL_DEMO_DATA` immediately after initialization to prevent global namespace pollution.
    - Automatically opens settings (`openSettings()`) on `DOMContentLoaded` via `requestAnimationFrame`.
    - Explicitly leaves `browser.runtime.sendMessage` undefined to block unhandled runtime messaging attempts.
    - Deep-clones all storage reads and writes (`structuredClone`) in `memoryStorage`.
  - *Remediation*: Include these invariants under Section `## Invariants`.

- **Finding 8.3 (`popup-demo-host.js` Constraints & Edge Cases - Low Priority)**:
  - *Location*: `docs/scripts/README.md` lines 26–30.
  - *Actual Codebase*:
    - Validates iframe resize bounds: integer `100 <= height <= 3000`.
    - Defers iframe loading (`frame.src = frame.dataset.src`) until after all event listeners are registered.
    - Suppresses saving triggers when `buttonSurfaces.watch` is false.
    - Applies immediate 800ms visual confirmation when `buttonUndoSeconds === 0`.
  - *Remediation*: Expand host controller invariants to reflect these boundaries.

---

## 4. Synthesis of False Positives & Deduplication

1. **"Zero Background Fetch vs. Store Scraper" Non-Conflict**:
   - `scripts/README.md` and `docs/scripts/README.md` note outbound HTTPS requests in `update-store-rating.mjs`.
   - This was evaluated against the "Zero-Background-Fetch" invariant. It is **NOT** a conflict: the invariant applies strictly to the runtime browser extension (`src/`), whereas `update-store-rating.mjs` is an offline developer CLI maintenance script. The distinction has been clearly partitioned in the contracts.

2. **`tabs.create` Permissions Non-Conflict**:
   - `src/background.ts` calls `extAPI.tabs.create(...)`.
   - This was checked against `src/manifest.base.json` lacking the `"tabs"` permission. In Chrome MV3, `chrome.tabs.create` requires **no special permission** when opening internal extension packaged URLs (`pages/welcome.html`, `pages/update.html`). The contract assertion of minimal privilege is 100% correct.

---

## 5. Prioritized Action Plan for Writer

| Step | Target File | Action Required | Priority |
| :---: | :--- | :--- | :---: |
| **1** | `SETUP.md` | Update line 5 version from `v1.6.5` to `v1.6.6`; add `_locales` and `assets` to Subdirectories. | **P0** |
| **2** | `src/README.md` | Add `_locales/` and `assets/` to Subdirectories section. | **P1** |
| **3** | `src/ts/README.md` | Document `ACTION_ADD_VIDEO` / `ACTION_REMOVE_VIDEO_BY_VIDEO_ID` payloads; add `pendingVideos` concurrency guard. | **P1** |
| **4** | `src/popup/README.md` | Add `persistUpdateNotification(enabled)` to Interface section. | **P2** |
| **5** | `scripts/README.md` | Document `start-chrome-debug.*` parameters (`Port`, `TargetUrl`, auto-build); specify `.zip` naming template. | **P2** |
| **6** | `docs/README.md` | Add `navigation.yml` to Data Schemas; clarify self-hosted Umami analytics in privacy note; specify root context for `test:docs`. | **P2** |
| **7** | `docs/scripts/README.md` | Add `demo.css` & `host.js` output, `WL_DEMO_DATA` cleanup, and host resize bounds (100–3000px). | **P2** |

---

*Report compiled and certified by Agent Auditor.*
