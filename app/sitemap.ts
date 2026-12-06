import type { MetadataRoute } from "next";
import { siteUrl } from "@/content/site";
import { indexablePaths } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return indexablePaths.map((path) => ({ url: path === "/" ? base : `${base}${path}` }));
}
