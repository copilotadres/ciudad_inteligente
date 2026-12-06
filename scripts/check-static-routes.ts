import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { additionalCities } from "../src/config/cities";
import { publicRoutes } from "../src/lib/public-discovery";
import { findMissingStaticRoutes } from "../src/lib/static-routes";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function main() {
  const manifestPath = resolve(process.cwd(), ".next", "prerender-manifest.json");
  const parsed: unknown = JSON.parse(await readFile(manifestPath, "utf8"));
  if (!isRecord(parsed) || !isRecord(parsed.routes)) {
    throw new Error(`El manifiesto de prerenderizado no tiene el formato esperado: ${manifestPath}`);
  }

  const expectedRoutes = [
    ...publicRoutes,
    ...additionalCities.map(({ slug }) => `/ciudades/${slug}`),
    "/api/catalog",
    "/costo-de-vida/ipc.csv",
    "/ruido/municipios.csv",
  ];
  const missingRoutes = findMissingStaticRoutes(parsed.routes, expectedRoutes);
  if (missingRoutes.length > 0) {
    throw new Error(`Estas rutas públicas no se prerenderizaron: ${missingRoutes.join(", ")}`);
  }

  console.log(`Verificadas ${expectedRoutes.length} rutas públicas prerenderizadas.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
