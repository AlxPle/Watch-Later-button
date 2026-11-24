# Shared Modules (`src/shared`)

## Overview
The `src/shared` component package provides TypeScript-only cross-cutting primitives imported by the background worker, popup UI, information pages, and content scripts:
- `browser.ts`: Cross-browser extension API bridge (`extApi`).
- `protocol.ts`: Cross-realm `CustomEvent` constants and YouTube internal `yt-action` payload contracts shared between `saveto.ts` and `youtube-bridge.ts`.
- `storage.ts`: Dual-tier (`local` + `sync`) settings schema, default constants, Last-Write-Wins (LWW) conflict resolution, and storage change subscription helpers.

## Interface
- `browser.ts`:
  - `extApi`: Constant resolving `globalThis.browser ?? globalThis.chrome` typed as `typeof chrome`.
- `protocol.ts`:
  - Constants: `WL_REQUEST_EVENT` (`"wl-playlist-request"`), `WL_RESPONSE_EVENT` (`"wl-playlist-response"`).
  - Types & Interfaces: `CrossRealmAction` (`"add" | "remove"`), `CrossRealmRequest`, `CrossRealmResponse`, `AddVideoAction`, `RemoveVideoAction`, `YouTubePlaylistAction`, `YouTubePlaylistEditEndpoint`, `YouTubeServiceCommandMetadata`, `YouTubeActionDetail`.
- `storage.ts`:
  - Interfaces & Types: `ButtonColorSettings`, `ShortcutConfig`, `ButtonSurfacesConfig`, `ExtensionSettings`, `SettingsKey`.
  - Constants: `DEFAULT_UNDO_SECONDS` (`10`), `DEFAULT_SIZE_PX` (`40`), `DEFAULT_SHORTCUT` (`Alt + W`), `DEFAULT_SURFACES` (`{ watch: true, shorts: true, cards: true }`), `SETTINGS_KEYS`.
  - Functions: `resolveSettingValue(localVal, localTime, syncVal, syncTime)`, `getEffectiveSettings(keysToFetch?)`, `listenSettingsChanges(keys, callback)`, `saveSettings(settings, immediate?)`, `updateSettings(key, value, immediate?)`.

## Invariants
- **Strict Watch Later Target**: `YouTubePlaylistEditEndpoint.playlistId` is constrained to `"WL"` and `YouTubeActionDetail.actionName` is constrained to `"yt-service-request"` (`protocol.ts`).
- **Last-Write-Wins Arbitration**: `resolveSettingValue` prefers `localVal` when `localVal !== undefined` and (`syncVal === undefined` or `localTime >= syncTime`), ensuring `local` wins on timestamp ties (`storage.ts`).
- **Timestamp Pairing & Monotonicity**: `nextTimestamp` enforces strictly monotonically increasing timestamps via `Math.max(Date.now(), lastTimestamp + 1)`. `getEffectiveSettings` pairs each key `k` with `${k}UpdatedAt` (defaulting missing timestamps to `0`) and omits keys whose resolved value is `undefined`. `saveSettings` writes `${key}UpdatedAt` for every defined key and returns early if the payload is empty (`storage.ts`).
- **Hydration-Gated Subscriptions**: `listenSettingsChanges` only handles `storage.onChanged` events for `"local"` or `"sync"` areas and suppresses `callback` until initial `local.get` and `sync.get` hydration sets `ready = true` (`storage.ts`).

## Side Effects
- Reads `globalThis.browser` and `globalThis.chrome` at module evaluation time (`browser.ts:extApi`).
- Performs asynchronous `extApi.storage.local.get` / `sync.get` reads (swallowing thrown errors) and `extApi.storage.local.set` / `sync.set` writes (logging `console.warn` on rejection) (`storage.ts`).
- Mutates module-level `lastTimestamp` state on writes (`storage.ts:nextTimestamp`).
- Registers and unregisters listeners on `extApi.storage.onChanged` (`storage.ts:listenSettingsChanges`).

## Verification
- Run: `npm run typecheck && npm test`
