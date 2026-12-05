import { cityInflation } from "@/data/city-inflation";
import { csvDownload } from "@/lib/csv-download";

export const dynamic = "force-static";

export function GET() {
  const rows = [
    ...cityInflation.cities,
    { name: "Otras áreas urbanas (agrupadas)", annual: cityInflation.otherUrbanAreas },
    { name: "Nacional", annual: cityInflation.national },
  ];
  const lines = ["Área geográfica;Periodo;Variación anual del IPC (%)"];
  for (const { name, annual } of rows) {
    const safeName = name.replaceAll('"', '""');
    const percentage = annual.toFixed(2).replace(".", ",");
    lines.push(`"${safeName}";${cityInflation.period};${percentage}`);
  }

  return csvDownload("ipc-colombia.csv", lines);
}
