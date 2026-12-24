import type { SupabaseClient } from "@supabase/supabase-js";
import { site } from "../content/site";
import { formatWhen } from "./admin/dates";
import { sendSms, toE164 } from "./sms";

// Skills a staff member can list on their profile. Event offers go to staff with a matching skill.
export const staffSkills = [
  { id: "barber", label: "Barber" },
  { id: "cosmetology", label: "Cosmetology" },
  { id: "nails", label: "Nails" },
  { id: "eyebrows", label: "Eyebrows" },
  { id: "massage", label: "Massage" },
] as const;

export type StaffRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  skills: string[];
  auto_offers: boolean;
  active: boolean;
  notes: string | null;
};

export type OfferRequest = {
  id: string;
  package_name: string;
  event_date: string;
  city?: string | null;
  guest_count: number;
  notes: string | null;
  offered_staff?: string[] | null;
};

export function skillLabel(id: string) {
  return staffSkills.find((skill) => skill.id === id)?.label ?? id;
}

/** The skills an event needs, read from the "Services:" line the event form writes. Requests without it need a barber. */
export function skillsForNotes(notes: string | null) {
  const services = notes?.match(/^Services: (.+)$/m)?.[1].toLowerCase() ?? "";
  if (!services) return ["barber"];
  return [
    services.includes("barber") ? "barber" : "",
    services.includes("nails") ? "nails" : "",
    services.includes("massage") ? "massage" : "",
  ].filter(Boolean);
}

/** The nail tech count the event form estimated, or null. */
export function nailTechsFromNotes(notes: string | null) {
  const count = Number(notes?.match(/^Nails: (\d+) tech/m)?.[1]);
  return count || null;
}

/** Active staff with a textable phone and at least one of the skills, minus anyone already offered. */
export function matchStaff(staff: StaffRow[], skills: string[], alreadyOffered: string[] = []) {
  return staff.filter(
    (person) =>
      person.active &&
      toE164(person.phone || "") &&
      person.skills.some((skill) => skills.includes(skill)) &&
      !alreadyOffered.includes(person.id),
  );
}

export function offerText(row: OfferRequest, skills: string[]) {
  const techs = nailTechsFromNotes(row.notes);
  const needs = skills.map((skill) => (skill === "nails" && techs ? `Nails (${techs} tech${techs > 1 ? "s" : ""})` : skillLabel(skill))).join(", ");
  const place = row.city ? ` in ${row.city}` : "";
  return `${site.name} gig: ${row.package_name} on ${formatWhen(row.event_date)}${place}, about ${row.guest_count} guests. Needs: ${needs}. Text or call Mike at ${site.phone} if you can work it. Reply STOP to opt out.`;
}

const missingTables = "Apply supabase/migrations/20261219010000_staff_and_engage.sql first.";

/**
 * Texts the event to matching staff and records who got it, so nobody is texted twice.
 * auto: only staff who turned on automatic offers (used when a request comes in).
 */
export async function offerRequestToStaff(
  supabase: SupabaseClient,
  id: string,
  options: { skills?: string[]; auto?: boolean } = {},
) {
  const [request, people] = await Promise.all([
    supabase.from("event_inquiries").select("id, package_name, event_date, city, guest_count, notes, offered_staff").eq("id", id).maybeSingle(),
    supabase.from("staff").select("*"),
  ]);
  if (request.error || people.error) return { ok: false as const, message: missingTables, sent: [] as string[] };
  const row = request.data as OfferRequest | null;
  if (!row) return { ok: false as const, message: "That request is not on file.", sent: [] as string[] };
  const skills = options.skills?.length ? options.skills : skillsForNotes(row.notes);
  const offered = row.offered_staff ?? [];
  const targets = matchStaff((people.data ?? []) as StaffRow[], skills, offered).filter((person) => !options.auto || person.auto_offers);
  const text = offerText(row, skills);
  const results = await Promise.all(targets.map(async (person) => ((await sendSms(person.phone, text)) ? person : null)));
  const sent = results.filter((person): person is StaffRow => person !== null);
  if (sent.length) {
    const { error } = await supabase.from("event_inquiries").update({ offered_staff: [...offered, ...sent.map((person) => person.id)] }).eq("id", id);
    if (error) console.error("Could not record staff offers", error.message);
  }
  return {
    ok: true as const,
    message: !targets.length
      ? "No active staff with those skills who have not been offered this event yet."
      : `Texted ${sent.map((person) => person.name).join(", ") || "nobody"}.${sent.length < targets.length ? ` ${targets.length - sent.length} text${targets.length - sent.length > 1 ? "s" : ""} failed. Check that Twilio is set up.` : ""}`,
    sent: sent.map((person) => person.name),
  };
}

// How many people taking gigs cover each skill, in the staffSkills order.
export function skillCoverage(rows: Pick<StaffRow, "skills" | "active">[]) {
  return staffSkills.map((skill) => ({ ...skill, count: rows.filter((row) => row.active && row.skills.includes(skill.id)).length }));
}
