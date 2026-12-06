import assert from "node:assert/strict";
import test from "node:test";
import {
  addMinutes,
  chooseMembership,
  conflictingHold,
  entryKind,
  carryoverUsage,
  monthUsage,
  onCalendar,
  scheduleRefusal,
  usageSentence,
  visitMoment,
  visitsAllowed,
  visitsForMember,
} from "./schedule";

const today = "2026-12-01";

test("membership plans keep their monthly visit counts", () => {
  assert.equal(visitsAllowed("the-lineup"), 1);
  assert.equal(visitsAllowed("the-rotation"), 2);
  assert.equal(visitsAllowed("the-residence"), 4);
  assert.equal(visitsAllowed("custom", "3 home visits"), 3);
  assert.equal(visitsAllowed("the-lineup", "3 home visits", 5), 5);
});

test("a home visit holds one hour and stops at midnight", () => {
  assert.equal(addMinutes("13:00", 60), "14:00");
  assert.equal(addMinutes("23:30", 60), "24:00");
});

test("visits and events refuse the same window", () => {
  const holds = [
    { id: "visit", date: "2026-12-03", start: "15:00", end: "16:00" },
    { id: "event", date: "2026-12-03", start: "10:00", end: "14:00" },
  ];
  assert.equal(conflictingHold("2026-12-03", "15:00", "16:00", holds, "visit"), null);
  assert.ok(conflictingHold("2026-12-03", "13:30", "14:30", holds));
  assert.equal(conflictingHold("2026-12-03", "14:00", "15:00", holds), null);
  assert.equal(
    scheduleRefusal({
      date: "2026-12-03",
      time: "11:00",
      today,
      blocks: [],
      holds,
    }),
    "That time overlaps another visit or a 4-hour event. Choose a different time.",
  );
});

test("blackouts, past dates, and a full membership block the calendar", () => {
  const blocks = [{ startsOn: "2026-12-08", endsOn: "2026-12-08", kind: "blackout" as const }];
  assert.match(scheduleRefusal({ date: "2026-12-08", time: "10:00", today, blocks, holds: [] }) || "", /closed/);
  assert.match(scheduleRefusal({ date: "2026-11-30", time: "10:00", today, blocks: [], holds: [] }) || "", /passed/);
  assert.match(
    scheduleRefusal({
      date: "2026-12-04",
      time: "10:00",
      today,
      blocks: [],
      holds: [],
      member: { status: "active", tierName: "The Lineup", used: 1, allowed: 1 },
    }) || "",
    /The Lineup includes 1 visit/,
  );
  assert.match(
    scheduleRefusal({
      date: "2026-12-04",
      time: "10:00",
      today,
      blocks: [],
      holds: [],
      member: { status: "paused", tierName: "The Residence", used: 0, allowed: 4 },
    }) || "",
    /paused/,
  );
});

test("the same email stays on one open membership", () => {
  const rows = [
    { id: "paused", email: "A@Example.com", status: "paused", tierId: "the-lineup", tierName: "The Lineup", visitsPerMonth: 1 },
    { id: "active", email: "a@example.com", status: "active", tierId: "the-lineup", tierName: "The Lineup", visitsPerMonth: 1 },
    { id: "other", email: "b@example.com", status: "active", tierId: "the-rotation", tierName: "The Rotation", visitsPerMonth: 2 },
  ];
  assert.equal(chooseMembership(rows, "a@example.com", "the-lineup").kind, "use");
  assert.equal(chooseMembership(rows, "b@example.com", "the-lineup").kind, "other-plan");
  assert.equal(chooseMembership(rows, "new@example.com", "the-residence").kind, "create");
  assert.equal(chooseMembership([rows[0]], "a@example.com", "the-lineup").kind, "paused");
  assert.equal(
    chooseMembership([{ ...rows[0], status: "cancelled" }], "a@example.com", "the-residence").kind,
    "create",
  );
});

test("membership visits count toward the current month and the calendar", () => {
  const member = { id: "m1", email: "active@example.com" };
  const visits = [
    { id: "v1", membershipId: "m1", email: "active@example.com", paymentMethod: "membership", status: "confirmed", date: "2026-12-03", time: "13:00" },
    { id: "v2", membershipId: null, email: "active@example.com", paymentMethod: "membership", status: "requested", date: "2026-12-04", time: "10:00" },
    { id: "old", membershipId: "m1", email: "active@example.com", paymentMethod: "membership", status: "completed", date: "2026-11-20", time: "10:00" },
    { id: "off", membershipId: "m1", email: "active@example.com", paymentMethod: "membership", status: "cancelled", date: "2026-12-05", time: "10:00" },
    { id: "card", membershipId: null, email: "active@example.com", paymentMethod: "pending_card", status: "requested", date: "2026-12-06", time: "10:00" },
  ];
  const linked = visitsForMember(member, visits);
  assert.deepEqual(linked.map((visit) => visit.id), ["v1", "v2", "old", "off"]);
  assert.deepEqual(monthUsage(linked, today), { month: "2026-12", used: 2 });
  assert.match(usageSentence(1, 1, today), /1 of 1 visit used in December 2026, including any carried over\. 0 left\./);
  assert.equal(onCalendar("requested"), true);
  assert.equal(onCalendar("completed"), false);
  assert.equal(entryKind({ membership_id: "m1", payment_method: "membership" }), "membership");
  assert.equal(entryKind({ payment_method: "invoice" }), "booking");
  assert.deepEqual(visitMoment({ requested_date: "2026-12-03", requested_time: "11:00", scheduled_date: "2026-12-04", scheduled_time: "13:00" }), {
    date: "2026-12-04",
    start: "13:00",
    end: "14:00",
  });
});

test("unused cuts carry over to later months", () => {
  const visits = [
    { status: "completed", date: "2026-10-03" },
    { status: "cancelled", date: "2026-11-02" },
    { status: "scheduled", date: "2026-12-04" },
  ];
  // Two a month since October: 6 earned through December, 1 used before December.
  assert.deepEqual(carryoverUsage(visits, "2026-12-20", 2), { used: 1, allowed: 5, carried: 3 });
  assert.deepEqual(carryoverUsage([], "2026-12-20", 2), { used: 0, allowed: 2, carried: 0 });
  assert.deepEqual(carryoverUsage([{ status: "completed", date: "2026-11-01" }, { status: "completed", date: "2026-11-09" }], "2026-12-01", 2), { used: 0, allowed: 2, carried: 0 });
});
