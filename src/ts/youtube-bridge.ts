import type {
  AddVideoAction,
  CrossRealmRequest,
  CrossRealmResponse,
  RemoveVideoAction,
  YouTubeActionDetail
} from "../shared/protocol.js";

interface YtdAppElement extends HTMLElement {
  dispatchEvent(event: CustomEvent<YouTubeActionDetail>): boolean;
}

(() => {
  document.addEventListener("wl-playlist-request", async (event) => {
    let request: CrossRealmRequest;
    try {
      request = JSON.parse((event as CustomEvent<string>).detail);
    } catch {
      return;
    }
    if (!request || typeof request.requestId !== "string" ||
        !/^[a-f0-9-]{36}$/.test(request.requestId) ||
        !["add", "remove"].includes(request.action) ||
        typeof request.videoId !== "string" || !/^[\w-]{11}$/.test(request.videoId)) return;

    let ok = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const app = document.querySelector<YtdAppElement>("ytd-app");
      if (!app) return;
      const action: AddVideoAction | RemoveVideoAction = request.action === "add"
        ? { action: "ACTION_ADD_VIDEO", addedVideoId: request.videoId }
        : { action: "ACTION_REMOVE_VIDEO_BY_VIDEO_ID", removedVideoId: request.videoId };
      const detail: YouTubeActionDetail = {
        actionName: "yt-service-request",
        returnValue: [],
        args: [
          { data: {} },
          {
            clickTrackingParams: "",
            commandMetadata: { webCommandMetadata: { sendPost: true, apiUrl: "/youtubei/v1/browse/edit_playlist" } },
            playlistEditEndpoint: { playlistId: "WL", actions: [action] }
          }
        ],
        optionalAction: false
      };
      app.dispatchEvent(new CustomEvent("yt-action", { bubbles: true, composed: true, detail }));
      // YouTube returns an ajaxPromise in the page realm, not a dispatch success flag.
      const result = detail.returnValue.find(value => typeof value?.ajaxPromise?.then === "function");
      if (!result) return;
      const response = await Promise.race([
        result.ajaxPromise,
        new Promise<null>(resolve => { timeout = setTimeout(() => resolve(null), 12000); })
      ]);
      ok = response?.data?.status === "STATUS_SUCCEEDED";
    } catch {
      ok = false;
    } finally {
      clearTimeout(timeout);
      const response: CrossRealmResponse = { requestId: request.requestId, ok };
      document.dispatchEvent(new CustomEvent("wl-playlist-response", {
        detail: JSON.stringify(response)
      }));
    }
  });
})();
