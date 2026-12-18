import { site } from "./site";

// Event add-ons from Mike's event menu. Barber time is quoted by Mike; nails and massage are priced by the hour.
export const eventServiceChoices = [
  { id: "barber", label: "Barber", barber: true, nails: false },
  { id: "nails", label: "Nails", barber: false, nails: true },
  { id: "both", label: "Barber and nails", barber: true, nails: true },
] as const;

export type EventServiceId = (typeof eventServiceChoices)[number]["id"];

export const barbers = [
  { id: "mike", name: site.barber, skills: ["Haircuts", "Shaves", "Eyebrows", "Long hair trims"] },
] as const;

// nailShare is the planning guess for how many guests want nails. shortcut: a guess, tune it after a few events.
export const crowdMixes = [
  { id: "more_women", label: "More women than men", nailShare: 0.6 },
  { id: "mix", label: "About even", nailShare: 0.4 },
  { id: "more_men", label: "More men than women", nailShare: 0.2 },
] as const;

export type CrowdMixId = (typeof crowdMixes)[number]["id"];

// A nail tech does 3 to 4 services an hour; planning on 3 keeps the line short.
export const nailRate = { centsPerHour: 8000, servicesPerHour: 3, maxTechs: 3 } as const;
export const massageRate = { centsPerHour: 11000, servicesPerHour: 8 } as const;

// Request types that are events, where these services can be added.
export const eventKindIds = new Set<string>(["community-event", "corporate"]);

export function findServiceChoice(id: string) {
  return eventServiceChoices.find((item) => item.id === id) ?? null;
}

export function findBarber(id: string) {
  return barbers.find((item) => item.id === id) ?? null;
}

export function findCrowdMix(id: string) {
  return crowdMixes.find((item) => item.id === id) ?? null;
}
