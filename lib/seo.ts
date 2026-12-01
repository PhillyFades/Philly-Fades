import type { Metadata } from "next";
import { van } from "@/content/site";

export function pageMeta(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "Buzz Boxx PXV",
      type: "website",
      images: [{ url: van.src, width: van.width, height: van.height, alt: van.alt }],
    },
  };
}
