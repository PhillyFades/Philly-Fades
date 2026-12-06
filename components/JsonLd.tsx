import { siteUrl } from "@/content/site";
import type { PublicSettings } from "@/lib/cms";
import { businessJsonLd } from "@/lib/seo";

export function JsonLd({ settings }: { settings: PublicSettings }) {
  const data = businessJsonLd({
    url: siteUrl(),
    phone: settings.phone,
    email: settings.email,
    instagramUrl: settings.instagramUrl,
  });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
