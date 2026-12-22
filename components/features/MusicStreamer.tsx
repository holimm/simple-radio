"use client";

import { useEffect, useId, useRef, useState, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { useGSAP } from "@gsap/react";
import { gsap, registerGSAP } from "@/lib/Gsap";
import {
  consumePageTransition,
  markPageTransition,
} from "@/lib/pageTransition";
import { loadPlayer, savePlayer } from "@/lib/playerStorage";
import { STATIONS, stationArtwork, stationFor } from "@/lib/stations";
import Particles from "@/components/ui/Particles";
import VideoPlayer from "@/components/features/VideoPlayer";
import TopNavigation from "@/components/features/TopNav";
import NatureSound from "@/components/features/NatureSound";
import NowPlaying from "@/components/features/player/NowPlaying";
import Transport from "@/components/features/player/Transport";
import AmbienceMixer from "@/components/features/player/AmbienceMixer";
import StationList from "@/components/features/player/StationList";
import type {
  ChannelModel,
  PlaybackProgress,
  PlaybackStatus,
  StationMeta,
} from "@/models/MainModel";
import useHydrated from "@/hooks/useHydrated";
import useMediaSession from "@/hooks/useMediaSession";
import useParticleField from "@/hooks/useParticleField";
import usePlayerShortcuts from "@/hooks/usePlayerShortcuts";

registerGSAP();

const VOLUME_STEP = 0.05;
const SLOW_AFTER_MS = 12000;

// Saved settings live in localStorage, so the player renders on the client
// only: its first render can then start from them without a hydration mismatch.
export default function MusicStreamer() {
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <div className="player-root">
        <div className="player-curtain" />
      </div>
    );
  }

  return <Player />;
}

function Player() {
  const router = useRouter();
  const mixerId = useId();
  const mixerToggleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const uiRef = useRef<HTMLDivElement>(null);
  const musicRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const nowRef = useRef<HTMLDivElement>(null);
  const fromHomeRef = useRef<boolean | null>(null);
  const switchToken = useRef(0);
  const leavingRef = useRef(false);
  // A play we asked for whose "playing" event has not arrived yet.
  const playPending = useRef(false);
  const [saved] = useState(loadPlayer);
  const [channel, setChannel] = useState<ChannelModel>(() =>
    stationFor(saved.urlPart)
  );
  // The station last asked for; `channel` catches up once the crossfade lands.
  const targetRef = useRef(channel);
  const [muted, setMuted] = useState(true);
  // `playing` is what the listener asked for; `started` is whether audio is
  // actually running for the current station, and `revealed` whether it has
  // produced a frame yet.
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [slow, setSlow] = useState(false);
  const [reloads, setReloads] = useState(0);
  const [progress, setProgress] = useState<PlaybackProgress | null>(null);
  const [stationMeta, setStationMeta] = useState(saved.stations);
  const [volume, setVolume] = useState(saved.volume);
  const [rain, setRain] = useState(saved.rain);
  const [waves, setWaves] = useState(saved.waves);
  const [brightness, setBrightness] = useState(saved.brightness);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [particles] = useState<ReactElement>(() => <Particles />);
  const particlesOn = useParticleField();

  const status: PlaybackStatus = failed
    ? "error"
    : !playing
      ? "paused"
      : started
        ? "playing"
        : "loading";
  const meta = stationMeta[channel.urlPart];

  useEffect(() => {
    router.prefetch("/");
  }, [router]);

  useGSAP(
    () => {
      // Read the one-shot handoff flag once, even when effects run twice.
      if (fromHomeRef.current === null) {
        fromHomeRef.current = consumePageTransition("player");
      }
      const fromHome = fromHomeRef.current;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(curtainRef.current, { autoAlpha: 0 });
        gsap.set(uiRef.current, { autoAlpha: 1, y: 0 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Home leaves on this station's blurred poster, which is also the
        // first thing shown here, so there is no black between the two pages.
        if (fromHome) {
          gsap.set(curtainRef.current, { autoAlpha: 0 });
          gsap.fromTo(
            uiRef.current,
            { autoAlpha: 0, y: 18 },
            { autoAlpha: 1, y: 0, duration: 0.7, delay: 0.08, ease: "power2.out" }
          );
          return;
        }

        gsap.set(curtainRef.current, { autoAlpha: 1, yPercent: 0 });
        gsap.set(uiRef.current, { autoAlpha: 0, y: 12 });

        const enter = gsap.timeline({ defaults: { ease: "power2.out" } });
        enter.to(curtainRef.current, { autoAlpha: 0, duration: 0.9, delay: 0.12 }, 0);
        enter.to(uiRef.current, { autoAlpha: 1, y: 0, duration: 0.8 }, 0.28);
      });
    },
    { scope: rootRef }
  );

  // The poster covers YouTube's own idle and loading screens until the station
  // has produced a frame, then fades to the video.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(posterRef.current, { autoAlpha: revealed ? 0 : 1 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (!revealed) {
          gsap.set(posterRef.current, { autoAlpha: 1 });
          return;
        }
        gsap.to(posterRef.current, {
          autoAlpha: 0,
          duration: 0.6,
          ease: "power1.out",
        });
      });
    },
    { dependencies: [revealed], scope: rootRef }
  );

  useEffect(() => {
    const stations: Record<string, StationMeta> = {};
    for (const item of STATIONS) {
      const known = stationMeta[item.urlPart];
      if (known) stations[item.urlPart] = known;
    }
    savePlayer({
      urlPart: channel.urlPart,
      volume,
      rain,
      waves,
      brightness,
      stations,
    });
  }, [channel.urlPart, volume, rain, waves, brightness, stationMeta]);

  useEffect(() => {
    if (status !== "loading") return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [status, channel.urlPart, reloads]);

  const requestPlay = (next: boolean) => {
    playPending.current = next;
    setPlaying(next);
    if (!next) setStarted(false);
  };

  const retry = () => {
    setFailed(false);
    setStarted(false);
    setRevealed(false);
    setReloads((count) => count + 1);
    requestPlay(true);
  };

  const togglePlay = () => {
    if (failed) {
      retry();
      return;
    }
    requestPlay(!playing);
  };

  const selectChannel = (next: ChannelModel) => {
    if (next.urlPart === targetRef.current.urlPart) return;
    targetRef.current = next;

    const token = ++switchToken.current;
    const nodes = [nowRef.current, playing ? musicRef.current : null].filter(
      (node): node is HTMLDivElement => node !== null
    );
    const apply = () => {
      if (switchToken.current !== token) return;
      playPending.current = playing;
      setChannel(next);
      setStarted(false);
      setRevealed(false);
      setFailed(false);
      setProgress(null);
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce || nodes.length === 0) {
      gsap.set(nodes, { opacity: 1 });
      apply();
      return;
    }

    gsap.killTweensOf(nodes);
    gsap.to(nodes, {
      opacity: 0,
      duration: 0.35,
      ease: "power1.inOut",
      onComplete: () => {
        apply();
        if (switchToken.current !== token) return;
        gsap.to(nodes, { opacity: 1, duration: 0.45, ease: "power1.inOut" });
      },
    });
  };

  // Steps from the station last asked for, so quick repeats each move on one.
  const stepChannel = (direction: -1 | 1) => {
    if (STATIONS.length === 0) return;
    const currentIndex = STATIONS.findIndex(
      (item) => item.urlPart === targetRef.current.urlPart
    );
    const index = currentIndex < 0 ? 0 : currentIndex;
    const nextIndex = (index + direction + STATIONS.length) % STATIONS.length;
    selectChannel(STATIONS[nextIndex]);
  };

  const previous = () => stepChannel(-1);
  const next = () => stepChannel(1);

  const toggleMute = () => {
    if (muted) {
      setMuted(false);
      if (volume === 0) setVolume(0.5);
      return;
    }
    setMuted(true);
  };

  const changeVolume = (level: number) => {
    setVolume(level);
    setMuted(level === 0);
  };

  const stepVolume = (direction: -1 | 1) => {
    const stepped = Math.min(1, Math.max(0, volume + direction * VOLUME_STEP));
    const level = Math.round(stepped * 100) / 100;
    setVolume(level);
    // Turning up is a request for sound; turning down never unmutes.
    if (direction === 1 || level === 0) setMuted(level === 0);
  };

  const handlePlaying = (nextMeta: StationMeta | null) => {
    const answersOurPlay = playPending.current;
    playPending.current = false;

    setFailed(false);
    setStarted(true);
    setRevealed(true);
    if (nextMeta) {
      const urlPart = channel.urlPart;
      setStationMeta((known) => {
        const old = known[urlPart];
        const same =
          old !== undefined &&
          old.author === nextMeta.author &&
          old.title === nextMeta.title &&
          old.live === nextMeta.live;
        return same ? known : { ...known, [urlPart]: nextMeta };
      });
    }
    // Playing while we want it paused is either a play of ours that was
    // cancelled before it landed (the player pauses it again on this render),
    // or one started outside our controls, e.g. by a media key. Follow the
    // second kind rather than fight it.
    if (!playing && !answersOurPlay) setPlaying(true);
  };

  const handlePause = () => {
    setStarted(false);
    // Paused outside our controls while audio was running: follow it.
    if (playing && started) requestPlay(false);
  };

  const handleError = () => {
    playPending.current = false;
    setFailed(true);
    setStarted(false);
  };

  const handleProgress = (current: number, duration: number) => {
    // Only a known non-live source shows progress, so nothing else tracks it.
    if (meta?.live !== false) return;
    if (!Number.isFinite(current) || !Number.isFinite(duration)) return;
    const second = Math.floor(current);
    setProgress((known) =>
      known !== null && known.current === second && known.duration === duration
        ? known
        : { current: second, duration }
    );
  };

  usePlayerShortcuts({
    onTogglePlay: togglePlay,
    onPrevious: previous,
    onNext: next,
    onVolumeStep: stepVolume,
    onToggleMute: toggleMute,
  });

  useMediaSession({
    title: channel.channel,
    artist: meta?.author || "Simple Radio",
    artwork: stationArtwork(channel.urlPart),
    playing,
    onPlay: () => requestPlay(true),
    onPause: () => requestPlay(false),
    onPrevious: previous,
    onNext: next,
  });

  const goHome = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
  };

  useGSAP(
    () => {
      if (!leaving || !curtainRef.current) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        markPageTransition("home");
        gsap.set(curtainRef.current, { autoAlpha: 1 });
        router.push("/");
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        markPageTransition("home");
        router.prefetch("/");

        const leave = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          onComplete: () => {
            router.push("/");
          },
        });

        leave.to(
          uiRef.current,
          { autoAlpha: 0, y: -14, duration: 0.4, ease: "power2.in" },
          0
        );
        leave.to(curtainRef.current, { autoAlpha: 1, duration: 0.55 }, 0.12);
      });
    },
    { dependencies: [leaving, router], scope: rootRef }
  );

  return (
    <div ref={rootRef} className="player-root">
      <div ref={curtainRef} className="player-curtain" />
      <div className="player-media" inert>
        <div ref={musicRef} className="player-music">
          <VideoPlayer
            key={reloads}
            className="react-player"
            height="100%"
            width="100%"
            playing={playing}
            volume={volume}
            muted={muted}
            urlPart={channel.urlPart}
            onPlaying={handlePlaying}
            onBuffering={() => setStarted(false)}
            onPause={handlePause}
            onError={handleError}
            onProgress={handleProgress}
          />
          <div ref={posterRef} className="player-poster">
            <img src={stationArtwork(channel.urlPart)} alt="" decoding="sync" />
          </div>
        </div>
        <NatureSound
          volume={rain}
          mute={muted}
          play={rain > 0}
          url="Q48Fry14PDM"
        />
        <NatureSound
          volume={waves}
          mute={muted}
          play={waves > 0}
          url="nZfnoaHqFZw"
        />
      </div>
      <div className="player-brightness" style={{ opacity: brightness }} />
      <div className="player-scrim" />
      {particlesOn && (
        <div
          className="player-particles"
          aria-hidden="true"
          style={{ opacity: playing ? 0 : 1, visibility: playing ? "hidden" : "visible" }}
        >
          {particles}
        </div>
      )}
      <div ref={uiRef} className="player-ui">
        <TopNavigation onBack={goHome} />
        <NowPlaying
          ref={nowRef}
          channel={channel}
          status={status}
          slow={slow}
          meta={meta}
          progress={progress}
          onNext={next}
          onRetry={retry}
        />
        <StationList
          stations={STATIONS}
          currentUrlPart={channel.urlPart}
          status={status}
          onSelect={selectChannel}
        />
        <Transport
          status={status}
          muted={muted}
          volume={volume}
          mixerId={mixerId}
          mixerToggleId={mixerToggleId}
          mixerOpen={mixerOpen}
          ambienceOn={rain > 0 || waves > 0 || brightness > 0}
          onPrevious={previous}
          onNext={next}
          onTogglePlay={togglePlay}
          onToggleMute={toggleMute}
          onVolume={changeVolume}
          onToggleMixer={() => setMixerOpen((open) => !open)}
        >
          <AmbienceMixer
            id={mixerId}
            toggleId={mixerToggleId}
            open={mixerOpen}
            rain={rain}
            waves={waves}
            brightness={brightness}
            onRain={setRain}
            onWaves={setWaves}
            onBrightness={setBrightness}
            onClose={() => setMixerOpen(false)}
          />
        </Transport>
      </div>
    </div>
  );
}
