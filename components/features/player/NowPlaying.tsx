"use client";

import { forwardRef, useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, registerGSAP } from "@/lib/Gsap";
import Section from "@/components/layout/Section";
import { stationArtwork } from "@/lib/stations";
import type {
  ChannelModel,
  PlaybackProgress,
  PlaybackStatus,
  StationMeta,
} from "@/models/MainModel";

registerGSAP();

type NowPlayingProps = {
  channel: ChannelModel;
  status: PlaybackStatus;
  slow: boolean;
  meta: StationMeta | undefined;
  progress: PlaybackProgress | null;
  onNext: () => void;
  onRetry: () => void;
};

const STATE_LABEL: Record<PlaybackStatus, string> = {
  paused: "Paused",
  loading: "Connecting",
  playing: "Now playing",
  error: "Can't play",
};

function formatClock(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  if (hours === 0) return `${minutes}:${rest}`;
  return `${hours}:${String(minutes).padStart(2, "0")}:${rest}`;
}

const NowPlaying = forwardRef<HTMLDivElement, NowPlayingProps>(
  ({ channel, status, slow, meta, progress, onNext, onRetry }, bodyRef) => {
    const rootRef = useRef<HTMLElement>(null);
    const live = meta?.live === true;
    const onAir = live && status === "playing";
    const source =
      [meta?.author, meta?.title].filter(Boolean).join(" · ") || "YouTube stream";
    // Live streams report a duration too, so only a known non-live source
    // gets a progress line.
    const timed =
      meta?.live === false && progress !== null && progress.duration > 0
        ? progress
        : null;

    useGSAP(
      () => {
        if (!onAir) return;

        const mm = gsap.matchMedia();

        mm.add("(prefers-reduced-motion: no-preference)", () => {
          gsap.fromTo(
            ".live-dot",
            { opacity: 1 },
            { opacity: 0.25, duration: 0.9, ease: "sine.inOut", repeat: -1, yoyo: true }
          );
        });
      },
      { dependencies: [onAir], scope: rootRef, revertOnUpdate: true }
    );

    return (
      <Section
        ref={rootRef}
        className="now-playing"
        aria-label="Now playing"
        aria-busy={status === "loading"}
      >
        <div ref={bodyRef} className="now-body">
          <div className="now-art">
            <img src={stationArtwork(channel.urlPart)} alt="" decoding="async" />
          </div>
          <div className="now-text">
            <p className="now-eyebrow">
              {live && (
                <span className="live-badge">
                  <span className="live-dot" aria-hidden="true" />
                  Live
                </span>
              )}
              <span>{STATE_LABEL[status]}</span>
            </p>
            <h2 className="now-title">{channel.channel}</h2>
            {status === "error" ? (
              <div className="now-error" role="alert">
                <p className="now-error-text">
                  <img src="/image/icon/alert.svg" alt="" />
                  This station failed to load.
                </p>
                <div className="now-error-actions">
                  <button
                    type="button"
                    className="now-error-action now-error-action-primary"
                    onClick={onNext}
                  >
                    Next station
                  </button>
                  <button type="button" className="now-error-action" onClick={onRetry}>
                    Retry
                  </button>
                </div>
              </div>
            ) : (
              <p className="now-sub">
                {status === "loading" && slow
                  ? "Still connecting. If nothing happens, try the next station."
                  : source}
              </p>
            )}
            {timed && (
              <div className="now-progress">
                <span>{formatClock(timed.current)}</span>
                <div
                  className="now-progress-track"
                  role="progressbar"
                  aria-label="Elapsed time"
                  aria-valuemin={0}
                  aria-valuemax={Math.floor(timed.duration)}
                  aria-valuenow={Math.min(timed.current, Math.floor(timed.duration))}
                  aria-valuetext={`${formatClock(timed.current)} of ${formatClock(timed.duration)}`}
                >
                  <div
                    className="now-progress-fill"
                    style={{
                      transform: `scaleX(${Math.min(1, timed.current / timed.duration)})`,
                    }}
                  />
                </div>
                <span>{formatClock(timed.duration)}</span>
              </div>
            )}
          </div>
          <a
            className="player-icon-link now-link"
            href={channel.url}
            target="_blank"
            rel="noreferrer"
            aria-label="Open this station on YouTube"
          >
            <img src="/image/icon/youtube.svg" alt="" />
          </a>
        </div>
        {/* The error block is an alert of its own, so this stays quiet then. */}
        <p className="sr-only" role="status">
          {status === "error" ? "" : `${STATE_LABEL[status]}: ${channel.channel}`}
        </p>
      </Section>
    );
  }
);

NowPlaying.displayName = "NowPlaying";

export default NowPlaying;
