import assert from "node:assert/strict";
import test from "node:test";
import { deskTodo, nextStep, requestNextStep } from "./admin/todo";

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

test("next step skips Mark scheduled once the visit day has come", () => {
  const visit = (status: string, date: string) => ({ status, scheduled_date: null, requested_date: date });
  assert.equal(nextStep(visit("confirmed", "2026-12-28"), "2026-12-24").label, "Mark scheduled");
  assert.equal(nextStep(visit("confirmed", "2026-12-24"), "2026-12-24").label, "Mark completed");
  assert.equal(nextStep(visit("new", "2026-12-20"), "2026-12-24").label, "Confirm visit");
  assert.equal(nextStep(visit("completed", "2026-12-20"), "2026-12-24"), undefined);
});

test("event request next step follows slots, quote, link, payment", () => {
  const base = { status: "reviewing", slots: [] as { slot_date?: string }[], quote_cents: null as number | null, payment_link_url: null as string | null, paid_at: null as string | null };
  assert.match(requestNextStep(base)!, /slots/);
  assert.match(requestNextStep({ ...base, slots: [{}] })!, /quote/);
  assert.match(requestNextStep({ ...base, slots: [{}], quote_cents: 80000 })!, /payment link/);
  assert.match(requestNextStep({ ...base, slots: [{}], quote_cents: 80000, payment_link_url: "https://x" })!, /Waiting on payment/);
  assert.equal(requestNextStep({ ...base, paid_at: "2026-12-20" }), null);
  assert.equal(requestNextStep({ ...base, status: "declined" }), null);
  assert.equal(requestNextStep({ ...base, status: "confirmed", slots: [{}], quote_cents: 80000 }), null);
  const past = { ...base, event_date: "2026-12-01", slots: [{ slot_date: "2026-12-01" }, { slot_date: "2026-12-20" }] };
  assert.match(requestNextStep(past, "2026-12-21")!, /Mark it completed/);
  assert.match(requestNextStep({ ...past, paid_at: "2026-12-02" }, "2026-12-21")!, /Mark it completed/);
  assert.match(requestNextStep(past, "2026-12-20")!, /quote/);
});
