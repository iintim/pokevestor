import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dynamic currency cookie + search filters; keep classic request rendering.
  cacheComponents: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.cardcorpus.com",
      },
    ],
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
