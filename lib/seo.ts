import type { Metadata } from "next";
import { site, van } from "@/content/site";

export const homeDescription =
  "House call haircuts from Mike Webb Jr. in Philadelphia, Montgomery, and Chester Counties. Memberships, sensory-safe visits, and homebound grooming.";

export const indexablePaths = [
  "/",
  "/memberships",
  "/memberships/request",
  "/memberships/terms",
  "/events",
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
] as const;

const shareImage = { url: van.src, width: van.width, height: van.height, alt: van.alt };

export function pageMeta(title: string, description: string, path: string, index = true): Metadata {
  const branded = `${title} | ${site.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(index ? {} : { robots: { index: false as const, follow: false as const } }),
    openGraph: {
      title: branded,
      description,
      url: path,
      siteName: site.name,
      locale: "en_US",
      type: "website",
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      title: branded,
      description,
      images: [van.src],
    },
  };
}

export function businessJsonLd(input: { url: string; phone?: string; email?: string; instagramUrl?: string }) {
  const url = input.url.replace(/\/$/, "");
  const businessId = `${url}/#business`;
  const personId = `${url}/#mike`;
  const area = site.counties.map((county) => ({
    "@type": "AdministrativeArea",
    name: `${county} County, Pennsylvania`,
  }));
  const business: Record<string, unknown> = {
    "@type": "BarberShop",
    "@id": businessId,
    name: site.name,
    legalName: site.legalName,
    alternateName: [site.nameLead, site.dba],
    description: homeDescription,
    url,
    image: `${url}${van.src}`,
    priceRange: "$$",
    currenciesAccepted: "USD",
    address: {
      "@type": "PostalAddress",
      streetAddress: site.dispatchStreet,
      addressLocality: site.dispatchCity,
      addressRegion: site.dispatchRegion,
      postalCode: site.dispatchPostalCode,
      addressCountry: "US",
    },
    areaServed: area,
    sameAs: [input.instagramUrl || site.instagramUrl],
    founder: { "@id": personId },
    makesOffer: [
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "House call haircut",
          areaServed: site.serviceArea,
          provider: { "@id": businessId },
        },
      },
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "Monthly house-call haircut membership",
          url: `${url}/memberships`,
          provider: { "@id": businessId },
        },
      },
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "Community and event grooming",
          url: `${url}/events`,
          provider: { "@id": businessId },
        },
      },
    ],
  };
  if (input.phone) business.telephone = input.phone;
  if (input.email) business.email = input.email;
  return {
    "@context": "https://schema.org",
    "@graph": [
      business,
      {
        "@type": "Person",
        "@id": personId,
        name: site.barber,
        jobTitle: "Owner and barber",
        worksFor: { "@id": businessId },
        url: `${url}/about`,
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        url,
        name: site.name,
        inLanguage: "en-US",
        publisher: { "@id": businessId },
      },
    ],
  };
}
