"use client";

import { useEffect, useEffectEvent } from "react";

type PlayerShortcuts = {
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onVolumeStep: (direction: -1 | 1) => void;
  onToggleMute: () => void;
};

// Fields that use these keys themselves: typing, and sliders stepping by arrow.
function ownsKeys(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target.matches("input, textarea, select")) return true;
  return target.getAttribute("role") === "slider";
}

// Space on a focused button or link must keep activating that control.
function activatesOnSpace(target: EventTarget | null) {
  return target instanceof HTMLElement && target.matches("button, a[href], summary");
}

export default function usePlayerShortcuts(shortcuts: PlayerShortcuts) {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (ownsKeys(event.target)) return;

    switch (event.code) {
      case "Space":
        if (activatesOnSpace(event.target)) return;
        event.preventDefault();
        if (!event.repeat) shortcuts.onTogglePlay();
        return;
      case "ArrowLeft":
        event.preventDefault();
        if (!event.repeat) shortcuts.onPrevious();
        return;
      case "ArrowRight":
        event.preventDefault();
        if (!event.repeat) shortcuts.onNext();
        return;
      case "ArrowUp":
        event.preventDefault();
        shortcuts.onVolumeStep(1);
        return;
      case "ArrowDown":
        event.preventDefault();
        shortcuts.onVolumeStep(-1);
        return;
      case "KeyM":
        if (!event.repeat) shortcuts.onToggleMute();
        return;
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
