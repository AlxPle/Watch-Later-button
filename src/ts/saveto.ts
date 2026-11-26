/* Watch Later Button - Content Script */

import type {
  ButtonColorSettings,
  ButtonSurfacesConfig,
  ExtensionSettings,
  ShortcutConfig
} from "../shared/storage.js";
import type { CrossRealmAction, CrossRealmRequest, CrossRealmResponse } from "../shared/protocol.js";

const CARD_WL_INJECTED = "data-wl-injected";
const CARD_RENDERER_SELECTOR = "ytd-rich-item-renderer, ytd-compact-video-renderer, ytd-video-renderer, yt-lockup-view-model, ytd-reel-item-renderer";
const CARD_IMAGE_NOT_INJECTED_SELECTOR = ":is(.yt-lockup-view-model__content-image, .ytLockupViewModelContentImage, yt-thumbnail-view-model, ytd-thumbnail):not([data-wl-injected])";
const CARD_LINK_SELECTOR = 'a[href*="/watch?v="], a[href*="/shorts/"]';
const SHORTS_SHELF_SELECTOR = "ytd-rich-shelf-renderer[is-shorts], ytd-reel-shelf-renderer";
const AD_SELECTORS = "ytd-ad-slot-renderer, ytd-promoted-video-renderer, ytd-display-ad-renderer, ytd-badge-supported-renderer.badge-style-type-ad";

const WATCH_MOUNT_SELECTORS = [
  "ytd-watch-flexy:not([hidden]) ytd-watch-metadata ytd-menu-renderer.style-scope.ytd-watch-metadata",
  "ytd-watch-flexy:not([hidden]) ytd-watch-metadata ytd-menu-renderer",
  "ytd-watch-flexy:not([hidden]) ytd-watch-metadata #top-level-buttons-computed"
].join(", ");

const SHORTS_MOUNT_SELECTORS = "reel-action-bar-view-model, #actions";

const WL_ADDED_CLASS = "is-added";
const WL_UNDO_ACTIVE_CLASS = "is-undo-active";
const WL_ERROR_CLASS = "is-error";
const DEFAULT_UNDO_SECONDS = 10;
const DEFAULT_SHORTCUT: ShortcutConfig = {
  alt: true,
  ctrl: false,
  shift: false,
  meta: false,
  key: "w",
  code: "KeyW",
  display: "Alt + W"
};

interface SurfaceFlags {
  watch: boolean;
  shorts: boolean;
  cards: boolean;
}

const DEFAULT_SURFACES: SurfaceFlags = {
  watch: true,
  shorts: true,
  cards: true
};

const SVG_NS = "http://www.w3.org/2000/svg";
const SVG_SHARED_RECTS = [
  { x: "2", y: "4", width: "18", height: "1.5", rx: "0.75" },
  { x: "2", y: "8", width: "18", height: "1.5", rx: "0.75" }
] as const;
const SVG_SHARED_PATHS = [
  "M 2.750 12.000 H 13.065 A 5.650 5.650 0 0 0 12.216 13.500 H 2.750 A 0.750 0.750 0 0 1 2.750 12.000 Z",
  "M 2.750 16.000 H 11.872 A 5.650 5.650 0 0 0 12.216 17.500 H 2.750 A 0.750 0.750 0 0 1 2.750 16.000 Z"
] as const;
const SVG_ICON_ADD_BADGE_PATH =
  "M 17.500 11.000 A 4.5 4.5 0 1 0 17.500 20.000 A 4.5 4.5 0 1 0 17.500 11.000 Z M 16.850 13.050 H 18.150 V 14.850 H 19.950 V 16.150 H 18.150 V 17.950 H 16.850 V 16.150 H 15.050 V 14.850 H 16.850 Z";
const SVG_ICON_CHECK_BADGE_PATH =
  "M 17.500 11.000 A 4.5 4.5 0 1 0 17.500 20.000 A 4.5 4.5 0 1 0 17.500 11.000 Z M 15.788 15.212 A 0.620 0.620 0 0 0 14.912 16.088 L 16.412 17.588 A 0.620 0.620 0 0 0 17.303 17.574 L 20.203 14.474 A 0.620 0.620 0 0 0 19.297 13.626 L 16.835 16.258 Z";

function createSvgIcon(iconClass: string, badgePathD: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", `wl-icon ${iconClass}`);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");

  const g = document.createElementNS(SVG_NS, "g");
  g.setAttribute("fill", "currentColor");
  g.setAttribute("fill-rule", "evenodd");

  for (const attrs of SVG_SHARED_RECTS) {
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", attrs.x);
    rect.setAttribute("y", attrs.y);
    rect.setAttribute("width", attrs.width);
    rect.setAttribute("height", attrs.height);
    rect.setAttribute("rx", attrs.rx);
    g.appendChild(rect);
  }

  for (const d of [...SVG_SHARED_PATHS, badgePathD]) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    g.appendChild(path);
  }

  svg.appendChild(g);
  return svg;
}

function injectButtonIcons(btn: HTMLElement) {
  btn.append(
    createSvgIcon("wl-icon-add", SVG_ICON_ADD_BADGE_PATH),
    createSvgIcon("wl-icon-check", SVG_ICON_CHECK_BADGE_PATH)
  );
}

let currentShortcut: ShortcutConfig = { ...DEFAULT_SHORTCUT };
let currentUndoSeconds = DEFAULT_UNDO_SECONDS;
let currentSurfaces: SurfaceFlags = { ...DEFAULT_SURFACES };
const WL_ERROR_FLASH_MS = 800;

const getI18nMessage = (key: string, fallback: string): string =>
  chrome?.i18n?.getMessage?.(key) || fallback;

const WL_TEXT = {
  defaultTitle: getI18nMessage("wlButtonDefaultTitle", "Watch Later"),
  deleteTitle: getI18nMessage("wlButtonDeleteTitle", "Delete from Watch Later"),
  pending: getI18nMessage("wlButtonPendingTitle", "Waiting for YouTube…"),
  error: getI18nMessage("wlButtonErrorTitle", "Change not confirmed. Check your Watch Later playlist, connection, and YouTube sign-in before trying again."),
  saved: getI18nMessage("wlButtonSaved", "Saved to Watch Later"),
  removed: getI18nMessage("wlButtonRemoved", "Removed from Watch Later")
};

function getDefaultButtonTitle(): string {
  if (currentShortcut && currentShortcut.display) {
    return `${WL_TEXT.defaultTitle} (${currentShortcut.display})`;
  }
  return WL_TEXT.defaultTitle;
}

function updateAllButtonsDefaultTitle() {
  const title = getDefaultButtonTitle();
  saveTo.dataset.defaultTitle = title;
  if (!buttonErrorState.has(saveTo)) restoreButtonTitle(saveTo);
  document.querySelectorAll<HTMLElement>(".saveToWatchLater:not(#saveToPlaylist)").forEach((btn) => {
    btn.dataset.defaultTitle = title;
    if (!buttonErrorState.has(btn)) restoreButtonTitle(btn);
  });
}

function applyButtonTheme(colorData: ButtonColorSettings | undefined) {
  if (!colorData) return;
  const root = document.documentElement;
  if (colorData.rgba) root.style.setProperty("--wl-color-default", colorData.rgba);
  if (colorData.hoverRgba) root.style.setProperty("--wl-color-default-hover", colorData.hoverRgba);
  root.style.setProperty("--wl-icon-color", colorData.iconColor || "#ffffff");
}

function applyButtonSize(px: number) {
  const size = Math.max(28, Math.min(64, Number(px) || 40));
  const iconSize = Math.round(size * 0.6);
  const root = document.documentElement;
  root.style.setProperty("--wl-btn-size", `${size}px`);
  root.style.setProperty("--wl-icon-size", `${iconSize}px`);
}

function applySurfacesConfig(surfaces: ButtonSurfacesConfig) {
  if (!surfaces) return;
  const prevCards = currentSurfaces.cards;

  currentSurfaces = {
    watch: surfaces.watch !== false,
    shorts: surfaces.shorts !== false,
    cards: surfaces.cards !== false
  };

  if (isWatchPage()) {
    if (!currentSurfaces.watch && saveTo.parentElement) {
      saveTo.remove();
    } else if (currentSurfaces.watch && !saveTo.parentElement) {
      mountWatchButton();
    }
  }

  if (isShortsPage()) {
    if (!currentSurfaces.shorts && saveTo.parentElement) {
      saveTo.remove();
    } else if (currentSurfaces.shorts && !saveTo.parentElement) {
      mountWatchButton();
    }
  }

  if (!currentSurfaces.cards && prevCards) {
    document.querySelectorAll<HTMLElement>(".saveToWatchLater:not(#saveToPlaylist)").forEach((btn) => {
      clearButtonTimers(btn);
      btn.remove();
    });
    document.querySelectorAll<HTMLElement>(`[${CARD_WL_INJECTED}]`).forEach((el) => {
      el.removeAttribute(CARD_WL_INJECTED);
    });
  } else if (currentSurfaces.cards && !prevCards) {
    injectIntoAllCards();
  }
}

function applyStorageConfig(cfg: ExtensionSettings) {
  if (!cfg) return;
  if (cfg.buttonColor) applyButtonTheme(cfg.buttonColor);
  if (cfg.buttonShortcut) {
    currentShortcut = cfg.buttonShortcut;
    updateAllButtonsDefaultTitle();
  }
  if (cfg.buttonUndoSeconds !== undefined) {
    currentUndoSeconds = Number(cfg.buttonUndoSeconds);
  }
  if (cfg.buttonSize !== undefined) {
    applyButtonSize(cfg.buttonSize);
  }
  if (cfg.buttonSurfaces) {
    applySurfacesConfig(cfg.buttonSurfaces);
  }
}

async function loadStorageConfig() {
  const keys = ["buttonColor", "buttonShortcut", "buttonUndoSeconds", "buttonSurfaces", "buttonSize"];
  const storageKeys = keys.flatMap(key => [key, `${key}UpdatedAt`]);
  const storageData: { local: Record<string, unknown>; sync: Record<string, unknown> } = { local: {}, sync: {} };
  let ready = false;

  const applyCurrentConfig = () => {
    const cfg: Partial<ExtensionSettings> = {};
    for (const key of keys) {
      const local = storageData.local;
      const sync = storageData.sync;
      const localTime = Number(local[`${key}UpdatedAt`]) || 0;
      const syncTime = Number(sync[`${key}UpdatedAt`]) || 0;
      (cfg as Record<string, unknown>)[key] = local[key] !== undefined && (sync[key] === undefined || localTime >= syncTime)
        ? local[key] : sync[key];
    }
    applyStorageConfig(cfg);
  };

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" && area !== "sync") return;
    let changed = false;
    for (const key of storageKeys) {
      if (!(key in changes)) continue;
      storageData[area][key] = changes[key].newValue;
      changed = true;
    }
    if (ready && changed) applyCurrentConfig();
  });

  for (const area of ["local", "sync"] as const) {
    try {
      const data = await chrome.storage[area].get(storageKeys);
      storageData[area] = { ...data, ...storageData[area] };
    } catch {}
  }
  ready = true;
  applyCurrentConfig();
}

function handleButtonKeyDown(e: KeyboardEvent) {
  if (e.repeat || e.isComposing) return;
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    (e.currentTarget as HTMLElement).click();
  }
}

function decorateButtonAccessibility(button: HTMLElement) {
  const defaultTitle = button.dataset.defaultTitle || WL_TEXT.defaultTitle;
  button.setAttribute("role", "button");
  button.setAttribute("aria-label", defaultTitle);
  button.setAttribute("tabindex", "0");
  button.addEventListener("keydown", handleButtonKeyDown);
}

/* Create main player watch later button */
const saveTo = document.createElement("div");
saveTo.id = "saveToPlaylist";
saveTo.className = "saveToWatchLater";
injectButtonIcons(saveTo);
const initialDefaultTitle = getDefaultButtonTitle();
saveTo.dataset.defaultTitle = initialDefaultTitle;
saveTo.title = initialDefaultTitle;
decorateButtonAccessibility(saveTo);

interface UndoState {
  timerId: ReturnType<typeof setTimeout>;
  videoId: string | null;
}

interface PendingOperation {
  videoId: string;
}

interface PendingRequest {
  resolve: (value: boolean) => void;
  timer: ReturnType<typeof setTimeout>;
}

const buttonUndoState = new WeakMap<HTMLElement, UndoState>();
const buttonErrorState = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

function isWatchPage(): boolean {
  return location.pathname === "/watch" && Boolean(new URLSearchParams(location.search).get("v"));
}

function isShortsPage(): boolean {
  return location.pathname.startsWith("/shorts");
}

function resolveCurrentVideoId(): string | null {
  if (isWatchPage()) {
    return new URLSearchParams(location.search).get("v");
  }
  if (isShortsPage()) {
    const parts = location.pathname.split("/").filter(Boolean);
    if (parts[0] === "shorts" && parts[1]) return parts[1];

    const activeShortsLink = document.querySelector<HTMLAnchorElement>(
      'ytd-reel-video-renderer[is-active] a[href*="/shorts/"], ytd-reel-video-renderer a[href*="/shorts/"]'
    );
    if (activeShortsLink?.href) {
      try {
        const activeParts = new URL(activeShortsLink.href, location.origin).pathname.split("/").filter(Boolean);
        if (activeParts[0] === "shorts" && activeParts[1]) return activeParts[1];
      } catch {}
    }
  }
  return null;
}

const pendingRequests = new Map<string, PendingRequest>();
const buttonPendingState = new WeakMap<HTMLElement, PendingOperation>();
const pendingVideos = new Set<string>();
const actionStatus = document.createElement("span");
actionStatus.className = "wl-action-status";
actionStatus.setAttribute("role", "status");
actionStatus.setAttribute("aria-live", "polite");
document.body.append(actionStatus);

document.addEventListener("wl-playlist-response", (event) => {
  let response: CrossRealmResponse;
  try {
    response = JSON.parse((event as CustomEvent<string>).detail);
  } catch {
    return;
  }
  const pending = pendingRequests.get(response?.requestId);
  if (!pending) return;
  clearTimeout(pending.timer);
  pendingRequests.delete(response.requestId);
  pending.resolve(response.ok === true);
});

function sendWatchLaterAction(action: CrossRealmAction, videoId: string): Promise<boolean> {
  const requestId = crypto.randomUUID();
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => {
      pendingRequests.delete(requestId);
      resolve(false);
    }, 13000);
    pendingRequests.set(requestId, { resolve, timer });
    const request: CrossRealmRequest = { requestId, action, videoId };
    document.dispatchEvent(new CustomEvent("wl-playlist-request", {
      detail: JSON.stringify(request)
    }));
  });
}

function restoreButtonTitle(button: HTMLElement) {
  const title = buttonPendingState.has(button) ? WL_TEXT.pending
    : buttonUndoState.get(button)?.videoId ? WL_TEXT.deleteTitle
    : button.dataset.defaultTitle || getDefaultButtonTitle();
  button.title = title;
  button.setAttribute("aria-label", title);
}

function flashButtonErrorState(button: HTMLElement) {
  const existingTimer = buttonErrorState.get(button);
  if (existingTimer) clearTimeout(existingTimer);

  button.classList.remove(WL_ERROR_CLASS);
  void button.offsetWidth;
  button.classList.add(WL_ERROR_CLASS);
  button.title = WL_TEXT.error;
  button.setAttribute("aria-label", WL_TEXT.error);
  actionStatus.textContent = WL_TEXT.error;

  const timerId = setTimeout(() => {
    button.classList.remove(WL_ERROR_CLASS);
    buttonErrorState.delete(button);
    restoreButtonTitle(button);
  }, WL_ERROR_FLASH_MS);

  buttonErrorState.set(button, timerId);
}

function clearButtonUndoState(button: HTMLElement) {
  const undoState = buttonUndoState.get(button);
  if (undoState?.timerId) clearTimeout(undoState.timerId);

  buttonUndoState.delete(button);
  button.classList.remove(WL_ADDED_CLASS, WL_UNDO_ACTIVE_CLASS);
  restoreButtonTitle(button);
}

function setButtonUndoState(button: HTMLElement, videoId: string | null) {
  clearButtonUndoState(button);

  if (currentUndoSeconds <= 0) {
    // Instant save without undo window: flash success icon for 800ms
    button.classList.add(WL_ADDED_CLASS);
    const timerId = setTimeout(() => {
      button.classList.remove(WL_ADDED_CLASS);
      buttonUndoState.delete(button);
    }, 800);
    buttonUndoState.set(button, { timerId, videoId: null });
    return;
  }

  const undoWindowMs = currentUndoSeconds * 1000;
  button.classList.add(WL_ADDED_CLASS, WL_UNDO_ACTIVE_CLASS);
  button.style.setProperty("--wl-undo-ms", `${undoWindowMs}ms`);
  button.title = WL_TEXT.deleteTitle;
  button.setAttribute("aria-label", WL_TEXT.deleteTitle);

  const timerId = setTimeout(() => {
    const state = buttonUndoState.get(button);
    if (state?.videoId === videoId) clearButtonUndoState(button);
  }, undoWindowMs);

  buttonUndoState.set(button, { timerId, videoId });
}

async function handleWatchLaterToggle(button: HTMLElement, explicitVideoId: string | null = null) {
  const videoId = explicitVideoId || resolveCurrentVideoId();
  if (!videoId) {
    flashButtonErrorState(button);
    return;
  }
  if (buttonPendingState.has(button) || pendingVideos.has(videoId)) return;

  const undoState = buttonUndoState.get(button);
  const action: CrossRealmAction = undoState?.videoId === videoId ? "remove" : "add";
  const operation: PendingOperation = { videoId };
  buttonPendingState.set(button, operation);
  pendingVideos.add(videoId);
  clearTimeout(buttonErrorState.get(button));
  buttonErrorState.delete(button);
  button.classList.remove(WL_ERROR_CLASS);
  button.classList.add("is-pending");
  button.setAttribute("aria-busy", "true");
  restoreButtonTitle(button);
  actionStatus.textContent = WL_TEXT.pending;

  const ok = await sendWatchLaterAction(action, videoId);
  pendingVideos.delete(videoId);
  if (buttonPendingState.get(button) !== operation) return;
  buttonPendingState.delete(button);
  button.classList.remove("is-pending");
  button.removeAttribute("aria-busy");
  restoreButtonTitle(button);

  const currentVideoId = button === saveTo ? resolveCurrentVideoId() : getVideoIdFromCard(button);
  if (!button.isConnected || currentVideoId !== videoId) return;
  if (!ok) {
    flashButtonErrorState(button);
    return;
  }
  if (action === "remove") clearButtonUndoState(button);
  else setButtonUndoState(button, videoId);
  actionStatus.textContent = action === "add" ? WL_TEXT.saved : WL_TEXT.removed;
}

saveTo.addEventListener("click", () => handleWatchLaterToggle(saveTo));

function getShortsMount(): Element | null {
  const shorts = document.querySelector("ytd-shorts:not([hidden])");
  if (!shorts) return null;
  const active = shorts.querySelector("ytd-reel-video-renderer[is-active]:not([hidden])");
  if (active) return active.querySelector(SHORTS_MOUNT_SELECTORS);

  const standalone = [...shorts.querySelectorAll("reel-action-bar-view-model")].find(element =>
    !element.closest("ytd-reel-video-renderer, [hidden], [aria-hidden='true']"));
  if (standalone) return standalone;

  const visibleReels = [...shorts.querySelectorAll("ytd-reel-video-renderer")].filter(element =>
    !element.closest("[hidden], [aria-hidden='true']"));
  return visibleReels.length === 1 ? visibleReels[0].querySelector(SHORTS_MOUNT_SELECTORS) : null;
}

function mountWatchButton() {
  if (!isWatchPage() && !isShortsPage()) {
    if (saveTo.parentElement) saveTo.remove();
    return;
  }

  if (isWatchPage() && !currentSurfaces.watch) {
    if (saveTo.parentElement) saveTo.remove();
    return;
  }

  if (isShortsPage() && !currentSurfaces.shorts) {
    if (saveTo.parentElement) saveTo.remove();
    return;
  }

  const isShorts = isShortsPage();
  const container = isShorts ? getShortsMount() : document.querySelector(WATCH_MOUNT_SELECTORS);

  if (!container) {
    if (saveTo.parentElement) saveTo.remove();
    return;
  }

  saveTo.classList.toggle("shortsPage", isShorts);
  if (saveTo.parentElement !== container) {
    container.append(saveTo);
  }

  if (isShorts) {
    const currentVideoId = resolveCurrentVideoId();
    const currentUndo = buttonUndoState.get(saveTo);
    if (currentUndo && currentUndo.videoId !== currentVideoId) {
      clearButtonUndoState(saveTo);
    }
  }
}

// P2: single persistent observer — never recreated, only re-targeted when needed
let watchObserverTarget: Element | null = null;
const watchObserver = new MutationObserver(() => {
  if (!isWatchPage() && !isShortsPage()) return;
  mountWatchButton();
});

function startWatchObserver() {
  if (!isWatchPage() && !isShortsPage()) return;

  const target = document.querySelector("ytd-app") || document.body;
  if (!target) return;

  // Only re-observe if the target element has changed
  if (target === watchObserverTarget) return;
  if (watchObserverTarget) watchObserver.disconnect();
  watchObserverTarget = target;
  watchObserver.observe(target, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["is-active", "hidden"]
  });
}

/* ===== Card Injection ===== */

function getVideoIdFromCard(elementInsideCard: Element): string | null {
  const renderer = elementInsideCard.closest(CARD_RENDERER_SELECTOR);
  if (!renderer) return null;

  const link = renderer.querySelector<HTMLAnchorElement>(CARD_LINK_SELECTOR);
  if (!link?.href) return null;

  try {
    const url = new URL(link.href, location.origin);
    if (url.searchParams.get("v")) return url.searchParams.get("v");
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "shorts" && parts[1]) return parts[1];
  } catch {}

  return null;
}

function getStableCardMount(contentImageEl: Element) {
  const renderer = contentImageEl.closest(CARD_RENDERER_SELECTOR);
  if (!renderer) return { renderer: null, mount: contentImageEl, isResults: false, isShorts: false };

  const isShorts = Boolean(renderer.closest(SHORTS_SHELF_SELECTOR));
  if (isShorts) {
    const mount = renderer.querySelector("#dismissible") || renderer;
    return { renderer, mount, isResults: false, isShorts: true };
  }

  const isResults = location.pathname === "/results";
  if (isResults) {
    const resultsMenu = renderer.querySelector(
      "ytd-menu-renderer, .yt-lockup-metadata-view-model__menu-button, .ytLockupMetadataViewModelMenuButton"
    );
    return { renderer, mount: resultsMenu, isResults: true, isShorts: false };
  }

  const mount = renderer.querySelector("#dismissible") || renderer;
  return { renderer, mount, isResults: false, isShorts: false };
}

function addWatchLaterToCard(contentImageEl: Element) {
  if (!currentSurfaces.cards) return;
  if (contentImageEl.hasAttribute(CARD_WL_INJECTED)) return;

  const { renderer, mount, isResults, isShorts } = getStableCardMount(contentImageEl);
  if (!mount) return;

  if (renderer?.matches?.(AD_SELECTORS) || renderer?.querySelector?.(AD_SELECTORS)) {
    contentImageEl.setAttribute(CARD_WL_INJECTED, "1");
    return;
  }

  if (mount.querySelector(":scope > .saveToWatchLater")) {
    contentImageEl.setAttribute(CARD_WL_INJECTED, "1");
    return;
  }

  const videoId = getVideoIdFromCard(contentImageEl);
  if (!videoId) return;

  contentImageEl.setAttribute(CARD_WL_INJECTED, "1");
  mount.setAttribute(CARD_WL_INJECTED, "1");

  const locationClass = isResults ? "results" : (isShorts ? "shortsHomePage" : "home");
  const btn = document.createElement("div");
  btn.dataset.videoId = videoId;
  btn.className = `saveToWatchLater ${locationClass}`;
  injectButtonIcons(btn);
  const defaultTitle = getDefaultButtonTitle();
  btn.dataset.defaultTitle = defaultTitle;
  btn.title = defaultTitle;
  decorateButtonAccessibility(btn);

  if (!isResults) {
    // Use class instead of getComputedStyle (P4: avoid forced reflow in a loop)
    mount.classList.add("wl-mount-relative");
  }

  if (isResults) {
    mount.prepend(btn);
  } else {
    mount.appendChild(btn);
  }
}

document.addEventListener("click", (e) => {
  const btn = (e.target as Element).closest(".saveToWatchLater:not(#saveToPlaylist)");
  if (!btn) return;

  e.stopPropagation();
  e.preventDefault();

  const videoId = getVideoIdFromCard(btn);
  if (videoId) {
    handleWatchLaterToggle(btn as HTMLElement, videoId);
  } else {
    flashButtonErrorState(btn as HTMLElement);
  }
}, true);

let isInjecting = false;

async function injectIntoAllCards() {
  if (!currentSurfaces.cards) return;
  if (isInjecting) return;
  isInjecting = true;
  try {
    const els = [...document.querySelectorAll(CARD_IMAGE_NOT_INJECTED_SELECTOR)];
    if (!els.length) return;
    const BATCH = 8;
    for (let i = 0; i < els.length; i += BATCH) {
      els.slice(i, i + BATCH).forEach(addWatchLaterToCard);
      if (i + BATCH < els.length) {
        await ((globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler?.yield?.() ??
               new Promise(r => setTimeout(r, 0)));
      }
    }
  } finally {
    isInjecting = false;
  }
}

let cardObserver: MutationObserver | null = null;
let cardInjectTimer: ReturnType<typeof setTimeout> | null = null;

function clearButtonTimers(btn: HTMLElement) {
  buttonPendingState.delete(btn);
  btn.classList.remove("is-pending", WL_ERROR_CLASS);
  btn.removeAttribute("aria-busy");
  clearTimeout(buttonErrorState.get(btn));
  buttonErrorState.delete(btn);
  clearButtonUndoState(btn);
}

function cleanupRemovedButtons(mutations: MutationRecord[]): boolean {
  let needsInjection = false;
  for (const m of mutations) {
    let removedButtons = false;
    for (const node of m.removedNodes) {
      if (node.nodeType !== Node.ELEMENT_NODE || node.isConnected) continue;
      const el = node as Element;
      const buttons: HTMLElement[] = el.matches(".saveToWatchLater")
        ? [el as HTMLElement] : [...el.querySelectorAll<HTMLElement>(".saveToWatchLater")];
      buttons.forEach(clearButtonTimers);
      if (buttons.length) removedButtons = true;
    }
    if (!removedButtons) continue;
    const renderer = (m.target as Element).closest(CARD_RENDERER_SELECTOR);
    if (!renderer?.isConnected) continue;
    renderer.removeAttribute(CARD_WL_INJECTED);
    renderer.querySelectorAll(`[${CARD_WL_INJECTED}]`).forEach(el => {
      el.removeAttribute(CARD_WL_INJECTED);
    });
    needsInjection = true;
  }
  return needsInjection;
}

function refreshCardVideo(button: HTMLElement) {
  const videoId = getVideoIdFromCard(button) || "";
  if (button.dataset.videoId === videoId) return;
  clearButtonTimers(button);
  button.dataset.videoId = videoId;
}

function startCardObserver() {
  if (cardObserver) {
    cleanupRemovedButtons(cardObserver.takeRecords());
    cardObserver.disconnect();
  }

  const target = document.querySelector("ytd-app, #contents, #primary") || document.body || document.documentElement;
  if (!target) return;

  cardObserver = new MutationObserver((mutations) => {
    const needsInjection = cleanupRemovedButtons(mutations);
    const changedCards = new Set<Element>();
    for (const mutation of mutations) {
      const renderer = (mutation.target as Element).closest(CARD_RENDERER_SELECTOR);
      if (renderer) changedCards.add(renderer);
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        const element = node as Element;
        if (element.matches(CARD_RENDERER_SELECTOR)) changedCards.add(element);
        element.querySelectorAll(CARD_RENDERER_SELECTOR).forEach(card => changedCards.add(card));
      }
    }
    changedCards.forEach(renderer => {
      renderer.querySelectorAll<HTMLElement>(".saveToWatchLater").forEach(refreshCardVideo);
    });

    const hasNewElements = mutations.some(m =>
      [...m.addedNodes].some(n => n.nodeType === Node.ELEMENT_NODE)
    );
    const hasLinkChanges = mutations.some(m => m.type === "attributes");
    if (!needsInjection && !hasNewElements && !hasLinkChanges) return;

    if (cardInjectTimer) return;
    cardInjectTimer = setTimeout(() => {
      cardInjectTimer = null;
      injectIntoAllCards();
    }, 200);
  });
  cardObserver.observe(target, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["href"]
  });
}

function handleGlobalKeyDown(e: KeyboardEvent) {
  if (e.repeat || e.isComposing || !currentShortcut || !currentShortcut.key) return;

  const activeEl = document.activeElement as HTMLElement | null;
  const target = e.target as HTMLElement | null;
  const isInputTarget = (el: HTMLElement | null) =>
    el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

  if (isInputTarget(activeEl) || isInputTarget(target)) {
    return;
  }

  const altMatches = Boolean(currentShortcut.alt) === Boolean(e.altKey);
  const ctrlMatches = Boolean(currentShortcut.ctrl) === Boolean(e.ctrlKey);
  const shiftMatches = Boolean(currentShortcut.shift) === Boolean(e.shiftKey);
  const metaMatches = Boolean(currentShortcut.meta) === Boolean(e.metaKey);

  if (!altMatches || !ctrlMatches || !shiftMatches || !metaMatches) {
    return;
  }

  const codeMatches = currentShortcut.code && e.code && currentShortcut.code.toLowerCase() === e.code.toLowerCase();
  const keyMatches = currentShortcut.key && e.key && currentShortcut.key.toLowerCase() === e.key.toLowerCase();

  if (!codeMatches && !keyMatches) {
    return;
  }

  e.preventDefault();
  e.stopPropagation();

  if (isWatchPage()) {
    if (!currentSurfaces.watch) return;
    handleWatchLaterToggle(saveTo);
    return;
  }

  if (isShortsPage()) {
    if (!currentSurfaces.shorts) return;
    handleWatchLaterToggle(saveTo);
    return;
  }

  if (!currentSurfaces.cards) return;

  const hoveredCard = document.querySelector(`:hover:is(${CARD_RENDERER_SELECTOR})`);
  if (hoveredCard) {
    const cardBtn = hoveredCard.querySelector<HTMLElement>(".saveToWatchLater");
    if (cardBtn) {
      const videoId = getVideoIdFromCard(cardBtn);
      if (videoId) {
        handleWatchLaterToggle(cardBtn, videoId);
      } else {
        flashButtonErrorState(cardBtn);
      }
    }
  }
}

window.addEventListener("keydown", handleGlobalKeyDown, true);

function onNavigation() {
  startCardObserver();
  clearButtonTimers(saveTo);
  mountWatchButton();
  startWatchObserver();
  injectIntoAllCards();
}

document.addEventListener("yt-navigate-finish", onNavigation);
window.addEventListener("popstate", onNavigation);

// Initial bootstrap
onNavigation();
loadStorageConfig();
