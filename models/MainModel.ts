export interface BackgroundPlayerModel {
  label: string;
  url: string;
}

export interface ChannelModel {
  channel: string;
  urlPart: string;
  url: string;
}

// What YouTube reports about a station once it has played.
export interface StationMeta {
  author: string;
  title: string;
  live: boolean;
}

export type PlaybackStatus = "paused" | "loading" | "playing" | "error";

export interface PlaybackProgress {
  current: number;
  duration: number;
}
