import assert from "node:assert/strict";
import test from "node:test";
import { groupVisits } from "./admin/visit-groups";

test("home visits split into coming up, past not marked done, and closed", () => {
  const today = "2026-12-27";
  const rows = [
    { id: "a", status: "new", requested_date: "2027-01-02" },
    { id: "b", status: "scheduled", requested_date: "2026-12-20", scheduled_date: "2026-12-28" },
    { id: "c", status: "confirmed", requested_date: "2026-12-22" },
    { id: "d", status: "scheduled", requested_date: "2026-12-26" },
    { id: "e", status: "completed", requested_date: "2026-12-24" },
    { id: "f", status: "cancelled", requested_date: "2027-01-05" },
    { id: "g", status: "new", requested_date: "2026-12-27" },
  ];
  const groups = groupVisits(rows, today);
  assert.deepEqual(groups.upcoming.map((row) => row.id), ["g", "b", "a"]);
  assert.deepEqual(groups.unmarked.map((row) => row.id), ["d", "c"]);
  assert.deepEqual(groups.closed.map((row) => row.id), ["f", "e"]);
});
