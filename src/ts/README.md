# Content Scripts (`src/ts`)

## Overview
The `src/ts` component package encapsulates the client-side content scripts injected into `https://www.youtube.com/*`. It provides the core functionality of the Watch Later Button extension, operating across two isolated browser execution realms without requiring background service worker mediation. Both entry points are authored in TypeScript and bundle their cross-realm message contracts from the shared protocol module (`src/shared/protocol.ts`):
1. **Main Realm Bridge (`youtube-bridge.ts`)**: Runs in YouTube's `MAIN` execution realm at `document_start` to access YouTube's in-page Polymer/Lit framework and invoke native playlist mutations (`/youtubei/v1/browse/edit_playlist`).
2. **Isolated Content Script (`saveto.ts`)**: Runs in the extension's `ISOLATED` realm to inject and manage buttons across watch pages, YouTube Shorts, and feed/search result cards, coordinate undo timers, record and handle custom keyboard shortcuts, and synchronize settings across browser storage.

## Interface
- `src/ts/youtube-bridge.ts`:
  - `YtdAppElement`: Internal interface extending `HTMLElement` with typed `dispatchEvent(event: CustomEvent<YouTubeActionDetail>)`.
  - `document.addEventListener("wl-playlist-request", handler)`: Inbound `CustomEvent` listener receiving JSON-serialized `CrossRealmRequest` (`{ requestId, action, videoId }`).
  - `document.dispatchEvent(new CustomEvent("wl-playlist-response", detail))`: Outbound `CustomEvent` dispatcher returning JSON-serialized `CrossRealmResponse` (`{ requestId, ok }`).
  - `ytd-app.dispatchEvent(new CustomEvent("yt-action", detail))`: Dispatches YouTube internal `yt-service-request` commands targeting `playlistEditEndpoint` (`playlistId: "WL"`, `apiUrl: "/youtubei/v1/browse/edit_playlist"`) with action schemas:
    - Add Action: `{ action: "ACTION_ADD_VIDEO", addedVideoId: request.videoId }`
    - Remove Action: `{ action: "ACTION_REMOVE_VIDEO_BY_VIDEO_ID", removedVideoId: request.videoId }`
  - Shared types: `WL_REQUEST_EVENT`, `WL_RESPONSE_EVENT`, `CrossRealmRequest`, `CrossRealmResponse`, `AddVideoAction`, `RemoveVideoAction`, `YouTubeActionDetail` imported from `../shared/protocol`.
- `src/ts/saveto.ts`:
  - Internal interfaces: `SurfaceFlags`, `UndoState`, `PendingOperation`, `PendingRequest`.
  - `sendWatchLaterAction(action, videoId)`: Dispatches `wl-playlist-request` and returns `Promise<boolean>` with a 13,000ms safety timeout.
  - `handleWatchLaterToggle(button, explicitVideoId)`: State machine coordinator handling button toggle between `"add"` and `"remove"` actions, pending spinners, undo state (`setButtonUndoState`), and error flashes (`flashButtonErrorState`).
  - `loadStorageConfig()` / `applyButtonTheme()` / `applyButtonSize(px)` / `applySurfacesConfig()`: Dual-tier storage reader querying `chrome.storage.local` and `chrome.storage.sync` with Last-Write-Wins (LWW) timestamp reconciliation (`localTime >= syncTime`), clamping `--wl-btn-size` to `[28, 64]` px (`--wl-icon-size` to `Math.round(size * 0.6)`).
  - `mountWatchButton()` / `startWatchObserver()`: Injects `#saveToPlaylist.saveToWatchLater` into watch page metadata (`ytd-menu-renderer`, `#top-level-buttons-computed`) or Shorts action bars (`reel-action-bar-view-model`, `#actions`) and attaches `.wl-action-status` (`role="status"`, `aria-live="polite"`) to `document.body`.
  - `injectIntoAllCards()` / `addWatchLaterToCard(contentImageEl)` / `startCardObserver()`: Batch-injects `.saveToWatchLater` buttons into thumbnail cards marked with `data-wl-injected="1"` (`CARD_WL_INJECTED`) in batches of 8 with cooperative scheduling (`scheduler.yield` or `setTimeout(0)`).
  - `handleGlobalKeyDown(e)` / `handleButtonKeyDown(e)`: Global keyboard shortcut handler matching `currentShortcut` (ignoring repeat/composing events and editable elements) and per-button `Enter`/`Space` handler.
  - `document.addEventListener("wl-playlist-response", handler)`: Inbound listener resolving matching requests from `pendingRequests`.
  - `document.addEventListener("yt-navigate-finish", onNavigation)` / `window.addEventListener("popstate", onNavigation)`: YouTube SPA navigation listeners refreshing button mounts and observers.

## Invariants
- **Zero Background Message Passing**: No `chrome.runtime.sendMessage` calls are made. Content scripts operate independently of `background.ts`.
- **Strict Cross-Realm Separation**: `youtube-bridge.ts` has zero access to `chrome.*` extension APIs; `saveto.ts` has zero direct access to YouTube's page window variables or `ajaxPromise`. Communication occurs strictly through serialized DOM `CustomEvent` instances.
- **Request Validation Contract**: `wl-playlist-request` payloads must pass strict validation: `requestId` must match `/^[a-f0-9-]{36}$/` (UUID v4), `action` must be `"add"` or `"remove"`, and `videoId` must match `/^[\w-]{11}$/`. Invalid payloads are dropped silently.
- **Guaranteed Response Dispatch**: `youtube-bridge.ts` wraps API execution in a `finally` block and races `ajaxPromise` against a 12,000ms timeout to ensure `wl-playlist-response` is always dispatched.
- **Concurrency & In-Flight Request Guard**: `saveto.ts` maintains a module-level `pendingVideos` (`Set<string>`) alongside `buttonPendingState` (`WeakMap`) to prevent concurrent duplicate requests for the identical video ID while an asynchronous playlist edit request is in-flight.
- **Single Persistent Watch Observer**: `watchObserver` is instantiated once and re-targets `watchObserverTarget` only when the root element changes, avoiding observer memory leaks.
- **Batched DOM Mutation**: Card button injection operates in chunks of 8 elements yielding to the browser event loop (`scheduler.yield` or `setTimeout(0)`) and applies `.wl-mount-relative` classes instead of invoking `getComputedStyle` to prevent forced layout reflows.

## Side Effects
- Injects DOM elements into YouTube pages: `#saveToPlaylist` on watch/shorts views, `.saveToWatchLater` inside video cards, and `.wl-action-status` live region in `document.body`.
- Modifies CSS custom properties on `document.documentElement`: `--wl-color-default`, `--wl-color-default-hover`, `--wl-icon-color`, `--wl-btn-size`, `--wl-icon-size`, and `--wl-undo-ms`.
- Dispatches Polymer `yt-action` events into `<ytd-app>` triggering authenticated POST requests to `/youtubei/v1/browse/edit_playlist`.
- Reads `chrome.storage.local` and `chrome.storage.sync` and binds a `chrome.storage.onChanged` listener.

## Verification
- Run: `npm run test:content`
