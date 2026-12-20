import assert from "node:assert/strict";
import test from "node:test";
import { relativeDay } from "./admin/dates";

test("visit dates read as days from today", () => {
  const today = "2026-12-20";
  assert.equal(relativeDay("2026-12-20", today), "Today");
  assert.equal(relativeDay("2026-12-21", today), "Tomorrow");
  assert.equal(relativeDay("2026-12-19", today), "Yesterday");
  assert.equal(relativeDay("2027-01-02", today), "In 13 days");
  assert.equal(relativeDay("2026-12-15", today), "5 days ago");
  assert.equal(relativeDay("", today), "");
});
