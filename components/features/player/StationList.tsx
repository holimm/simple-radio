"use client";

import { useEffect, useId, useRef } from "react";
import Section from "@/components/layout/Section";
import EqualizerMark from "@/components/features/player/EqualizerMark";
import { stationArtwork } from "@/lib/stations";
import type { ChannelModel, PlaybackStatus } from "@/models/MainModel";

type StationListProps = {
  stations: ChannelModel[];
  currentUrlPart: string;
  status: PlaybackStatus;
  onSelect: (channel: ChannelModel) => void;
};

const ROW_MARGIN = 6;

// Scrolls only the list itself, so the page behind it never moves.
function revealCurrentRow(list: HTMLElement, behavior: ScrollBehavior) {
  const row = list.querySelector<HTMLElement>('[aria-current="true"]');
  if (!row) return;

  const listBox = list.getBoundingClientRect();
  const rowBox = row.getBoundingClientRect();
  let top = 0;
  if (rowBox.top < listBox.top) top = rowBox.top - listBox.top - ROW_MARGIN;
  if (rowBox.bottom > listBox.bottom) top = rowBox.bottom - listBox.bottom + ROW_MARGIN;
  if (top !== 0) list.scrollBy({ top, behavior });
}

const StationList = ({
  stations,
  currentUrlPart,
  status,
  onSelect,
}: StationListProps) => {
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);

  // Keep the current row in view when the station changes, and again when the
  // list itself changes size (rotation, or the deck above it growing).
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    revealCurrentRow(list, reduce ? "auto" : "smooth");

    // The first callback only reports the starting size; acting on it would
    // cut the smooth scroll above short.
    let sized = false;
    const observer = new ResizeObserver(() => {
      if (sized) revealCurrentRow(list, "auto");
      sized = true;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [currentUrlPart]);

  return (
    <Section className="player-playlist" aria-labelledby={headingId}>
      <div className="playlist-head">
        <h2 id={headingId} className="playlist-title">
          Stations
        </h2>
        <span aria-hidden="true">{stations.length}</span>
      </div>
      <ul ref={listRef} className="playlist-list">
        {stations.map((station) => {
          const current = station.urlPart === currentUrlPart;
          return (
            <li key={station.urlPart}>
              <button
                type="button"
                className="station-row"
                aria-current={current ? "true" : undefined}
                onClick={() => onSelect(station)}
              >
                <span className="station-thumb">
                  <img
                    src={stationArtwork(station.urlPart)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                </span>
                <span className="station-name">{station.channel}</span>
                {current && <EqualizerMark active={status === "playing"} />}
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
};

export default StationList;
