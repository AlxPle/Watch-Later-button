import { extApi } from "./shared/browser.js";
import { getEffectiveSettings } from "./shared/storage.js";

extApi.runtime.onInstalled.addListener(async ({ reason }: chrome.runtime.InstalledDetails) => {
  if (reason === "install") {
    extApi.tabs.create({ url: extApi.runtime.getURL("pages/welcome.html") });
  } else if (reason === "update") {
    try {
      const settings = await getEffectiveSettings(["showUpdateNotification"]);
      if (settings.showUpdateNotification !== false) {
        extApi.tabs.create({ url: extApi.runtime.getURL("pages/update.html") });
      }
    } catch {
      extApi.tabs.create({ url: extApi.runtime.getURL("pages/update.html") });
    }
  }
});

extApi.runtime.onStartup?.addListener(() => {
  // Service worker startup lifecycle handler
});
