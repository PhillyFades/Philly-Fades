import assert from "node:assert/strict";
import test from "node:test";
import { calendarUrl, splitVisits, visitStatusLabel } from "./account-visits";

test("client visits split into upcoming and recent", () => {
  const v = (id: string, status: string, requested_date: string, scheduled_date: string | null = null) => ({ id, status, requested_date, scheduled_date });
  const { upcoming, recent } = splitVisits(
    [
      v("a", "requested", "2026-12-30"),
      v("b", "scheduled", "2026-12-01", "2026-12-21"),
      v("c", "completed", "2026-12-25"),
      v("d", "confirmed", "2026-11-02"),
      v("e", "cancelled", "2026-12-28"),
      v("f", "completed", "2026-11-20"),
      v("g", "requested", "2026-11-25"),
    ],
    "2026-12-19",
  );
  assert.deepEqual(upcoming.map((row) => row.id), ["b", "a"]);
  assert.deepEqual(recent.map((row) => row.id), ["c", "f", "d"]);
  assert.equal(visitStatusLabel("dispatched"), "Confirmed");
  assert.equal(visitStatusLabel("pending_payment"), "Waiting on Mike to confirm");
});

test("calendar link uses New York time, one hour, or all day without a time", () => {
  const timed = new URL(calendarUrl("2026-12-30", "14:30:00", "12 Main St"));
  assert.equal(timed.searchParams.get("dates"), "20261230T143000/20261230T153000");
  assert.equal(timed.searchParams.get("ctz"), "America/New_York");
  assert.equal(timed.searchParams.get("location"), "12 Main St");
  assert.equal(new URL(calendarUrl("2026-12-31", null, "")).searchParams.get("dates"), "20261231/20270101");
  assert.equal(new URL(calendarUrl("2026-12-31", "9:05", "")).searchParams.get("dates"), "20261231T090500/20261231T100500");
});
