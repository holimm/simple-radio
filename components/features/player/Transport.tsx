"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, registerGSAP } from "@/lib/Gsap";
import Section from "@/components/layout/Section";
import IconButton from "@/components/ui/IconButton";
import RangeInput from "@/components/ui/RangeInput";
import type { PlaybackStatus } from "@/models/MainModel";

registerGSAP();

type TransportProps = {
  status: PlaybackStatus;
  muted: boolean;
  volume: number;
  mixerId: string;
  mixerToggleId: string;
  mixerOpen: boolean;
  ambienceOn: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onVolume: (value: number) => void;
  onToggleMixer: () => void;
  // The ambience mixer, which sits in the bar and opens from its toggle.
  children: React.ReactNode;
};

const PLAY_LABEL: Record<PlaybackStatus, string> = {
  paused: "Play",
  loading: "Pause",
  playing: "Pause",
  error: "Retry",
};

const Transport = ({
  status,
  muted,
  volume,
  mixerId,
  mixerToggleId,
  mixerOpen,
  ambienceOn,
  onPrevious,
  onNext,
  onTogglePlay,
  onToggleMute,
  onVolume,
  onToggleMixer,
  children,
}: TransportProps) => {
  const rootRef = useRef<HTMLElement>(null);
  const loading = status === "loading";
  const showsPause = status === "playing" || loading;
  const level = Math.round(volume * 100);
  const silent = muted || volume === 0;

  useGSAP(
    () => {
      if (!loading) return;

      const mm = gsap.matchMedia();

      // With reduced motion the ring stays still; the status line says
      // "Connecting" either way.
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to(".transport-spinner", {
          rotation: 360,
          duration: 0.9,
          ease: "none",
          repeat: -1,
        });
      });
    },
    { dependencies: [loading], scope: rootRef, revertOnUpdate: true }
  );

  return (
    <Section ref={rootRef} className="player-bar" aria-label="Playback">
      <div className="transport-cluster">
        <IconButton
          className="transport-step"
          onClick={onPrevious}
          src="/image/icon/prev.svg"
          alt="Previous station"
        />
        <button
          type="button"
          className="transport-play"
          data-icon={showsPause ? "pause" : "play"}
          aria-label={PLAY_LABEL[status]}
          onClick={onTogglePlay}
        >
          <img
            src={showsPause ? "/image/icon/pause.svg" : "/image/icon/play.svg"}
            alt=""
          />
          {loading && <span className="transport-spinner" aria-hidden="true" />}
        </button>
        <IconButton
          className="transport-step"
          onClick={onNext}
          src="/image/icon/next.svg"
          alt="Next station"
        />
      </div>
      <div className="transport-volume" data-muted={muted}>
        <button
          type="button"
          className="player-icon-button volume-toggle"
          data-muted={muted}
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={onToggleMute}
        >
          <img
            src={muted ? "/image/icon/volumeoff.svg" : "/image/icon/volumeon.svg"}
            alt=""
          />
          {muted && <span>Unmute</span>}
        </button>
        <RangeInput
          label="Volume"
          value={level}
          valueText={silent ? "Muted" : `${level}`}
          onChange={(next) => onVolume(next / 100)}
        />
      </div>
      <IconButton
        id={mixerToggleId}
        className="mixer-toggle"
        src="/image/icon/mixer.svg"
        alt="Ambience mixer"
        aria-expanded={mixerOpen}
        aria-controls={mixerId}
        onClick={onToggleMixer}
      >
        {ambienceOn && <span className="mixer-toggle-dot" aria-hidden="true" />}
      </IconButton>
      {children}
    </Section>
  );
};

export default Transport;
