import type { ChannelModel } from "@/models/MainModel";
import listRadio from "@/RadioList.json";

export const STATIONS = listRadio as ChannelModel[];

export const DEFAULT_STATION: ChannelModel = STATIONS[0] ?? {
  channel: "Lofi Girl – Relax/Study",
  urlPart: "rFZHOHl-L8A",
  url: "https://www.youtube.com/watch?v=rFZHOHl-L8A",
};

export function stationFor(urlPart: string | null) {
  return STATIONS.find((station) => station.urlPart === urlPart) ?? DEFAULT_STATION;
}

export function stationArtwork(urlPart: string) {
  return `https://i.ytimg.com/vi/${urlPart}/hqdefault.jpg`;
}
