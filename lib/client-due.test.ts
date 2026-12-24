import assert from "node:assert/strict";
import test from "node:test";
import { dueForCut } from "./admin/clients";
import { checkInText } from "./admin/reminder";

test("due for a cut: last visit 4+ weeks ago and nothing booked", () => {
  assert.equal(dueForCut({ last: "2026-11-25", next: "" }, "2026-12-23"), true);
  assert.equal(dueForCut({ last: "2026-11-26", next: "" }, "2026-12-23"), false);
  assert.equal(dueForCut({ last: "2026-10-01", next: "2026-12-28" }, "2026-12-23"), false);
  assert.equal(dueForCut({ last: "", next: "" }, "2026-12-23"), false);
});

test("check-in text greets by first name", () => {
  assert.match(checkInText("Ana Lee"), /^Hi Ana, it's Mike from Philly Fades\. /);
  assert.match(checkInText(" "), /^Hi there,/);
});
