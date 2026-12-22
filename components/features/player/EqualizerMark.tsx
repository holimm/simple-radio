"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, registerGSAP } from "@/lib/Gsap";

registerGSAP();

type EqualizerMarkProps = {
  active: boolean;
};

const BAR_SECONDS = [0.42, 0.58, 0.36, 0.5];

// Bars rest at the heights set in CSS; they only move while audio is running.
const EqualizerMark = ({ active }: EqualizerMarkProps) => {
  const rootRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (!active) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".eq-bar").forEach((bar, index) => {
          gsap.fromTo(
            bar,
            { scaleY: 0.25 },
            {
              scaleY: 1,
              duration: BAR_SECONDS[index % BAR_SECONDS.length],
              delay: index * 0.09,
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
            }
          );
        });
      });
    },
    // Revert on change, so pausing drops the bars back to their rest heights.
    { dependencies: [active], scope: rootRef, revertOnUpdate: true }
  );

  return (
    <span ref={rootRef} className="eq-mark" aria-hidden="true">
      <span className="eq-bar" />
      <span className="eq-bar" />
      <span className="eq-bar" />
      <span className="eq-bar" />
    </span>
  );
};

export default EqualizerMark;
