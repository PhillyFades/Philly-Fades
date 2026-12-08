import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Space_Grotesk } from "next/font/google";
import { JsonLd } from "@/components/JsonLd";
import { site, siteUrl, vanPhoto } from "@/content/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
});

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${site.name} | Homebound and medically necessary barber visits in Philadelphia`,
    template: `%s | ${site.name}`,
  },
  description:
    `${site.name} is a licensed mobile and homebound barber service led by Mike Webb Jr., for people who cannot get to a barbershop in Philadelphia, Montgomery, and Chester Counties.`,
  openGraph: {
    siteName: site.name,
    images: [
      {
        url: vanPhoto.src,
        width: vanPhoto.width,
        height: vanPhoto.height,
        alt: vanPhoto.alt,
      },
    ],
  },
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full bg-ink font-sans text-lg leading-[1.6] text-white">
        <JsonLd />
        {children}
      </body>
    </html>
  );
}
