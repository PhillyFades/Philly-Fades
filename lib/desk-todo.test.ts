import assert from "node:assert/strict";
import test from "node:test";
import { deskTodo } from "./admin/todo";

test("desk to-do counts visits to confirm, requests to answer and past visits left open", () => {
  const visit = (status: string, date: string) => ({ status, scheduled_date: null, requested_date: date });
  const bookings = [
    visit("new", "2026-12-22"),
    visit("pending_payment", "2026-12-23"),
    visit("scheduled", "2026-12-18"),
    visit("completed", "2026-12-17"),
    visit("confirmed", "2026-12-21"),
  ];
  const requests = [
    { status: "requested", event_date: "2026-12-28" },
    { status: "confirmed", event_date: "2026-12-29" },
    { status: "reviewing", event_date: "2026-12-01" },
  ];
  assert.deepEqual(deskTodo(bookings, requests, "2026-12-20"), { confirm: 2, reply: 1, close: 1 });
});
