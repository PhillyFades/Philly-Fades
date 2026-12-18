import assert from "node:assert/strict";
import test from "node:test";
import { eventEstimate, eventHours, nailTechs } from "./event-pricing";

test("event hours", () => {
  assert.equal(eventHours("14:00", "18:30"), 4.5);
  assert.equal(eventHours("18:00", "14:00"), null);
  assert.equal(eventHours("", "14:00"), null);
});

test("nail techs scale with the crowd and stop at three", () => {
  // 30 guests, mostly women: 18 want nails; one tech does 12 in 4 hours, so two techs.
  assert.deepEqual(nailTechs(30, 4, "more_women"), { techs: 2, clients: 18, capacity: 24, overCap: false });
  assert.equal(nailTechs(10, 4, "more_men").techs, 1);
  const big = nailTechs(200, 2, "more_women");
  assert.equal(big.techs, 3);
  assert.equal(big.overCap, true);
});

test("estimate adds nails and massage, barber time stays quoted", () => {
  const estimate = eventEstimate({ services: "both", massage: true, guests: 30, start: "14:00", end: "18:00", crowd: "more_women" });
  assert.ok(estimate);
  assert.equal(estimate.barber, true);
  assert.equal(estimate.nails?.cents, 2 * 8000 * 4);
  assert.equal(estimate.massage?.cents, 11000 * 4);
  assert.equal(estimate.massage?.capacity, 32);
  assert.equal(estimate.cents, 64000 + 44000);
  assert.equal(eventEstimate({ services: "barber", massage: false, guests: 30, start: "14:00", end: "18:00", crowd: "mix" })?.cents, 0);
});

test("service lines for the request notes", async () => {
  const { eventServiceLines } = await import("./event-pricing");
  const lines = eventServiceLines({ services: "nails", barberId: "", startTime: "13:00", endTime: "15:30", crowd: "more_women", massage: true, massageTable: true, guestCount: 20 });
  assert.ok(lines);
  assert.match(lines.text, /Time: 1:00 PM to 3:30 PM \(2.5 hours\)/);
  assert.match(lines.text, /Nails: 2 techs, about 12 guests, room for 14, \$400/);
  assert.match(lines.text, /massage table requested/);
  assert.equal(lines.cents, 40000 + 27500);
  assert.equal(eventServiceLines({ services: "", barberId: "", startTime: "", endTime: "", crowd: "", massage: false, massageTable: false, guestCount: 1 }), null);
});
