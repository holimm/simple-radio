"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, registerGSAP } from "@/lib/Gsap";
import Section from "@/components/layout/Section";
import IconButton from "@/components/ui/IconButton";
import SliderField from "@/components/ui/SliderField";

registerGSAP();

type AmbienceMixerProps = {
  id: string;
  toggleId: string;
  open: boolean;
  rain: number;
  waves: number;
  brightness: number;
  onRain: (value: number) => void;
  onWaves: (value: number) => void;
  onBrightness: (value: number) => void;
  onClose: () => void;
};

const levelText = (value: number) =>
  value === 0 ? "Off" : `${Math.round(value * 100)}`;

// Inline in the controller bar on roomy screens. On small ones CSS turns it
// into a sheet above the bar that only shows while `open`, driven by the
// toggle in the bar.
const AmbienceMixer = ({
  id,
  toggleId,
  open,
  rain,
  waves,
  brightness,
  onRain,
  onWaves,
  onBrightness,
  onClose,
}: AmbienceMixerProps) => {
  const rootRef = useRef<HTMLElement>(null);

  const close = () => {
    onClose();
    document.getElementById(toggleId)?.focus();
  };

  useGSAP(
    () => {
      if (!open) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          rootRef.current,
          // Opacity only: a hidden sheet could not take focus as it opens.
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.28,
            ease: "power2.out",
            clearProps: "all",
          }
        );
      });
    },
    { dependencies: [open], scope: rootRef, revertOnUpdate: true }
  );

  // A pointer press elsewhere keeps focus where it landed; Escape hands it
  // back to the toggle.
  const dismiss = useEffectEvent((refocus: boolean) => {
    if (refocus) close();
    else onClose();
  });

  useEffect(() => {
    if (!open) return;

    rootRef.current?.querySelector("input")?.focus({ preventScroll: true });

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (rootRef.current?.contains(target)) return;
      if (document.getElementById(toggleId)?.contains(target)) return;
      dismiss(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss(true);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, toggleId]);

  return (
    <Section
      ref={rootRef}
      id={id}
      className="player-mixer"
      data-open={open}
      aria-label="Ambience mixer"
    >
      <div className="mixer-head">
        <h2 className="mixer-title">Ambience</h2>
        <IconButton
          className="mixer-close"
          src="/image/icon/close.svg"
          alt="Close ambience mixer"
          onClick={close}
        />
      </div>
      <div className="mixer-fields">
        <SliderField
          label="Rain"
          value={Math.round(rain * 100)}
          valueText={levelText(rain)}
          onChange={(next) => onRain(next / 100)}
        />
        <SliderField
          label="Waves"
          value={Math.round(waves * 100)}
          valueText={levelText(waves)}
          onChange={(next) => onWaves(next / 100)}
        />
        <SliderField
          label="Brightness"
          value={Math.round(brightness * 100)}
          valueText={`${Math.round(brightness * 100)}`}
          onChange={(next) => onBrightness(next / 100)}
        />
      </div>
    </Section>
  );
};

export default AmbienceMixer;
