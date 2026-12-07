"use client";

import { CircleMarker, MapContainer, Popup, ZoomControl } from "react-leaflet";
import { OpenStreetMapTiles } from "@/components/map/open-street-map-tiles";
import { ProximityPoint } from "@/components/map/proximity-point";
import type { MapPoint } from "@/config/transport";

export type CityStation = { id: number; name: string; address: string; lat: number; lon: number; works: boolean };

export default function CityMap({ center, stations, point, picking, onPick }: {
  center: readonly [number, number];
  stations?: CityStation[];
  point: MapPoint | undefined;
  picking: boolean;
  onPick: (point: MapPoint, source: "map" | "center") => void;
}) {
  return (
    <MapContainer center={[...center]} zoom={12} minZoom={9} scrollWheelZoom={false} zoomControl={false}
      className={picking ? "h-full w-full !cursor-crosshair" : "h-full w-full"}>
      <OpenStreetMapTiles />
      <ZoomControl zoomInTitle="Acercar" zoomOutTitle="Alejar" />
      <ProximityPoint point={point} picking={picking} onPick={onPick} />
      {stations?.map(({ id, name, address, lat, lon, works }) => (
        <CircleMarker key={id} center={[lat, lon]} radius={5} className="city-transit-stop"
          pathOptions={{ color: "#065f46", weight: 2, fillColor: "#fff", fillOpacity: 0.95 }}>
          <Popup>
            <strong>{name}</strong>
            {address && <div>{address}</div>}
            {works && <div>Operativa con obras según el registro.</div>}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
