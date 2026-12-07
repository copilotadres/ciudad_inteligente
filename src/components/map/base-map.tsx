"use client";

import { geoJSON, type LatLngBoundsExpression } from "leaflet";
import { useEffect } from "react";
import { GeoJSON, MapContainer, ZoomControl, useMap } from "react-leaflet";
import { medellinBounds, type TerritoryCollection } from "@/config/map";

import type { MapPoint, TransportStop } from "@/config/transport";
import { ProximityPoint } from "./proximity-point";
import { TransportLayer } from "./transport-layer";
import { OpenStreetMapTiles } from "./open-street-map-tiles";

type Feature = TerritoryCollection["features"][number];
const bounds: LatLngBoundsExpression = [
  [medellinBounds.south, medellinBounds.west],
  [medellinBounds.north, medellinBounds.east],
];

function FocusTerritory({ selected }: { selected: Feature | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (selected) map.fitBounds(geoJSON(selected).getBounds(), { padding: [30, 30], maxZoom: 16, animate: false });
  }, [map, selected]);
  return null;
}

export default function BaseMap({ data, selected, select, stops, selectedStop, selectStop, proximityPoint, pickingPoint, pickPoint }: {
  data: TerritoryCollection;
  selected: Feature | undefined;
  select: (feature: Feature) => void;
  stops: TransportStop[];
  selectedStop: TransportStop | undefined;
  selectStop: (stop: TransportStop) => void;
  proximityPoint: MapPoint | undefined;
  pickingPoint: boolean;
  pickPoint: (point: MapPoint, source: "map" | "center") => void;
}) {
  return (
    <MapContainer bounds={bounds} minZoom={10} scrollWheelZoom={false} zoomControl={false}
      className={pickingPoint ? "h-full w-full !cursor-crosshair" : "h-full w-full"}>
      <OpenStreetMapTiles />
      <ZoomControl zoomInTitle="Acercar" zoomOutTitle="Alejar" />
      <GeoJSON
        key={data.features.map(({ properties }) => properties.kind + ":" + properties.code).join(",")}
        data={data}
        style={(feature) => {
          const active = feature?.properties.code === selected?.properties.code &&
            feature?.properties.kind === selected?.properties.kind;
          return { color: active ? "#0f172a" : "#146c56", weight: active ? 3 : 2, fillOpacity: active ? 0.42 : 0.15 };
        }}
        eventHandlers={{ click: (event) => {
          const feature = event.propagatedFrom?.feature as Feature | undefined;
          if (feature && !pickingPoint) select(feature);
        } }}
      />
      <FocusTerritory selected={selected} />
      <ProximityPoint point={proximityPoint} picking={pickingPoint} onPick={pickPoint} />
      {stops.length > 0 && <TransportLayer stops={stops} selected={selectedStop} select={(stop) => { if (!pickingPoint) selectStop(stop); }} />}
    </MapContainer>
  );
}
