import { readLimitedJson } from "../../../../lib/read-limited-json";

const service = "https://mapas.ambientebogota.gov.co/server/rest/services/Calidad_auditiva/Mapas_Estrategicos_de_Ruido_de_Bogota_DC__2018_2021/MapServer";
const maxLayerBytes = 16 * 1024;

type Band = { status: "available"; label: string } | { status: "outside" | "unavailable" };

function bandLabel(value: unknown) {
  if (value === "< 35") return "Menos de 35";
  if (value === "80 >") return "Más de 80";
  if (typeof value !== "string") return undefined;
  const range = /^(35|40|45|50|55|60|65|70|75)\.1 a (\d{2})$/.exec(value);
  if (!range || Number(range[1]) + 5 !== Number(range[2])) return undefined;
  return range[1] + ",1–" + range[2];
}

async function findBand(layer: 0 | 1 | 2 | 3, lat: number, lon: number, signal: AbortSignal): Promise<Band> {
  const url = new URL(service + "/" + layer + "/query");
  url.search = new URLSearchParams({
    f: "json", geometry: lon + "," + lat, geometryType: "esriGeometryPoint", inSR: "4326",
    spatialRel: "esriSpatialRelIntersects", outFields: "rango", returnGeometry: "false",
    resultRecordCount: "2",
  }).toString();
  try {
    const response = await fetch(url, { signal, redirect: "error", cache: "no-store" });
    if (!response.ok) return { status: "unavailable" };
    const result = await readLimitedJson(response, maxLayerBytes) as {
      error?: unknown;
      exceededTransferLimit?: unknown;
      features?: unknown;
    };
    if (result.error || result.exceededTransferLimit || !Array.isArray(result.features) || result.features.length > 2) {
      return { status: "unavailable" };
    }
    if (!result.features.length) return { status: "outside" };
    const features: { attributes?: { rango?: unknown } }[] = result.features;
    const labels = new Set(features.map((feature) => bandLabel(feature?.attributes?.rango)));
    const label = labels.size === 1 ? [...labels][0] : undefined;
    return label ? { status: "available", label } : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const schedule = query.get("jornada") ?? "ordinaria";
  if (schedule !== "ordinaria" && schedule !== "dominical") {
    return Response.json({ error: "Selecciona jornada ordinaria o dominical." }, { status: 400 });
  }
  const lat = Number(query.get("lat") ?? NaN);
  const lon = Number(query.get("lon") ?? NaN);
  if (!query.get("lat")?.trim() || !query.get("lon")?.trim() || !Number.isFinite(lat) || !Number.isFinite(lon) ||
      Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return Response.json({ error: "Elige un punto en Bogotá." }, { status: 400 });
  }
  if (lat < 4 || lat > 5 || lon < -75 || lon > -73) {
    return Response.json(
      { day: { status: "outside" }, night: { status: "outside" } },
      { headers: { "Cache-Control": "public, max-age=300, s-maxage=86400" } },
    );
  }
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(5_000)]);
  const [day, night] = await Promise.all([
    findBand(schedule === "dominical" ? 0 : 1, lat, lon, signal),
    findBand(schedule === "dominical" ? 2 : 3, lat, lon, signal),
  ]);
  if (request.signal.aborted) {
    return new Response(null, { status: 499, headers: { "Cache-Control": "no-store" } });
  }
  const cacheControl = day.status === "unavailable" || night.status === "unavailable"
    ? "public, max-age=60, s-maxage=300"
    : "public, max-age=300, s-maxage=86400";
  return Response.json({ day, night }, { headers: { "Cache-Control": cacheControl } });
}
