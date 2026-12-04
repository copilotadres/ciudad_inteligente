import { readLimitedJson } from "../../lib/read-limited-json";

export const colombiaOverpass = "https://overpass.osm.lat/api/interpreter";
const globalOverpass = "https://maps.mail.ru/osm/tools/overpass/api/interpreter";

export async function downloadOverpass(query: string, maxBytes = 256 * 1024, endpoint = globalOverpass): Promise<unknown> {
  const response = await fetch(endpoint + "?data=" + encodeURIComponent(query), {
    headers: { Accept: "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok || !response.body) throw new Error("Overpass respondió HTTP " + response.status);
  return readLimitedJson(response, maxBytes);
}
