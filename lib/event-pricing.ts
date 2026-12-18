import { crowdMixes, findBarber, findCrowdMix, findServiceChoice, massageRate, nailRate, type CrowdMixId, type EventServiceId } from "../content/event-services";
import { formatDollars } from "../content/pricing";

/** Hours from "HH:MM" to "HH:MM" on the same day, or null when the end is not after the start. */
export function eventHours(start: string, end: string) {
  const minutes = (value: string) => {
    const match = /^(\d{2}):(\d{2})/.exec(value);
    return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
  };
  const span = minutes(end) - minutes(start);
  return Number.isFinite(span) && span > 0 ? span / 60 : null;
}

/** How many nail techs the event needs: enough to serve the expected nail guests, from 1 up to the cap. */
export function nailTechs(guests: number, hours: number, crowd: CrowdMixId) {
  const share = crowdMixes.find((item) => item.id === crowd)?.nailShare ?? 0.4;
  const clients = Math.max(1, Math.ceil(guests * share));
  const perTech = Math.max(1, Math.floor(nailRate.servicesPerHour * hours));
  const needed = Math.ceil(clients / perTech);
  const techs = Math.min(nailRate.maxTechs, Math.max(1, needed));
  return { techs, clients, capacity: techs * perTech, overCap: needed > nailRate.maxTechs };
}

export type EventEstimate = {
  hours: number;
  barber: boolean;
  nails: { techs: number; clients: number; capacity: number; overCap: boolean; cents: number } | null;
  massage: { capacity: number; cents: number } | null;
  cents: number;
};

/** The hourly part of an event quote. Barber time is quoted by Mike, so it is not in cents. */
export function eventEstimate(input: { services: EventServiceId; massage: boolean; guests: number; start: string; end: string; crowd: CrowdMixId }): EventEstimate | null {
  const hours = eventHours(input.start, input.end);
  const choice = findServiceChoice(input.services);
  if (!hours || !choice) return null;
  const staffing = choice.nails ? nailTechs(input.guests, hours, input.crowd) : null;
  const nails = staffing ? { ...staffing, cents: Math.round(staffing.techs * nailRate.centsPerHour * hours) } : null;
  const massage = input.massage
    ? { capacity: Math.floor(massageRate.servicesPerHour * hours), cents: Math.round(massageRate.centsPerHour * hours) }
    : null;
  return { hours, barber: choice.barber, nails, massage, cents: (nails?.cents ?? 0) + (massage?.cents ?? 0) };
}

function clock(value: string) {
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** The event's services as lines for the request notes, plus the hourly estimate in cents. */
export function eventServiceLines(input: {
  services: EventServiceId | "";
  barberId: string;
  startTime: string;
  endTime: string;
  crowd: CrowdMixId | "";
  massage: boolean;
  massageTable: boolean;
  guestCount: number;
}) {
  if (!input.services) return null;
  const choice = findServiceChoice(input.services);
  const estimate = eventEstimate({ services: input.services, massage: input.massage, guests: input.guestCount, start: input.startTime, end: input.endTime, crowd: input.crowd || "mix" });
  if (!choice || !estimate) return null;
  const barber = findBarber(input.barberId);
  const lines = [
    `Services: ${choice.label}${input.massage ? " + chair massage (full spa day)" : ""}`,
    barber ? `Barber: ${barber.name} (${barber.skills.join(", ")})` : "",
    `Time: ${clock(input.startTime)} to ${clock(input.endTime)} (${estimate.hours} hours)`,
    `Rough attendance: ${input.guestCount}`,
    input.crowd ? `Crowd: ${findCrowdMix(input.crowd)?.label}` : "",
    estimate.nails
      ? `Nails: ${estimate.nails.techs} tech${estimate.nails.techs > 1 ? "s" : ""}, about ${estimate.nails.clients} guests, room for ${estimate.nails.capacity}, ${formatDollars(estimate.nails.cents)}${estimate.nails.overCap ? ". More guests than 3 techs can serve" : ""}`
      : "",
    estimate.massage
      ? `Chair massage: room for ${estimate.massage.capacity}, ${formatDollars(estimate.massage.cents)}${input.massageTable ? ", massage table requested" : ""}`
      : "",
    estimate.cents ? `Estimate before barber time: ${formatDollars(estimate.cents)}` : "",
    estimate.barber ? "Barber time: quoted by Mike" : "",
  ];
  return { text: lines.filter(Boolean).join("\n"), cents: estimate.cents, estimate };
}
