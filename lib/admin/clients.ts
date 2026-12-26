import type { BookingRow, MembershipRow } from "@/lib/admin/data";

// A client is everyone who shares an email, or a phone when there is no email,
// or a name when there is neither. The key is URL-safe.

function digits(value: string | null | undefined) {
  return String(value ?? "").replace(/\D/g, "").slice(-10);
}

export function clientKey(person: { email?: string | null; phone?: string | null; name?: string | null }) {
  const email = String(person.email ?? "").trim().toLowerCase();
  const phone = digits(person.phone);
  const raw = email ? `e:${email}` : phone.length === 10 ? `p:${phone}` : `n:${String(person.name ?? "").trim().toLowerCase()}`;
  return Buffer.from(raw, "utf8").toString("base64url");
}

export function readClientKey(key: string) {
  try {
    const raw = Buffer.from(key, "base64url").toString("utf8");
    const kind = raw.slice(0, 2);
    const value = raw.slice(2);
    if (!value || !["e:", "p:", "n:"].includes(kind)) return null;
    return { kind: kind[0] as "e" | "p" | "n", value };
  } catch {
    return null;
  }
}

export function bookingKey(row: Pick<BookingRow, "client_email" | "client_phone" | "client_name">) {
  return clientKey({ email: row.client_email, phone: row.client_phone, name: row.client_name });
}

export function memberKey(row: Pick<MembershipRow, "email" | "phone" | "full_name">) {
  return clientKey({ email: row.email, phone: row.phone, name: row.full_name });
}

function matches(id: { kind: "e" | "p" | "n"; value: string }, email?: string | null, phone?: string | null, name?: string | null) {
  if (id.kind === "e") return String(email ?? "").trim().toLowerCase() === id.value;
  if (id.kind === "p") return digits(phone) === id.value;
  return !email && digits(phone).length !== 10 && String(name ?? "").trim().toLowerCase() === id.value;
}

export function clientRecords(key: string, bookings: BookingRow[], members: MembershipRow[]) {
  const id = readClientKey(key);
  if (!id) return null;
  const visits = bookings.filter((row) => matches(id, row.client_email, row.client_phone, row.client_name));
  const plans = members.filter((row) => matches(id, row.email, row.phone, row.full_name));
  if (!visits.length && !plans.length) return null;
  return { visits, plans };
}

export type ServiceType = "care_plan" | "referral" | "single";

export function serviceType(row: Pick<BookingRow, "membership_id" | "payment_method" | "booking_on_behalf">): ServiceType {
  if (row.membership_id || row.payment_method === "membership") return "care_plan";
  if (row.booking_on_behalf || row.payment_method === "invoice" || row.payment_method === "voucher") return "referral";
  return "single";
}

export const serviceStyle: Record<ServiceType, { label: string; bar: string; chip: string }> = {
  single: { label: "Home visit", bar: "bg-sun", chip: "bg-sun/15 text-sun" },
  care_plan: { label: "Care plan visit", bar: "bg-[#a796ff]", chip: "bg-[#a796ff]/15 text-[#c9bdff]" },
  referral: { label: "Caregiver or agency", bar: "bg-[#6ed7c3]", chip: "bg-[#6ed7c3]/15 text-[#a6eadb]" },
};

/** Stored plan text from before the rename still says "house call". */
export function planText(value: string | null | undefined) {
  return String(value ?? "")
    .replace(/House-call/g, "Home-visit")
    .replace(/house-call/g, "home-visit")
    .replace(/House call/g, "Home visit")
    .replace(/house call/g, "home visit");
}

export function mapsUrl(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export function telHref(phone: string | null | undefined) {
  const d = String(phone ?? "").replace(/\D/g, "");
  if (d.length === 10) return `tel:+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `tel:+${d}`;
  return null;
}

/** A referrer's free-text contact as a tap link: a phone number calls, a bare email opens mail, anything else stays text. */
export function contactHref(contact: string | null | undefined) {
  const text = String(contact ?? "").trim();
  return telHref(text) ?? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? `mailto:${text}` : null);
}

const keptPayments = new Set(["paid", "partially_refunded", "refunded"]);

/** Why these records cannot be deleted, or "" when they can. Payment history and live Stripe billing must not vanish. */
export function deleteBlocker(
  visits: Pick<BookingRow, "payment_status">[],
  plans: Pick<MembershipRow, "status" | "stripe_subscription_id">[],
) {
  if (visits.some((row) => keptPayments.has(String(row.payment_status ?? "")))) {
    return "A visit here was charged, so it stays on file for the payment records. Cancel it instead.";
  }
  if (plans.some((row) => row.stripe_subscription_id && row.status !== "cancelled")) {
    return "A care plan here still bills through Stripe. Cancel it in Stripe billing first, then delete.";
  }
  return "";
}

// "Due for a cut": a past visit at least `days` ago and nothing booked from today on.
export function dueForCut(row: { last: string; next: string }, today: string, days = 28) {
  if (!row.last || row.next) return false;
  return Date.parse(`${today}T00:00:00Z`) - Date.parse(`${row.last}T00:00:00Z`) >= days * 86_400_000;
}
