import { cityInflation } from "@/data/city-inflation";
import { publicPageCacheControl } from "@/lib/public-cache";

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

  return new Response("\uFEFF" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ipc-colombia.csv"',
      "Cache-Control": publicPageCacheControl,
    },
  });
}
