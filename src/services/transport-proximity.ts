import distance from "@turf/distance";
import type { MapPoint } from "../config/transport";

export function nearestTransportStops<Stop extends MapPoint & { id: string | number }>(point: MapPoint, stops: readonly Stop[]) {
  const nearest: { stop: Stop; meters: number }[] = [];
  const origin: [number, number] = [point.lon, point.lat];
  for (const stop of stops) {
    const meters = distance(origin, [stop.lon, stop.lat], { units: "meters" });
    const index = nearest.findIndex((candidate) =>
      (meters - candidate.meters || String(stop.id).localeCompare(String(candidate.stop.id))) < 0
    );
    if (index === -1 && nearest.length === 3) continue;
    nearest.splice(index === -1 ? nearest.length : index, 0, { stop, meters });
    if (nearest.length > 3) nearest.pop();
  }
  return nearest;
}

const decimal = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });
const integer = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

export function formatTransportDistance(meters: number) {
  return meters >= 1000 ? decimal.format(meters / 1000) + " km" : integer.format(meters) + " m";
}
