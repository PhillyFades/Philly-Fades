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
