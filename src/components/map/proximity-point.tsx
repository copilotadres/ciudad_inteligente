"use client";

import { divIcon } from "leaflet";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import type { MapPoint } from "@/config/transport";

const pointIcon = divIcon({
  className: "proximity-point rounded-full border-[3px] border-white bg-stone-900 shadow-md",
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

export function ProximityPoint({ point, picking, onPick }: {
  point: MapPoint | undefined;
  picking: boolean;
  onPick: (point: MapPoint, source: "map" | "center") => void;
}) {
  const map = useMap();
  useMapEvents({
    click(event) {
      const target = event.originalEvent.target;
      if (picking && !(target instanceof Element && target.closest("button, .leaflet-control"))) {
        onPick({ lat: event.latlng.lat, lon: event.latlng.lng }, "map");
      }
    },
  });
  return (
    <>
      {picking && (
        <button type="button"
          className="absolute right-2 top-2 z-[1000] rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-900 shadow"
          onClick={(event) => {
            event.stopPropagation();
            map.invalidateSize({ pan: false });
            const center = map.getCenter();
            onPick({ lat: center.lat, lon: center.lng }, "center");
          }}>
          Usar centro del mapa
        </button>
      )}
      {point && (
        <Marker position={[point.lat, point.lon]} icon={pointIcon} interactive={false} keyboard={false} />
      )}
    </>
  );
}
