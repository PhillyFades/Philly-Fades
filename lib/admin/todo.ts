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
