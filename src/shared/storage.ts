import { extApi } from "./browser.js";

/**
 * Shared Storage schema and contracts.
 */

export interface ButtonColorSettings {
  rgba?: string;
  hoverRgba?: string;
  iconColor?: string;
  hex?: string;
  alpha?: number;
}

export interface ShortcutConfig {
  alt: boolean;
  ctrl: boolean;
  shift: boolean;
  meta: boolean;
  key: string;
  code: string;
  display: string;
}

export interface ButtonSurfacesConfig {
  watch: boolean;
  shorts?: boolean;
  cards?: boolean;
  [key: string]: boolean | undefined;
}

export interface ExtensionSettings {
  buttonColor?: ButtonColorSettings;
  buttonShortcut?: ShortcutConfig;
  buttonUndoSeconds?: number;
  buttonSurfaces?: ButtonSurfacesConfig;
  buttonSize?: number;
  showUpdateNotification?: boolean;
}

export const DEFAULT_UNDO_SECONDS = 10;
export const DEFAULT_SIZE_PX = 40;
export const DEFAULT_SHORTCUT: ShortcutConfig = {
  alt: true,
  ctrl: false,
  shift: false,
  meta: false,
  key: "w",
  code: "KeyW",
  display: "Alt + W"
};
export const DEFAULT_SURFACES: ButtonSurfacesConfig = {
  watch: true,
  shorts: true,
  cards: true
};

export const SETTINGS_KEYS = [
  "buttonColor",
  "showUpdateNotification",
  "buttonShortcut",
  "buttonUndoSeconds",
  "buttonSurfaces",
  "buttonSize"
] as const;

export type SettingsKey = (typeof SETTINGS_KEYS)[number];

export function resolveSettingValue<T>(
  localVal: T | undefined,
  localTime = 0,
  syncVal: T | undefined,
  syncTime = 0
): T | undefined {
  if (localVal !== undefined && (syncVal === undefined || localTime >= syncTime)) {
    return localVal;
  }
  return syncVal;
}

// ---------------------------------------------------------------------------
// Read-only helpers
// ---------------------------------------------------------------------------

export async function getEffectiveSettings<K extends keyof ExtensionSettings = keyof ExtensionSettings>(
  keysToFetch?: K[]
): Promise<Pick<ExtensionSettings, K>> {
  const targetKeys = (keysToFetch ?? SETTINGS_KEYS) as K[];
  const storageQueryKeys = targetKeys.flatMap((k) => [k as string, `${String(k)}UpdatedAt`]);

  let localData: Record<string, unknown> = {};
  let syncData: Record<string, unknown> = {};

  try {
    if (extApi.storage?.local) {
      localData = (await extApi.storage.local.get(storageQueryKeys)) || {};
    }
  } catch {
    // storage.local access error fallback
  }

  try {
    if (extApi.storage?.sync) {
      syncData = (await extApi.storage.sync.get(storageQueryKeys)) || {};
    }
  } catch {
    // storage.sync access error fallback
  }

  const result: Partial<ExtensionSettings> = {};
  for (const key of targetKeys) {
    const localVal = localData[key as string];
    const syncVal = syncData[key as string];
    const localTime = Number(localData[`${String(key)}UpdatedAt`]) || 0;
    const syncTime = Number(syncData[`${String(key)}UpdatedAt`]) || 0;

    const effective = resolveSettingValue(localVal, localTime, syncVal, syncTime);
    if (effective !== undefined) {
      result[key] = effective as ExtensionSettings[K];
    }
  }

  return result as Pick<ExtensionSettings, K>;
}

export function listenSettingsChanges(
  keys: (keyof ExtensionSettings)[],
  callback: (effectiveSettings: Partial<ExtensionSettings>) => void
): () => void {
  const targetKeys = keys;
  const storageKeys = targetKeys.flatMap((k) => [k as string, `${String(k)}UpdatedAt`]);
  const storageData: { local: Record<string, unknown>; sync: Record<string, unknown> } = {
    local: {},
    sync: {}
  };
  let ready = false;

  const recompute = () => {
    const effective: Partial<ExtensionSettings> = {};
    for (const key of targetKeys) {
      const localVal = storageData.local[key as string];
      const syncVal = storageData.sync[key as string];
      const localTime = Number(storageData.local[`${String(key)}UpdatedAt`]) || 0;
      const syncTime = Number(storageData.sync[`${String(key)}UpdatedAt`]) || 0;
      const val = resolveSettingValue(localVal, localTime, syncVal, syncTime);
      if (val !== undefined) {
        (effective as Record<string, unknown>)[key as string] = val;
      }
    }
    callback(effective);
  };

  const listener = (
    changes: { [key: string]: chrome.storage.StorageChange },
    areaName: string
  ) => {
    if (areaName !== "local" && areaName !== "sync") return;
    let changed = false;
    for (const key of storageKeys) {
      if (key in changes) {
        storageData[areaName][key] = changes[key].newValue;
        changed = true;
      }
    }
    if (ready && changed) {
      recompute();
    }
  };

  extApi.storage?.onChanged?.addListener(listener);

  Promise.all([
    extApi.storage?.local?.get(storageKeys).then((d) => Object.assign(storageData.local, d || {})).catch(() => {}),
    extApi.storage?.sync?.get(storageKeys).then((d) => Object.assign(storageData.sync, d || {})).catch(() => {})
  ]).then(() => {
    ready = true;
  });

  return () => {
    extApi.storage?.onChanged?.removeListener(listener);
  };
}

// ---------------------------------------------------------------------------
// Write helpers
// ---------------------------------------------------------------------------

let lastTimestamp = 0;

function nextTimestamp(): number {
  lastTimestamp = Math.max(Date.now(), lastTimestamp + 1);
  return lastTimestamp;
}

export async function saveSettings(
  settings: Partial<ExtensionSettings>,
  immediate = false
): Promise<void> {
  const timestamp = nextTimestamp();
  const payload: Record<string, unknown> = {};

  for (const [key, val] of Object.entries(settings)) {
    if (val !== undefined) {
      payload[key] = val;
      payload[`${key}UpdatedAt`] = timestamp;
    }
  }

  if (Object.keys(payload).length === 0) return;

  try {
    await extApi.storage?.local?.set(payload);
  } catch (err) {
    console.warn("Could not save settings to local storage", err);
  }

  try {
    await extApi.storage?.sync?.set(payload);
  } catch (err) {
    console.warn("Could not save settings to sync storage", err);
  }
}

export async function updateSettings<K extends keyof ExtensionSettings>(
  key: K,
  value: ExtensionSettings[K],
  immediate = false
): Promise<void> {
  return saveSettings({ [key]: value } as Partial<ExtensionSettings>, immediate);
}
