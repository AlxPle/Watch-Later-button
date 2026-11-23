# Build & Automation Tooling (`scripts`)

## Overview
The `scripts` component package provides build automation, manifest generation, packaging, and debugging tools for the Watch Later Button extension. It transforms the shared source files in `src/` into target-specific extension bundles for Google Chrome (Manifest V3 with `service_worker`) and Mozilla Firefox (Manifest V3 with background scripts and Gecko application IDs), while providing a local logging relay and debug browser launchers. TypeScript entry points are compiled and bundled with esbuild, emitting IIFE `.js` files that preserve the original output paths.

## Interface
- Build & Packaging Automation (`build.mjs`):
  - `resolveEntryPoint(sourceSubpath)`: Resolves a source entry point, preferring `src/<sourceSubpath>.ts` and falling back to `src/<sourceSubpath>.js`.
  - `bundleScripts(targetDir)`: Compiles TypeScript sources with esbuild (`bundle: true`, `format: "iife"`, `minify: false`, `target: "es2022"`). The `src/ts/saveto.ts` and `src/ts/youtube-bridge.ts` sources map to output entry points `js/saveto` and `js/youtube-bridge`, preserving the filenames referenced by `manifest.base.json`. Type-only imports from `src/shared/` are erased; `shared/` and `ts/` are excluded from the packaged build.
  - `validateJsonFile(filePath)`: Parses and validates JSON files (`manifest.base.json` and all locale `messages.json` files).
  - `validateAllJsonFiles()`: Validates all locale files and extracts version information.
  - `copyDirectory(src, dest, target)`: Copies assets to `dist/chrome` and `dist/firefox`, substituting target store URLs (`{{STORE_URL}}`, `{{REVIEWS_URL}}`, `{{SUPPORT_URL}}`).
  - `generateManifests(baseManifest)`: Generates Chrome (`background.service_worker`) and Firefox (`background.scripts`, `browser_specific_settings.gecko`) manifests from `manifest.base.json`.
  - `postBuildLint(targetDir, targetName)`: Verifies no unreplaced template placeholders (`{{...}}`) exist and enforces Mozilla store policy (strictly disallowing `chromewebstore.google.com` links in Firefox builds).
  - `createZipArchive(sourceDir, zipPath)`: Produces compressed `.zip` distribution archives (`dist/watch-later-chrome-v${version}.zip` and `dist/watch-later-firefox-v${version}.zip`) via PowerShell on Windows and `zip` CLI on POSIX systems.
  - CLI Flags: `--no-zip` skips archive generation for fast incremental builds.
- Local Telemetry Relay Server (`devtools-relay.mjs`):
  - Expresses a local HTTP server on `127.0.0.1:3030` (or `DEVTOOLS_RELAY_PORT`).
  - Routes:
    - `GET /health`: Returns server status and capture file path.
    - `POST /capture`: Appends JSON event payloads up to 2MB to `.devtools-relay/captures.ndjson`.
    - `OPTIONS *`: CORS preflight responder.
- Debug Launchers:
  - `start-chrome-debug.ps1`: Launches Google Chrome with configurable parameters (`Port`, default 9222; `TargetUrl`, default `https://www.youtube.com`), an isolated temporary user profile, and automatic check/build of `dist/chrome` passed via `--load-extension` and `--disable-extensions-except`.
  - `start-chrome-debug.sh`: POSIX shell equivalent accepting identical port/target parameters and auto-building `dist/chrome` before launching Chromium/Chrome.

## Invariants
- **Clean Dist Directory**: Prior to assembling builds, existing files in `dist/chrome`, `dist/firefox`, and `dist/*.zip` are completely removed.
- **Zero Output Path Drift**: esbuild bundles the `.ts` entry points to IIFE output that retains the original `.js` filenames and locations referenced by `manifest.base.json`, so moving content-script sources under `src/ts/` does not change the packaged `js/` runtime paths.
- **Strict Store Policy Linting**: The build process fails with an error and exit code 1 if any unreplaced template token is detected, or if a Chrome Web Store link is detected in the Firefox build output.
- **Cross-Platform Archive Creation**: Archive generation automatically detects Windows vs POSIX and executes native compression tools without requiring external third-party Node dependencies.

## Side Effects
- Cleans, creates, and writes build output files and zip archives in `dist/`.
- Starts a local HTTP server listening on `127.0.0.1:3030` when `devtools-relay.mjs` is executed.
- Appends newline-delimited JSON logs to `.devtools-relay/captures.ndjson`.

## Verification
- Run: `node scripts/build.mjs --no-zip`
