"use client";

import { forwardRef, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, registerGSAP } from "@/lib/Gsap";
import { loadPlayer } from "@/lib/playerStorage";
import { stationArtwork, stationFor } from "@/lib/stations";
import useHydrated from "@/hooks/useHydrated";

registerGSAP();

type HomeBackdropProps = {
  // Sound on: the equalizer moves like something is playing.
  lively: boolean;
};

const BAR_COUNT = 40;

// A fixed skyline for the bars to rest on, so server and client agree and a
// reduced-motion visitor still sees an equalizer rather than a flat line.
const REST_HEIGHTS = Array.from({ length: BAR_COUNT }, (_, index) =>
  (0.1 + 0.42 * Math.abs(Math.sin(index * 1.7) * Math.cos(index * 0.45))).toFixed(3)
);

const CALM = { low: 0.05, high: 0.3, fastest: 1.5, slowest: 2.6 };
const LIVELY = { low: 0.15, high: 1, fastest: 0.45, slowest: 1.1 };

// The home page's backdrop: the blurred artwork of the station the player will
// open on, warm light drifting over it, and an equalizer along the bottom. The
// player opens on the same blurred artwork, which is what lets "Start
// listening" move between the pages without cutting to black.
const HomeBackdrop = forwardRef<HTMLDivElement, HomeBackdropProps>(
  ({ lively }, ref) => {
    const scopeRef = useRef<HTMLDivElement>(null);
    const hydrated = useHydrated();

    useGSAP(
      () => {
        const mm = gsap.matchMedia();

        mm.add("(prefers-reduced-motion: no-preference)", () => {
          gsap.to(".home-drift", {
            scale: 1.08,
            xPercent: 1.2,
            yPercent: -1.2,
            duration: 16,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
          });

          gsap.utils.toArray<HTMLElement>(".home-glow").forEach((glow) => {
            gsap.to(glow, {
              xPercent: () => gsap.utils.random(-14, 14),
              yPercent: () => gsap.utils.random(-12, 12),
              scale: () => gsap.utils.random(0.85, 1.2),
              duration: () => gsap.utils.random(8, 13),
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
              repeatRefresh: true,
            });
          });
        });
      },
      { scope: scopeRef }
    );

    useGSAP(
      () => {
        const mm = gsap.matchMedia();
        const range = lively ? LIVELY : CALM;

        mm.add("(prefers-reduced-motion: no-preference)", () => {
          gsap.utils.toArray<HTMLElement>(".home-eq-bar").forEach((bar, index) => {
            gsap.to(bar, {
              scaleY: () => gsap.utils.random(range.low, range.high),
              duration: () => gsap.utils.random(range.fastest, range.slowest),
              delay: index * 0.015,
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
              repeatRefresh: true,
            });
          });
        });
      },
      { dependencies: [lively], scope: scopeRef, revertOnUpdate: true }
    );

    return (
      <div ref={scopeRef} aria-hidden="true">
        <div ref={ref} className="home-backdrop">
          <div className="home-drift">{hydrated && <BackdropPoster />}</div>
          <div className="home-glow home-glow-ember" />
          <div className="home-glow home-glow-rose" />
          <div className="home-glow home-glow-teal" />
          <div className="home-dim" />
          <div className="home-scrim" />
          <div className="home-eq">
            {REST_HEIGHTS.map((rest, index) => (
              <span
                key={index}
                className="home-eq-bar"
                style={{ "--rest": rest } as React.CSSProperties}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }
);

HomeBackdrop.displayName = "HomeBackdrop";

// Client-only: which station it shows comes from localStorage.
const BackdropPoster = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [station] = useState(() => stationFor(loadPlayer().urlPart));

  useGSAP(
    () => {
      const image = imageRef.current;
      if (!image) return;

      const mm = gsap.matchMedia();
      // The image may already be in the cache, in which case "load" has fired.
      const whenLoaded = (show: () => void) => {
        if (image.complete && image.naturalWidth > 0) show();
        else image.addEventListener("load", show, { once: true });
        return () => image.removeEventListener("load", show);
      };

      mm.add("(prefers-reduced-motion: reduce)", () =>
        whenLoaded(() => gsap.set(rootRef.current, { autoAlpha: 1 }))
      );

      mm.add("(prefers-reduced-motion: no-preference)", () =>
        whenLoaded(() =>
          gsap.to(rootRef.current, { autoAlpha: 1, duration: 1.2, ease: "power1.out" })
        )
      );
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} className="home-poster">
      <img ref={imageRef} src={stationArtwork(station.urlPart)} alt="" />
    </div>
  );
};

export default HomeBackdrop;
