import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";

export const populationMetadata = "https://www.medellin.gov.co/giscatalogacion/srv/api/records/ec0cb4a3-5774-4eb3-8cd4-d0b4ec1c6682";
export const sourceLicense = "https://creativecommons.org/licenses/by-sa/4.0/";
export const municipalBoundaryViewerUrl = "https://www.arcgis.com/apps/mapviewer/index.html?url=https://www.medellin.gov.co/servidormapas/rest/services/mapas_nacionales/VC_Limite_Politico_Admtivo/MapServer&source=sd";

export const medellinBounds = { west: -75.74, south: 6.12, east: -75.45, north: 6.41 };
export const territoryKinds = {
  barrio: "Barrio",
  comuna: "Comuna",
  corregimiento: "Corregimiento",
  vereda: "Vereda",
};
export type TerritoryKind = keyof typeof territoryKinds;
export interface MapTerritory {
  code: string;
  name: string;
  kind: TerritoryKind;
  sourceName: string;
  sourceUrl: string;
  licenseUrl: string;
  updatedAt: string | null;
  projections?: number[];
}

export type TerritoryCollection = FeatureCollection<Polygon | MultiPolygon, MapTerritory>;

export const populationStartYear = 2018;
export const populationEndYear = 2030;

export function normalizeTerritoryName(value: string) {
  return value.toLocaleLowerCase("es-CO").normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

export function matchesTerritory({ name, code }: { name: string; code: string }, query: string) {
  const search = normalizeTerritoryName(query.trim());
  if (normalizeTerritoryName(name).includes(search) || normalizeTerritoryName(code) === search) return true;
  return /^\d+$/.test(search) && /^\d+$/.test(code) &&
    search.replace(/^0+(?=\d)/, "") === code.replace(/^0+(?=\d)/, "");
}

export function resolvePopulationYear(value: unknown) {
  if (typeof value === "string" && /^\d{4}$/.test(value)) {
    const year = Number(value);
    if (year >= populationStartYear && year <= populationEndYear) return year;
  }
  return Math.min(populationEndYear, Math.max(populationStartYear, new Date().getUTCFullYear()));
}

export function populationProjection(series: number[], year: number) {
  if (!Number.isInteger(year) || year < populationStartYear || year > populationEndYear) return undefined;
  return series[year - populationStartYear];
}
