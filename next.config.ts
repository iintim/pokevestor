import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dynamic currency cookie + search filters; keep classic request rendering.
  cacheComponents: false,
  allowedDevOrigins: ["127.0.0.1"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.cardcorpus.com",
      },
    ],
  },
  async headers() {
    const iconCache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
    return [
      { source: "/favicon.ico", headers: iconCache },
      { source: "/icon.png", headers: iconCache },
      { source: "/icon-48.png", headers: iconCache },
      { source: "/icon-192.png", headers: iconCache },
      { source: "/icon-512.png", headers: iconCache },
      { source: "/apple-icon.png", headers: iconCache },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
