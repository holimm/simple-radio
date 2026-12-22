import type { StationMeta } from "@/models/MainModel";

const PLAYER_STORAGE_KEY = "msr-player";

export type StoredPlayer = {
  urlPart: string | null;
  volume: number;
  rain: number;
  waves: number;
  brightness: number;
  stations: Record<string, StationMeta>;
};

const DEFAULTS: StoredPlayer = {
  urlPart: null,
  volume: 0.5,
  rain: 0,
  waves: 0,
  brightness: 0,
  stations: {},
};

export function parseStationMeta(value: unknown): StationMeta | null {
  if (!value || typeof value !== "object") return null;
  const { author, title, live } = value as Record<string, unknown>;
  if (typeof live !== "boolean") return null;
  return {
    author: typeof author === "string" ? author : "",
    title: typeof title === "string" ? title : "",
    live,
  };
}

function parseLevel(value: unknown, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

function parseStations(value: unknown) {
  const stations: Record<string, StationMeta> = {};
  if (!value || typeof value !== "object") return stations;

  for (const [urlPart, entry] of Object.entries(value)) {
    const meta = parseStationMeta(entry);
    if (meta) stations[urlPart] = meta;
  }
  return stations;
}

export function loadPlayer(): StoredPlayer {
  try {
    const raw = localStorage.getItem(PLAYER_STORAGE_KEY);
    if (!raw) return DEFAULTS;

    const data = JSON.parse(raw) as Record<string, unknown> | null;
    if (!data || typeof data !== "object") return DEFAULTS;

    return {
      urlPart: typeof data.urlPart === "string" ? data.urlPart : null,
      volume: parseLevel(data.volume, DEFAULTS.volume),
      rain: parseLevel(data.rain, DEFAULTS.rain),
      waves: parseLevel(data.waves, DEFAULTS.waves),
      brightness: parseLevel(data.brightness, DEFAULTS.brightness),
      stations: parseStations(data.stations),
    };
  } catch {
    // Storage blocked or the saved value is not JSON: start from defaults.
    return DEFAULTS;
  }
}

export function savePlayer(state: StoredPlayer) {
  try {
    localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures (private mode, quota, etc.)
  }
}
