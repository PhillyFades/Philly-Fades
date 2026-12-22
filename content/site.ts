// Business phone and email, confirmed by the client on 2026-12-06.

export const site = {
  name: "Philly Fades Buzz Boxx",
  nameLead: "Philly Fades",
  nameAccent: "Buzz Boxx",
  legalName: "Philly Fades Haircuts LLC",
  dba: "Philly Fades Haircuts LLC d/b/a Philly Fades Buzz Boxx",
  barber: "Mike Webb Jr",
  phone: "267-699-7633",
  phoneHref: "tel:+12676997633",
  email: "contact@phillyfadesbuzzboxx.com",
  /** Starting price for a single home visit. Distance and time of day can add to it. */
  houseCallFrom: "$100",
  instagramUrl: "https://www.instagram.com/philly_fades_ig/",
  instagramHandle: "@philly_fades_ig",
  inShopUrl: "https://barbers-on-broad-llc.square.site",
  inShopLabel: "Book In-Shop Chair (North Philly)",
  communityCareCutsUrl: "https://communitycarecuts.org/",
  dispatchShop: "Barbers on Broad",
  dispatchOwner: "Ruben",
  dispatchAddress: "1220 N Broad St Ste 3, Philadelphia, PA 19121",
  dispatchMapUrl: "https://www.google.com/maps/search/?api=1&query=Barbers%20on%20Broad%2C%201220%20N%20Broad%20St%20Ste%203%2C%20Philadelphia%2C%20PA%2019121",
  cancellation:
    "Cancel or reschedule at least 24 hours before the appointment. A cancellation inside 24 hours is charged half the booking total. A no-show is charged the full booking price.",
  counties: ["Philadelphia", "Montgomery", "Chester"] as const,
  serviceArea: "Philadelphia, Montgomery, and Chester Counties",
};

// PLACEHOLDER site URL - confirm with client. Override with NEXT_PUBLIC_SITE_URL.
export function siteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (raw) {
    try {
      return new URL(raw).origin;
    } catch {
      return "https://phillyfadesbuzzboxx.com";
    }
  }
  return "https://phillyfadesbuzzboxx.com";
}

export const demographics = [
  { id: "general", label: "General adult" },
  { id: "senior_homebound", label: "Homebound or older adult" },
  { id: "sensory_developmental", label: "Sensory, disability, or developmental need" },
  { id: "veteran", label: "Veteran" },
  { id: "unhoused", label: "Unhoused or shelter guest" },
  { id: "youth", label: "Youth" },
  { id: "prefer_not_to_say", label: "Prefer not to say" },
] as const;

export const referrerRoles = [
  { id: "case_manager", label: "Case manager" },
  { id: "social_worker", label: "Social worker" },
  { id: "nurse", label: "Nurse" },
  { id: "va_coordinator", label: "VA coordinator" },
  { id: "family_caregiver", label: "Family caregiver" },
  { id: "other", label: "Other partner" },
] as const;

export const logo = {
  src: "/images/logo.webp",
  alt: "Philly Fades Buzz Boxx logo",
  width: 900,
  height: 549,
} as const;

// The logo on the site's dark background, sized for link previews.
export const ogImage = {
  src: "/images/og-logo.jpg",
  alt: "Philly Fades Buzz Boxx logo",
  width: 1200,
  height: 630,
} as const;

// Full photo with the skyline. Used for link previews, where a transparent image would look broken.
export const vanPhoto = {
  src: "/images/mobile-van.jpg",
  alt: "Philly Fades Buzz Boxx mobile barber van with the side door open, parked by the Ben Franklin Bridge and the Philadelphia skyline at sunset",
  width: 1024,
  height: 682,
} as const;

// The van cut out of that photo, on a transparent background. Used on the site pages.
export const van = {
  src: "/images/van-cutout.webp",
  alt: "Philly Fades Buzz Boxx mobile barber van with the side door open, showing the barber chair inside",
  width: 918,
  height: 502,
} as const;

// Same wording as attestationText in content/compliance.ts.
export const eligibilityAttestation =
  "I certify that the individual receiving barbering services is unable to travel to a physical barbershop location due to a medical condition, physical disability, sensory need, or mobility limitation, and that this service is being requested at their residence or care facility.";

export const nav = [
  { href: "/services", label: "Who we serve" },
  { href: "/memberships", label: "Care plans" },
  { href: "/programs", label: "Partnerships" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
] as const;

// Individual home visits.
export const serviceLinks = [
  { href: "/services", label: "Who we serve" },
  { href: "/seniors-homebound", label: "Homebound seniors" },
  { href: "/special-needs-sensory", label: "Sensory-safe visits" },
  { href: "/memberships", label: "Care plans" },
  { href: "/book", label: "Book a visit" },
  { href: "/account", label: "Client account" },
] as const;

// Community & Institutional Partnerships. Sponsored or organizational work,
// not individual retail appointments.
export const communityLinks = [
  { href: "/events", label: "Community events" },
  { href: "/veterans-outreach", label: "Veterans & National Guard" },
  { href: "/unhoused-dignity", label: "Shelters & dignity days" },
  { href: "/youth-mentorship", label: "Schools & youth" },
  { href: "/request?type=unhoused&detail=sponsor", label: "Adopt-a-Box & sponsorships" },
] as const;
