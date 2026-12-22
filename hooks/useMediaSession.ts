"use client";

import { useEffect, useEffectEvent } from "react";

type MediaSessionOptions = {
  title: string;
  artist: string;
  artwork: string;
  playing: boolean;
  onPlay: () => void;
  onPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
};

const supported = () =>
  typeof navigator !== "undefined" &&
  "mediaSession" in navigator &&
  typeof MediaMetadata !== "undefined";

export default function useMediaSession({
  title,
  artist,
  artwork,
  playing,
  onPlay,
  onPause,
  onPrevious,
  onNext,
}: MediaSessionOptions) {
  const handle = useEffectEvent((action: MediaSessionAction) => {
    if (action === "play") onPlay();
    if (action === "pause" || action === "stop") onPause();
    if (action === "previoustrack") onPrevious();
    if (action === "nexttrack") onNext();
  });

  useEffect(() => {
    if (!supported()) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist,
      album: "Simple Radio",
      artwork: [{ src: artwork, sizes: "480x360", type: "image/jpeg" }],
    });
  }, [title, artist, artwork]);

  useEffect(() => {
    if (!supported()) return;
    navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [playing]);

  useEffect(() => {
    if (!supported()) return;

    const actions: MediaSessionAction[] = [
      "play",
      "pause",
      "stop",
      "previoustrack",
      "nexttrack",
    ];
    const registered: MediaSessionAction[] = [];

    for (const action of actions) {
      try {
        navigator.mediaSession.setActionHandler(action, () => handle(action));
        registered.push(action);
      } catch {
        // This browser does not offer the action; the rest still work.
      }
    }

    return () => {
      for (const action of registered) {
        navigator.mediaSession.setActionHandler(action, null);
      }
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = "none";
    };
  }, []);
}
