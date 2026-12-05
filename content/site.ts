// Phone and email are intentionally not published until the client provides them.
// Do not invent a number. Public pages use Instagram and the host shop instead.

export const site = {
  name: "Philly Fades Buzz Boxx",
  nameLead: "Philly Fades",
  nameAccent: "Buzz Boxx",
  legalName: "Philly Fades Haircuts LLC",
  dba: "Philly Fades Haircuts LLC d/b/a Philly Fades Buzz Boxx",
  barber: "Mike Webb Jr",
  instagramUrl: "https://www.instagram.com/philly_fades_ig/",
  instagramHandle: "@philly_fades_ig",
  inShopUrl: "https://barbers-on-broad-llc.square.site",
  inShopLabel: "Book In-Shop Chair (North Philly)",
  communityCareCutsUrl: "https://communitycarecuts.org/",
  dispatchShop: "Barbers on Broad",
  dispatchOwner: "Ruben",
  dispatchAddress: "1220 N Broad St Ste 3, Philadelphia, PA 19121",
  cancellation:
    "Cancel or reschedule at least 24 hours before the appointment. A missed visit, or a cancellation inside 24 hours, is charged in full for the service that was booked.",
  counties: ["Philadelphia", "Montgomery", "Chester"] as const,
  serviceArea: "Philadelphia, Montgomery, and Chester Counties",
};

export const canonicalHost = "phillyfadesbuzzboxx.com";

// Old site hosts, plus www on the new domain. Requests keep their path and query.
export const redirectHosts = ["phillyfades.com", "www.phillyfades.com", "www.phillyfadesbuzzboxx.com"] as const;

export function redirectHostPattern(hosts: readonly string[] = redirectHosts) {
  const body = hosts.map((host) => host.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return `(?:${body})`;
}

// PLACEHOLDER site URL - confirm with client. Override with NEXT_PUBLIC_SITE_URL.
export function siteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (raw) {
    try {
      return new URL(raw).origin;
    } catch {
      return `https://${canonicalHost}`;
    }
  }
  return `https://${canonicalHost}`;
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

export const van = {
  src: "/images/mobile-van.jpg",
  alt: "Philly Fades Buzz Boxx mobile barber van with the side door open, parked by the Ben Franklin Bridge and the Philadelphia skyline at sunset",
  width: 1024,
  height: 682,
} as const;

export const eligibilityAttestation =
  "The person receiving this service is homebound, ill, or otherwise unable to travel to a shop.";

export const nav = [
  { href: "/memberships", label: "Memberships" },
  { href: "/programs", label: "Programs" },
  { href: "/events", label: "Events" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
] as const;

export const communityLinks = [
  { href: "/seniors-homebound", label: "Seniors & homebound" },
  { href: "/special-needs-sensory", label: "Sensory & special needs" },
  { href: "/veterans-outreach", label: "Veterans" },
  { href: "/unhoused-dignity", label: "Unhoused dignity" },
  { href: "/youth-mentorship", label: "Youth mentorship" },
  { href: "/programs", label: "Foundations & agencies" },
] as const;

export const howItWorks = [
  {
    step: "01",
    title: "Request the visit",
    body: "Share who the cut is for, the address, and the membership or partner plan. Case managers can book on behalf of someone.",
  },
  {
    step: "02",
    title: "Confirm the visit",
    body: "Mike checks that a house call is the right fit, then sends an arrival window and what to have ready.",
  },
  {
    step: "03",
    title: "Mike comes to you",
    body: "Tools and supplies come from the host shop. The visit is held to the same sanitation standard as a cut inside Barbers on Broad.",
  },
  {
    step: "04",
    title: "You know the plan",
    body: "Before he leaves the shop you have the window, how payment works, and who will be home. A membership is billed monthly on Stripe only after you accept the terms. A single house call is not charged on the website.",
  },
] as const;
