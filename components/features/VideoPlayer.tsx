"use client";

import type { SyntheticEvent } from "react";
import ReactPlayer from "react-player";
import { parseStationMeta } from "@/lib/playerStorage";
import type { StationMeta } from "@/models/MainModel";

type VideoPlayerProps = {
  className: string;
  height: string;
  width: string;
  playing: boolean;
  volume: number;
  muted: boolean;
  urlPart: string;
  onPlaying: (meta: StationMeta | null) => void;
  onBuffering: () => void;
  onPause: () => void;
  onError: () => void;
  onProgress: (current: number, duration: number) => void;
};

// YouTube IFrame API player states.
const ENDED = 0;
const BUFFERING = 3;

type YouTubeElement = HTMLVideoElement & {
  api?: {
    getPlayerState?: () => number;
    getVideoData?: () => Record<string, unknown> | undefined;
  } | null;
};

const elementOf = (event: SyntheticEvent<HTMLVideoElement>) =>
  (event.currentTarget ?? event.target) as YouTubeElement;

const stateOf = (element: YouTubeElement) => {
  try {
    return element.api?.getPlayerState?.();
  } catch {
    return undefined;
  }
};

// getVideoData is not part of the documented IFrame API, so the result is
// validated and a missing or changed shape simply yields no metadata. Data for
// any video other than the one asked for (a switch still in flight) is dropped.
const metaOf = (element: YouTubeElement, urlPart: string) => {
  try {
    const data = element.api?.getVideoData?.();
    if (!data || data.video_id !== urlPart) return null;
    return parseStationMeta({ ...data, live: data.isLive });
  } catch {
    return null;
  }
};

const VideoPlayer = ({
  className,
  height,
  width,
  playing,
  volume,
  muted,
  urlPart,
  onPlaying,
  onBuffering,
  onPause,
  onError,
  onProgress,
}: VideoPlayerProps) => {
  return (
    <ReactPlayer
      className={className}
      src={`https://www.youtube.com/watch?v=${urlPart}`}
      config={{ youtube: { rel: 0 } }}
      height={height}
      width={width}
      controls={false}
      playing={playing}
      loop={true}
      volume={volume}
      muted={muted}
      onPlaying={(event) => onPlaying(metaOf(elementOf(event), urlPart))}
      // The element reports YouTube's buffering state as a loadstart event.
      onLoadStart={(event) => {
        if (stateOf(elementOf(event)) === BUFFERING) onBuffering();
      }}
      // A looping video pauses for a moment when it ends; that is not a stop.
      onPause={(event) => {
        if (stateOf(elementOf(event)) !== ENDED) onPause();
      }}
      onError={onError}
      onTimeUpdate={(event) => {
        const element = elementOf(event);
        onProgress(element.currentTime, element.duration);
      }}
    />
  );
};

export default VideoPlayer;
