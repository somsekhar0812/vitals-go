import type { NextConfig } from "next";

// For Cloudflare the site is plain files; infrastructure/cloudflare handles /api and headers.
const staticSite = process.env.STATIC_SITE === "1";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@vitalsgo/web-ui"],
  devIndicators: false,
  outputFileTracingRoot: process.cwd(),
  ...(staticSite ? { output: "export" as const, distDir: ".next-static" } : {
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "no-referrer" },
      ],
    }];
  },
  async rewrites() {
    const apiOrigin = process.env.VITALSGO_API_ORIGIN ?? "http://127.0.0.1:3001";
    return [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }];
  },
  }),
};

export default nextConfig;
