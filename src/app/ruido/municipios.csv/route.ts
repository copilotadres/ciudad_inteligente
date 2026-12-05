import { urbanNoiseExposure } from "@/data/aburra-noise-2022";
import { csvDownload } from "@/lib/csv-download";

export const dynamic = "force-static";

export function GET() {
  const header = "Municipio;Año;Población urbana expuesta de día a más de 65 dB(A) (%);Población urbana expuesta de noche a más de 55 dB(A) (%)";
  const rows = Object.values(urbanNoiseExposure).map(({ name, daytime, nighttime }) =>
    `"${name.replaceAll('"', '""')}";2022;${daytime};${nighttime}`
  );
  return csvDownload("ruido-valle-de-aburra-2022.csv", [header, ...rows]);
}
