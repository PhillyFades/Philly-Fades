import { groupRequests } from "@/lib/admin/request-groups";

export const toConfirm = ["new", "requested", "pending_payment"];
export const stillOpen = ["confirmed", "scheduled", "dispatched"];

type Visit = { status: string; scheduled_date: string | null; requested_date: string };
type Request = { status: string; event_date: string | null; slots?: { slot_date: string }[] | null };

// What is waiting on Mike: visits to confirm, event requests to answer, and past visits never marked done.
export function deskTodo(bookings: Visit[], requests: Request[], today: string) {
  return {
    confirm: bookings.filter((row) => toConfirm.includes(row.status)).length,
    reply: groupRequests(requests, today).reply.length,
    close: bookings.filter((row) => stillOpen.includes(row.status) && (row.scheduled_date || row.requested_date) < today).length,
  };
}

const steps: Record<string, { status: string; label: string }> = {
  new: { status: "confirmed", label: "Confirm visit" },
  requested: { status: "confirmed", label: "Confirm visit" },
  pending_payment: { status: "confirmed", label: "Confirm visit" },
  confirmed: { status: "scheduled", label: "Mark scheduled" },
  scheduled: { status: "completed", label: "Mark completed" },
  dispatched: { status: "completed", label: "Mark completed" },
};

// The one forward step for a visit, so the next action is a single tap. From the visit day on, an open visit goes straight to completed.
export function nextStep(row: Visit, today: string) {
  if (stillOpen.includes(row.status) && (row.scheduled_date || row.requested_date) <= today) return steps.scheduled;
  return steps[row.status];
}

type EventRequest = {
  status: string;
  event_date?: string | null;
  slots?: { slot_date?: string }[] | null;
  quote_cents: number | null;
  payment_link_url: string | null;
  paid_at: string | null;
};

// What the event request needs next, in the order Mike works it: hold the date, price it, send the link, wait on payment.
// Once its last date has passed it only needs closing; a request Mike marked confirmed (paid offline) needs no link.
export function requestNextStep(row: EventRequest, today?: string) {
  if (["declined", "cancelled", "completed"].includes(row.status)) return null;
  const last = [row.event_date, ...(row.slots ?? []).map((slot) => slot.slot_date)].filter(Boolean).sort().at(-1);
  if (today && last && last < today) return "The date has passed. Mark it completed with Edit.";
  if (row.paid_at || row.status === "confirmed") return null;
  if (!row.slots?.length) return "Add the 4-hour slots to hold the date.";
  if (!row.quote_cents) return "Set the quote with Edit.";
  if (!row.payment_link_url) return "Make the payment link and send it.";
  return "Waiting on payment. The request turns confirmed when it is paid.";
}
