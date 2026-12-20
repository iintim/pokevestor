import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: "/", lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: "/search", lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: "/methodology", lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: "/about", lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];
}
