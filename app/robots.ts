import type { MetadataRoute } from "next";
import { siteUrl } from "@/content/site";
import { adminBasePath } from "@/lib/admin/path";

export default function robots(): MetadataRoute.Robots {
  const admin = adminBasePath();
  const disallow = ["/admin", "/memberships/confirmed"];
  if (!disallow.includes(admin)) disallow.push(admin);
  return {
    rules: { userAgent: "*", allow: "/", disallow },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
