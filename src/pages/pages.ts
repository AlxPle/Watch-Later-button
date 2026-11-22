import { extApi } from "../shared/browser.js";
import {
  type ExtensionSettings,
  getEffectiveSettings,
  listenSettingsChanges,
  DEFAULT_UNDO_SECONDS
} from "../shared/storage.js";

let currentUndoSeconds = DEFAULT_UNDO_SECONDS;

export function setDemoState(
  demoBtn: HTMLElement,
  isAdded: boolean,
  isUndoActive: boolean = isAdded,
  defaultTitle = "Watch Later",
  deleteTitle = "Delete from Watch Later"
): void {
  demoBtn.classList.toggle("is-added", isAdded);
  demoBtn.classList.toggle("is-undo-active", isUndoActive);
  const label = isUndoActive ? deleteTitle : defaultTitle;
  demoBtn.title = label;
  demoBtn.setAttribute("aria-label", label);
}

export function applyCurrentSettings(settings: Partial<ExtensionSettings>): void {
  const root = document.documentElement;
  root.style.setProperty("--wl-color-default", settings.buttonColor?.rgba || "");
  root.style.setProperty("--wl-color-default-hover", settings.buttonColor?.hoverRgba || "");
  root.style.setProperty("--wl-icon-color", settings.buttonColor?.iconColor || "");
  currentUndoSeconds =
    settings.buttonUndoSeconds === undefined
      ? DEFAULT_UNDO_SECONDS
      : Number(settings.buttonUndoSeconds);
}

export const initPages = async (): Promise<void> => {
  const uiLang = extApi?.i18n?.getUILanguage?.();
  if (uiLang) {
    document.documentElement.lang = uiLang.replace(/_/g, "-");
  }

  const version = extApi?.runtime?.getManifest?.()?.version;
  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (!key) return;
    if (key === "updateVersionMessage" && !version) {
      el.hidden = true;
      return;
    }
    const substitutions = key === "updateVersionMessage" ? [`v${version}`] : undefined;
    const message = extApi?.i18n?.getMessage?.(key, substitutions);
    if (message) el.textContent = message;
  });

  document.querySelectorAll<HTMLElement>(".version-num").forEach((el) => {
    el.textContent = version || "";
  });
  document.querySelectorAll<HTMLElement>(".version-chip, .version-label").forEach((el) => {
    el.hidden = !version;
  });

  const demoBtn = document.getElementById("demo-btn");
  if (demoBtn) {
    const defaultTitle = extApi?.i18n?.getMessage?.("wlButtonDefaultTitle") || "Watch Later";
    const deleteTitle = extApi?.i18n?.getMessage?.("wlButtonDeleteTitle") || "Delete from Watch Later";

    setDemoState(demoBtn, false, false, defaultTitle, deleteTitle);
    let undoTimer: ReturnType<typeof setTimeout> | null = null;
    demoBtn.addEventListener("click", () => {
      if (undoTimer) clearTimeout(undoTimer);
      if (demoBtn.classList.contains("is-undo-active")) {
        setDemoState(demoBtn, false, false, defaultTitle, deleteTitle);
        return;
      }
      const isUndoActive = currentUndoSeconds > 0;
      const durationMs = isUndoActive ? currentUndoSeconds * 1000 : 800;
      demoBtn.style.setProperty("--wl-undo-ms", `${durationMs}ms`);
      setDemoState(demoBtn, true, isUndoActive, defaultTitle, deleteTitle);
      undoTimer = setTimeout(() => {
        setDemoState(demoBtn, false, false, defaultTitle, deleteTitle);
      }, durationMs);
    });
  }

  if (!extApi?.storage) return;

  const targetKeys: (keyof ExtensionSettings)[] = ["buttonColor", "buttonUndoSeconds"];
  listenSettingsChanges(targetKeys, (updatedSettings) => {
    applyCurrentSettings(updatedSettings);
  });

  const initialSettings = await getEffectiveSettings(targetKeys);
  applyCurrentSettings(initialSettings);
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    void initPages();
  });
} else {
  void initPages();
}
