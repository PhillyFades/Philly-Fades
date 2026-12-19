import assert from "node:assert/strict";
import test from "node:test";
import { groupRequests } from "./admin/request-groups";

test("requests split into reply, booked and closed, in date order", () => {
  const today = "2026-12-19";
  const rows = [
    { id: "a", status: "requested", event_date: "2027-01-10" },
    { id: "b", status: "reviewing", event_date: "2026-12-30" },
    { id: "c", status: "scheduled", event_date: "2027-02-01", slots: [{ slot_date: "2026-12-22" }] },
    { id: "d", status: "confirmed", event_date: "2027-01-05" },
    { id: "e", status: "scheduled", event_date: "2026-12-01" },
    { id: "f", status: "declined", event_date: "2027-03-01" },
    { id: "g", status: "requested", event_date: null },
  ];
  const groups = groupRequests(rows, today);
  assert.deepEqual(groups.reply.map((row) => row.id), ["g", "b", "a"]);
  assert.deepEqual(groups.booked.map((row) => row.id), ["c", "d"]);
  assert.deepEqual(groups.closed.map((row) => row.id), ["f", "e"]);
});
