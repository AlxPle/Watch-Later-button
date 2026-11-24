# Build & Automation Tooling (`scripts`)

## Overview
The `scripts` component package provides build automation, manifest generation, packaging, and debugging tools for the Watch Later Button extension. It transforms the shared source files in `src/` into target-specific extension bundles for Google Chrome (Manifest V3 with `service_worker`) and Mozilla Firefox (Manifest V3 with background scripts and Gecko application IDs), while providing a local logging relay and debug browser launchers. TypeScript entry points are compiled and bundled with esbuild, emitting IIFE `.js` files that preserve the original output paths.

## Interface
- Build & Packaging Automation (`build.mjs`):
  - `ENTRY_POINTS`: Maps output entry points (`background`, `js/saveto`, `js/youtube-bridge`, `popup/popup`, `pages/pages`) to source subpaths under `src/`.
  - `URL_CONFIG`, `IGNORED_FILES`, `IGNORED_DIRS`: Target-specific placeholder maps (`{{STORE_URL}}`, `{{REVIEWS_URL}}`, `{{SUPPORT_URL}}` for `chrome` and `firefox`) and copy exclusions (`shared`, `ts`, `.git`, `manifest.base.json`, `manifest.json`, `.DS_Store`, `Thumbs.db`).
  - `resolveEntryPoint(sourceSubpath)`: Resolves a source entry point, preferring `src/<sourceSubpath>.ts` and falling back to `src/<sourceSubpath>.js` (throwing an `Error` if neither exists).
  - `bundleScripts(targetDir)`: Compiles `ENTRY_POINTS` with esbuild (`bundle: true`, `format: "iife"`, `minify: false`, `target: "es2022"`, `sourcemap: "inline"` when `--dev` or `--sourcemap` is passed). The `src/ts/saveto.ts` and `src/ts/youtube-bridge.ts` sources map to output entry points `js/saveto` and `js/youtube-bridge`, preserving the filenames referenced by `manifest.base.json`. Type-only imports from `src/shared/` are erased; `shared/` and `ts/` are excluded from the packaged build.
  - `validateJsonFile(filePath)`: Parses and validates JSON files (`manifest.base.json` and all locale `messages.json` files), exiting with code `1` on parse failure.
  - `validateAllJsonFiles()`: Validates `src/manifest.base.json` and `src/_locales/*/messages.json`, returning the parsed base manifest.
  - `copyDirectory(src, dest, target)`: Copies non-JS/TS assets to `dist/chrome` and `dist/firefox`, substituting target store URLs (`{{STORE_URL}}`, `{{REVIEWS_URL}}`, `{{SUPPORT_URL}}`) in `.html` files.
  - `generateManifests(baseManifest)`: Generates Chrome (`background.service_worker`) and Firefox (`background.scripts`, `browser_specific_settings.gecko`) manifests from `manifest.base.json`.
  - `postBuildLint(targetDir, targetName)`: Verifies no unreplaced template placeholders (`{{[A-Z_]+}}`) exist in `.html`/`.js` outputs and enforces Mozilla store policy (disallowing `chromewebstore.google.com` links in Firefox builds).
  - `createZipArchive(sourceDir, zipPath)`: Produces compressed `.zip` distribution archives (`dist/watch-later-chrome-v${version}.zip` and `dist/watch-later-firefox-v${version}.zip`) via PowerShell (`powershell.exe`) on `win32` and `zip` CLI on non-Windows systems.
  - `build()`: Top-level async orchestrator running validation, cleaning, copying, bundling, manifest generation, linting, and optional ZIP packaging.
  - CLI Flags: `--no-zip` skips archive generation for fast incremental builds; `--dev` / `--sourcemap` enables inline sourcemaps in esbuild.
- Local Telemetry Relay Server (`devtools-relay.mjs`):
  - `DEVTOOLS_RELAY_PORT`: Environment variable configuring the HTTP listen port (default `3030`) on `127.0.0.1`.
  - `send(res, status, body)`: Helper writing JSON responses with permissive CORS headers (`access-control-allow-origin: *`, `POST,OPTIONS,GET`).
  - `server`: HTTP server exposing:
    - `OPTIONS *`: CORS preflight responder (`200`).
    - `GET /health`: Returns `{ ok: true, port, outputFile }`.
    - `POST /capture`: Appends JSON event payloads (request stream destroyed if > `2_000_000` bytes) to `.devtools-relay/captures.ndjson`, returning `200` on success or `400` on invalid JSON.
    - Fallback: Returns `404` for all other routes/methods.
- Debug Launchers:
  - `start-chrome-debug.ps1`: PowerShell launcher with `-Port` (default `9222`), `-TargetUrl` (default `https://www.youtube.com`), and `Find-Chrome`, using an isolated `$env:TEMP\wlb-chrome-debug-profile` directory and auto-building `dist/chrome` via `node build.mjs --no-zip` if missing before passing `--load-extension` and `--disable-extensions-except`.
  - `start-chrome-debug.sh`: Bash launcher accepting positional arguments `PORT` (`$1`, default `9222`), `MODE` (`$2`, default `main`), and `TARGET_URL` (`$3`, default `https://www.youtube.com`), plus `CHROME_MAIN_PROFILE`, `CHROME_FALLBACK_PROFILE`, and `CHROME_MIRROR_PROFILE` environment variables; defines `find_chrome` and `sync_profile`, auto-builds `dist/chrome` if missing, and `exec`s Chrome/Chromium.

## Invariants
- **Clean Dist Directory**: Prior to assembling builds, existing files in `dist/chrome`, `dist/firefox`, and `dist/*.zip` are completely removed (`build.mjs:build`).
- **Valid Manifest & Entry Points**: `src/manifest.base.json` and `src/_locales/*/messages.json` must parse as valid JSON (`build.mjs:validateAllJsonFiles`), and every entry in `ENTRY_POINTS` must resolve to an existing `.ts` or `.js` file under `src/` (`build.mjs:resolveEntryPoint`).
- **Zero Output Path Drift**: esbuild bundles the `.ts` entry points to IIFE output that retains the original `.js` filenames and locations referenced by `manifest.base.json`, so moving content-script sources under `src/ts/` does not change the packaged `js/` runtime paths (`build.mjs:ENTRY_POINTS`, `build.mjs:bundleScripts`).
- **Target Manifest Shape**: Chrome's `manifest.json` uses `background.service_worker: "background.js"`; Firefox's `manifest.json` uses `background.scripts: ["background.js"]` and `browser_specific_settings.gecko` with `id: "pletnov.alex@gmail.com"` and `data_collection_permissions.required: ["none"]` (`build.mjs:generateManifests`).
- **Strict Store Policy Linting**: The build process fails with an error and exit code `1` if any unreplaced `{{[A-Z_]+}}` token is detected in `.html`/`.js` output, or if `chromewebstore.google.com` is detected in the Firefox build output (`build.mjs:postBuildLint`).
- **Cross-Platform Archive Creation**: Archive generation automatically detects `win32` vs non-Windows and executes native compression tools (`powershell.exe` or `zip`) without requiring external third-party Node dependencies (`build.mjs:createZipArchive`).
- **Loopback & Payload Bounds**: `devtools-relay.mjs` binds strictly to `127.0.0.1`, destroys `POST /capture` streams exceeding `2_000_000` bytes, and returns HTTP `400` on invalid JSON.
- **Debug Launcher Fail-Fast**: `start-chrome-debug.ps1` runs with `$ErrorActionPreference = "Stop"` and exits `1` if Chrome is not found; `start-chrome-debug.sh` runs with `set -euo pipefail`, exits `1` if no supported Chrome/Chromium binary is in `PATH`, and requires `CHROME_MAIN_PROFILE` to exist when `MODE == "main"`.

## Side Effects
- Cleans, creates, and writes build output files, generated `manifest.json` files, and zip archives in `dist/` (`build.mjs`).
- Creates `.devtools-relay/` under `process.cwd()` on startup, listens on `127.0.0.1:3030` (or `DEVTOOLS_RELAY_PORT`), and appends newline-delimited JSON logs (`{ ts, url, payload }`) to `.devtools-relay/captures.ndjson` (`devtools-relay.mjs`).
- Debug launchers (`start-chrome-debug.ps1`, `start-chrome-debug.sh`) invoke `node build.mjs --no-zip` if `dist/chrome` is absent, create/sync temporary or mirrored Chrome profile directories (with `sync_profile` overwriting `CHROME_MIRROR_PROFILE` via `rsync --delete` or `rm -rf` + `cp -a` when `MODE == "main"`), and launch Chrome with `--remote-debugging-port` and `--load-extension`.

## Verification
- Run: `npm run build`
- Run: `npm run typecheck`
- Run: `npm run ci`
- Run: `node scripts/build.mjs --no-zip`
