# EGM Drift Report (2026-11-24)

Scope: Generated and updated EGM contracts from `egm-bootstrap` (`README.md`, `docs/README.md`, `docs/scripts/README.md`, `src/README.md`, `src/shared/README.md`, `src/pages/README.md`, `src/popup/README.md`).

## README.md
No drift detected.

## docs/README.md
No drift detected.

## docs/scripts/README.md
No drift detected.

## src/README.md
- Line 15 describes `./shared` as "TypeScript-only modules ... erased by esbuild via type-only imports." In reality, `src/shared/browser.ts` (`extApi`), `src/shared/storage.ts` (`getEffectiveSettings`, `listenSettingsChanges`, `saveSettings`, `updateSettings`, `resolveSettingValue`, `DEFAULT_*`, `SETTINGS_KEYS`), and `src/shared/protocol.ts` (`WL_REQUEST_EVENT`, `WL_RESPONSE_EVENT`) export runtime values that esbuild bundles into the compiled entry points; only the TypeScript interfaces/types are erased.

## src/shared/README.md
No drift detected.

## src/pages/README.md
No drift detected.

## src/popup/README.md
No drift detected.
