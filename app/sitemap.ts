import type { MetadataRoute } from "next";
import { siteUrl } from "@/content/site";

const paths = [
  "/",
  "/memberships",
  "/memberships/request",
  "/memberships/terms",
  "/memberships/billing",
  "/events",
  "/services",
  "/book",
  "/about",
  "/gallery",
  "/seniors-homebound",
  "/special-needs-sensory",
  "/veterans-outreach",
  "/unhoused-dignity",
  "/youth-mentorship",
  "/programs",
  "/request",
  "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  // No lastModified: a fixed date went stale with every deploy, and search engines ignore dates they can't trust.
  return paths.map((path) => ({ url: `${base}${path}` }));
}
