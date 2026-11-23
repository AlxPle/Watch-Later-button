# Agent Execution Runbook: esbuild & TypeScript Migration (v1.6.6+)

**Methodology:** Elephant & Goldfish Model (strictly sequential, verified, atomic commits per stage)  
**Target Stack:** `esbuild` (bundling via programmatic API) + `TypeScript` (typechecking via `tsc --noEmit`)  
**Target Architecture:** Manifest V3 Multi-Browser Extension (Chrome & Firefox)

---

## Global Agent Operating Rules (Goldfish Invariants)

1. **Sequential Execution & Atomic Commits:** Execute strictly one stage at a time. Never start Stage $N+1$ until Stage $N$ passes all verification gates. Create an atomic git commit upon passing each stage gate (`chore: stage N - ...`).
2. **Green-Build Checkpoint:** At the end of every stage, the repository MUST compile cleanly, produce valid Chrome and Firefox bundles, and pass existing automated tests (`npm test`, `npm run test:docs`).
3. **Zero Output Path Drift:** Compiled entry points inside `dist/chrome/` and `dist/firefox/` MUST keep their exact `.js` filenames and directory structure (`background.js`, `js/saveto.js`, `js/youtube-bridge.js`, `popup/popup.js`, `pages/pages.js`) so `manifest.base.json` and HTML `<script>` tags require zero structural rewrites.
4. **Store Review Compliance:** `esbuild` MUST run with `minify: false` and `format: 'iife'` for production builds to ensure human readability for Mozilla Add-ons reviewers and strict scope isolation in Content Scripts / Main World.
5. **Preserve Runtime Invariants:**
   - **Zero-Background-Fetch:** No network requests inside `src/`.
   - **Read-Only Lifecycle Pages:** `src/pages/` must never write to `storage` (enforced by importing only read-only helpers from `src/shared/storage.ts`).
   - **Main World Isolation:** `youtube-bridge` runs in the page context (`ytd-app.dispatchEvent`) and must be bundled independently without extension API runtime dependencies.
   - **Static vs Script Separation:** `scripts/build.mjs` copies non-script assets (HTML, CSS, images, locales) and delegates script compilation to `esbuild.build()`, preventing raw `.ts` leaks into `dist/`.

---

## Stage 0: Build Pipeline & Compiler Foundation

**Objective:** Introduce `esbuild` and `TypeScript` in permissive compatibility mode without modifying extension logic.

### Tasks
1. **Install Dev Dependencies:**
   - Install root-level devDependencies: `esbuild`, `typescript`, `@types/chrome`, `@types/firefox-webext-browser`.
2. **Create `tsconfig.json`:**
   - Configure compiler options for gradual migration:
     ```json
     {
       "compilerOptions": {
         "target": "ES2022",
         "module": "ESNext",
         "moduleResolution": "bundler",
         "lib": ["ES2022", "DOM", "DOM.Iterable"],
         "allowJs": true,
         "checkJs": false,
         "noEmit": true,
         "strict": false,
         "skipLibCheck": true,
         "forceConsistentCasingInFileNames": true
       },
       "include": ["src/**/*"]
     }
     ```
3. **Add NPM Scripts in root `package.json`:**
   - Add `"typecheck": "tsc --noEmit"`.
4. **Integrate programmatic `esbuild` into `scripts/build.mjs`:**
   - Separate static asset copying from script bundling:
     - `copyDirectory` copies only static assets (HTML, CSS, icons, `_locales`). Exclude `.js` entry points and `.ts` files.
   - Use `esbuild.build()` for the 5 entry points targeting `dist/chrome/` and `dist/firefox/`:
     - `background` (`src/background.ts` or fallback `src/background.js`) -> `dist/<target>/background.js`
     - `saveto` (`src/ts/saveto.ts` or fallback `src/ts/saveto.js`) -> `dist/<target>/js/saveto.js`
     - `youtube-bridge` (`src/ts/youtube-bridge.ts` or fallback `src/ts/youtube-bridge.js`) -> `dist/<target>/js/youtube-bridge.js`
     - `popup` (`src/popup/popup.ts` or fallback `src/popup/popup.js`) -> `dist/<target>/popup/popup.js`
     - `pages` (`src/pages/pages.ts` or fallback `src/pages/pages.js`) -> `dist/<target>/pages/pages.js`
   - Configure `esbuild` options:
     - `bundle: true`
     - `format: 'iife'`
     - `minify: false`
     - `sourcemap: isDev ? 'inline' : false` (ensure `.map` files are never emitted into release `.zip` archives)

### Verification Gate (Goldfish Checkpoint)
- [ ] Run `npm run build` from repository root.
- [ ] Verify `dist/watch-later-chrome-v1.6.6.zip` and `dist/watch-later-firefox-v1.6.6.zip` are generated with identical internal file trees.
- [ ] Run `npm run typecheck` (exit code 0).
- [ ] Run `npm test` (exit code 0).
- [ ] Atomic git commit: `chore: stage 0 - esbuild and typescript build foundation`.

---

## Stage 1: Shared Domain Contracts (`src/shared/`)

**Objective:** Extract duplicated storage schemas, settings types, cross-realm YouTube action payloads, and typed browser abstraction into typed shared modules.

### Tasks
1. **Create `src/shared/browser.ts`:**
   - Export typed browser helper:
     ```ts
     export const extApi = (globalThis.browser ?? globalThis.chrome) as typeof chrome;
     ```
   - Avoid external runtime polyfills; preserve existing dual-browser runtime resolution.
2. **Create `src/shared/storage.ts`:**
   - Define `ExtensionSettings` interface covering:
     - `buttonSurfaces: { watch: boolean; [key: string]: boolean }`
     - `buttonUndoSeconds: number`
     - `showUpdateNotification: boolean`
     - Shortcut configuration fields (`shortcutKey`, `shortcutAlt`, `shortcutCtrl`, `shortcutShift`, etc.)
   - Export segregated functions:
     - **Read-only helpers:** `getEffectiveSettings()`, `listenSettingsChanges()`
     - **Write helpers:** `saveSettings()`, `updateSettings()`
   - Enforce read-only boundary so consumer modules (`pages.ts`) only import read helpers.
3. **Create `src/shared/protocol.ts`:**
   - Define strict types for YouTube `playlistEditEndpoint` (`playlistId: "WL"`) payloads:
     - `AddVideoAction`: `{ action: "ACTION_ADD_VIDEO"; addedVideoId: string }`
     - `RemoveVideoAction`: `{ action: "ACTION_REMOVE_VIDEO_BY_VIDEO_ID"; removedVideoId: string }`
   - Define cross-realm message envelopes exchanged between `saveto` (Isolated World) and `youtube-bridge` (Main World).

### Verification Gate (Goldfish Checkpoint)
- [ ] Run `npm run typecheck` (exit code 0).
- [ ] Run `npm run build` (verify `src/shared/` is inlined into bundles and NOT copied as a standalone directory into `dist/`).
- [ ] Atomic git commit: `feat: stage 1 - shared domain contracts and browser abstraction`.

---

## Stage 2: Background Service Worker (`src/background.ts`)

**Objective:** Migrate the background lifecycle script to TypeScript.

### Tasks
1. Rename `src/background.js` -> `src/background.ts`.
2. Import `extApi` from `./shared/browser.js` and read-only storage helpers from `./shared/storage.js`.
3. Type `onInstalled` and `onStartup` listeners, `showUpdateNotification` flag checks, and `tabs.create` calls targeting `pages/welcome.html` and `pages/update.html`.

### Verification Gate (Goldfish Checkpoint)
- [ ] Run `npm run typecheck` (exit code 0).
- [ ] Run `npm run build:fast` and verify `dist/chrome/background.js` and `dist/firefox/background.js` compile cleanly.
- [ ] Run `npm test`.
- [ ] Atomic git commit: `refactor: stage 2 - migrate background worker to typescript`.

---

## Stage 3: Extension Information Pages (`src/pages/pages.ts`)

**Objective:** Migrate lifecycle pages (`welcome.html`, `update.html`) while strictly enforcing the read-only storage invariant.

### Tasks
1. Rename `src/pages/pages.js` -> `src/pages/pages.ts`.
2. Import `extApi` from `../shared/browser.js` and **only read-only** storage helpers from `../shared/storage.js` (no write helpers).
3. Add explicit TypeScript signatures for public entry points and state handlers:
   - `initPages(): Promise<void>`
   - `setDemoState(...)`
   - `applyCurrentSettings(settings: ExtensionSettings): void`
4. Type all DOM queries and event bindings safely.

### Verification Gate (Goldfish Checkpoint)
- [ ] Run `npm run typecheck` (exit code 0).
- [ ] Run `npm run build:fast`.
- [ ] Run `npm test`.
- [ ] Atomic git commit: `refactor: stage 3 - migrate lifecycle pages to typescript`.

---

## Stage 4: Action Popup & Docs Demo Synchronization (`src/popup/popup.ts`)

**Objective:** Migrate the popup controller and synchronize documentation interactive demo builder & tests.

### Tasks
1. Rename `src/popup/popup.js` -> `src/popup/popup.ts`.
2. Import `extApi` from `../shared/browser.js` and storage helpers (`ExtensionSettings`, `saveSettings`, etc.) from `../shared/storage.js`.
3. Add explicit types to settings engine functions:
   - `applyShortcut(...)`
   - `applyUndoSeconds(seconds: number)`
   - `applySurfaces(...)`
   - `persistUpdateNotification(enabled: boolean)`
   - DOM element bindings including `updateNotificationToggle`.
4. **Update `docs/scripts/build-popup-demo.mjs`:**
   - Bundle `src/popup/popup.ts` (with fallback to `.js`) using `esbuild` (`bundle: true`, `format: 'iife'`, `minify: false`) when generating `docs/assets/popup-demo/popup/popup.js`.
   - Preserve compatibility with `popup-demo-adapter.js` (`window.WL_DEMO_DATA`, `structuredClone`, `openSettings()`) and `popup-demo-host.js`.
5. **Update `tests/build-popup-demo.test.cjs`:**
   - Update fixture directory setup to include `src/shared` and access to `esbuild`.
   - Update assertion from raw string equality with `src/popup/popup.js` to assert compiled output existence, valid JS parsing, and expected demo DOM/behavioral hooks.

### Verification Gate (Goldfish Checkpoint)
- [ ] Run `npm run typecheck` (exit code 0).
- [ ] Run `npm run build:fast`.
- [ ] Run `node docs/scripts/build-popup-demo.mjs`.
- [ ] Run `npm run test:demo`.
- [ ] Run `npm run test:docs` from the repository root (exit code 0).
- [ ] Atomic git commit: `refactor: stage 4 - migrate popup to typescript and sync docs demo`.

---

## Stage 5: YouTube Main World Bridge (`src/ts/youtube-bridge.ts`)

**Objective:** Migrate the Main World page-context bridge script to TypeScript.

### Tasks
1. Rename `src/ts/youtube-bridge.js` -> `src/ts/youtube-bridge.ts`.
2. Import action payload types (`AddVideoAction`, `RemoveVideoAction`, `CrossRealmRequest`, `CrossRealmResponse`) from `../shared/protocol.js`.
3. Declare an interface for the custom YouTube polymer element (`YtdAppElement extends HTMLElement`) and its `dispatchEvent` command structure targeting `playlistEditEndpoint` with `playlistId: "WL"`.
4. Verify zero `chrome.*` / `browser.*` runtime references exist in `youtube-bridge.ts` (enforce self-contained page realm isolation).

### Verification Gate (Goldfish Checkpoint)
- [ ] Run `npm run typecheck` (exit code 0).
- [ ] Run `npm run build:fast` and verify `dist/chrome/js/youtube-bridge.js` is self-contained.
- [ ] Run `npm test`.
- [ ] Atomic git commit: `refactor: stage 5 - migrate youtube bridge to typescript`.

---

## Stage 6: Content Script Migration (`src/ts/saveto.ts`)

**Objective:** Migrate the primary content script to TypeScript as a strict 1:1 single-file migration, preserving all concurrency guards, state trackers, and test parity before any future decomposition.

### Tasks
1. Rename `src/ts/saveto.js` -> `src/ts/saveto.ts` (maintain single-file structure to keep blast radius minimal).
2. Import types from `../shared/storage.js` and `../shared/protocol.js`.
3. Explicitly type concurrency & state-tracking structures:
   - `const pendingVideos = new Set<string>()` (in-flight request guard per `videoId`).
   - `const buttonPendingState = new WeakMap<HTMLElement, boolean>()` (DOM element state tracking).
   - Surface visibility checks (`buttonSurfaces.watch`) and undo timer logic (`buttonUndoSeconds === 0` -> 800ms confirmation state).
4. Verify DOM queries, observers, and event dispatch match existing runtime behavior 100%.

### Verification Gate (Goldfish Checkpoint)
- [ ] Run `npm run typecheck` (exit code 0).
- [ ] Run `npm run build` (full build including `.zip` archives).
- [ ] Run `npm test` and `npm run test:content`.
- [ ] Run `npm run test:docs` from repository root.
- [ ] Atomic git commit: `refactor: stage 6 - migrate content script to typescript`.

---

## Stage 7: Strict Type Enforcement & EGM Contract Sync

**Objective:** Enable TypeScript `strict` mode and update EGM architectural documentation to reflect the new codebase structure.

### Tasks
1. **Enable Strict Mode in `tsconfig.json`:**
   - Set `"strict": true`.
   - Resolve all remaining compiler diagnostics without using `@ts-ignore` or unsafe `any` casts.
2. **Update EGM Contracts:**
   - `SETUP.md`: Document `src/shared/`, TypeScript toolchain (`tsconfig.json`, `npm run typecheck`), and `esbuild` compilation step.
   - `src/README.md`: Add `shared/` to the Subdirectories table and update source file extensions to `.ts`.
   - `src/ts/README.md`: Reference shared protocol schemas from `src/shared/protocol.ts`.
   - `scripts/README.md`: Document `esbuild` bundling step in `scripts/build.mjs` (`format: 'iife'`, `minify: false`).
   - `docs/scripts/README.md`: Document `esbuild` compilation of `src/popup/popup.ts` inside `build-popup-demo.mjs`.

### Final Verification Gate
- [ ] `npm run typecheck` passes with `"strict": true` and 0 errors.
- [ ] `npm run build` generates clean Chrome and Firefox `.zip` archives.
- [ ] `npm test` passes 100%.
- [ ] `npm run test:content` passes 100%.
- [ ] `npm run test:docs` passes 100% from repository root.
- [ ] Atomic git commit: `chore: stage 7 - enable strict typechecking and update egm documentation`.
