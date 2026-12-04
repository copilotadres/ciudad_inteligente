import type { NextConfig } from "next";
import { publicSecurityHeaders } from "./src/lib/security-headers";
import { publicPageCacheControl, publicPagePaths } from "./src/lib/public-cache";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    const publicPageHeaders = publicPagePaths.map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: publicPageCacheControl }],
    }));
    return [
      ...publicPageHeaders,
      {
        source: "/datos/:snapshot(amenities-osm|transport-osm).json",
        headers: [{ key: "Cache-Control", value: publicPageCacheControl }],
      },
      {
        source: "/:path*",
        headers: [...publicSecurityHeaders],
      },
    ];
  },
};

export default nextConfig;
