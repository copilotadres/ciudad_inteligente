import { publicPageCacheControl } from "./public-cache";

export function csvDownload(filename: string, lines: readonly string[]) {
  return new Response("\uFEFF" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": publicPageCacheControl,
    },
  });
}
