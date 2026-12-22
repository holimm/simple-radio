"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, registerGSAP } from "@/lib/Gsap";

registerGSAP();

type TopNavigationProps = {
  onBack: () => void;
};

const TopNavigation = ({ onBack }: TopNavigationProps) => {
  const navRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(navRef.current, { autoAlpha: 1 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          navRef.current,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.8, delay: 0.4, ease: "power1.out" }
        );
      });
    },
    { scope: navRef }
  );

  return (
    <header ref={navRef} className="player-top">
      <button
        type="button"
        className="top-action"
        aria-label="Back to home"
        onClick={onBack}
      >
        <img src="/image/icon/arrow-left.svg" alt="" />
      </button>
      <h1 className="player-wordmark">
        <img src="/image/headphone.svg" alt="" />
        <span>
          Simple <strong>Radio</strong>
        </span>
      </h1>
      <a
        className="top-action top-action-quiet"
        href="https://github.com/holimm/simple-radio"
        target="_blank"
        rel="noreferrer"
        aria-label="GitHub repository"
      >
        <img src="/image/icon/github.svg" alt="" />
      </a>
    </header>
  );
};

export default TopNavigation;
