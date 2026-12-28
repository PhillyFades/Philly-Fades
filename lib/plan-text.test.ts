import assert from "node:assert/strict";
import test from "node:test";
import { planText } from "./admin/reminder";

test("plan text nudges payment, asks to book, or just greets", () => {
  assert.match(planText("Ana Lee", "The Rotation", { pending: true, left: 2 }), /^Hi Ana, .*Your care plan, The Rotation, starts once the first payment/);
  assert.match(planText("Ana", "The Lineup", { pending: false, left: 1 }), /You have 1 visit left .* What day works/);
  assert.match(planText("Ana", "The Lineup", { pending: false, left: 3 }), /3 visits left/);
  assert.match(planText("Ana", "The Residence", { pending: false, left: 4, paused: true }), /The Residence, is on pause\. Want to start it back up\?$/);
  assert.equal(planText(" ", "The Lineup", { pending: false, left: 0 }), "Hi there, it's Mike from Philly Fades. ");
});
