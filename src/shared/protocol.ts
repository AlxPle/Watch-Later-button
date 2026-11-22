/**
 * Shared protocol contracts for Watch Later button.
 * Covers YouTube playlistEditEndpoint actions and cross-realm messages
 * exchanged between Isolated World (saveto) and Main World (youtube-bridge).
 */

export const WL_REQUEST_EVENT = "wl-playlist-request";
export const WL_RESPONSE_EVENT = "wl-playlist-response";

export type CrossRealmAction = "add" | "remove";

export interface CrossRealmRequest {
  requestId: string;
  action: CrossRealmAction;
  videoId: string;
}

export interface CrossRealmResponse {
  requestId: string;
  ok: boolean;
}

export interface AddVideoAction {
  action: "ACTION_ADD_VIDEO";
  addedVideoId: string;
}

export interface RemoveVideoAction {
  action: "ACTION_REMOVE_VIDEO_BY_VIDEO_ID";
  removedVideoId: string;
}

export type YouTubePlaylistAction = AddVideoAction | RemoveVideoAction;

export interface YouTubePlaylistEditEndpoint {
  playlistId: "WL";
  actions: YouTubePlaylistAction[];
}

export interface YouTubeServiceCommandMetadata {
  webCommandMetadata: {
    sendPost: boolean;
    apiUrl: string;
  };
}

export interface YouTubeActionDetail {
  actionName: "yt-service-request";
  returnValue: Array<{
    ajaxPromise?: Promise<{
      data?: {
        status?: string;
      };
    }>;
  }>;
  args: [
    { data: Record<string, unknown> },
    {
      clickTrackingParams: string;
      commandMetadata: YouTubeServiceCommandMetadata;
      playlistEditEndpoint: YouTubePlaylistEditEndpoint;
    }
  ];
  optionalAction: boolean;
}
