import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import type { AmenityKind, AmenityPoint, AmenitySnapshot } from "../config/amenities";
import { populationProjection, type TerritoryCollection } from "../config/map";
import { transportSource, type MapPoint, type TransportSnapshot } from "../config/transport";

export type TerritoryFeature = TerritoryCollection["features"][number];

function isInside(point: MapPoint, feature: TerritoryFeature) {
  return booleanPointInPolygon([point.lon, point.lat], feature, { ignoreBoundary: true });
}

export function buildTerritoryPlaces(feature: TerritoryFeature, transport: TransportSnapshot, amenities?: AmenitySnapshot) {
  const byMode = { metro: 0, cable: 0, tram: 0 };
  for (const stop of transport.stops) {
    if (isInside(stop, feature)) {
      byMode[stop.mode]++;
    }
  }
  const amenityGroups: Record<AmenityKind, AmenityPoint[]> = { library: [], park: [] };
  for (const point of amenities?.points ?? []) {
    if (isInside(point, feature)) amenityGroups[point.kind].push(point);
  }
  return {
    amenities: amenities ? {
      byKind: amenityGroups,
      spatialCoverage: "strictly_inside_boundary" as const,
      source: { url: transportSource.copyright, license: amenities.license, timestamp: amenities.sourceTimestamp },
    } : null,
    transport: {
      total: byMode.metro + byMode.cable + byMode.tram,
      byMode,
      spatialCoverage: "strictly_inside_boundary" as const,
      source: { url: transportSource.copyright, license: transport.license, timestamp: transport.sourceTimestamp },
    },
  };
}

export function buildTerritoryPopulation({ properties }: TerritoryFeature, year: number) {
  const { projections, sourceName, sourceUrl, licenseUrl } = properties;
  if (!projections) return null;
  const projected = populationProjection(projections, year);
  if (projected === undefined) return null;

  const previous = populationProjection(projections, year - 1);
  return {
    year,
    projected,
    previousYear: previous === undefined ? null : { year: year - 1, projected: previous },
    source: { name: sourceName, url: sourceUrl, license: licenseUrl },
  };
}

export function buildTerritoryFacts(feature: TerritoryFeature, year: number, transport: TransportSnapshot, amenities?: AmenitySnapshot) {
  const { code, name, kind } = feature.properties;
  return {
    territory: { code, name, kind },
    population: buildTerritoryPopulation(feature, year),
    ...buildTerritoryPlaces(feature, transport, amenities),
  };
}
