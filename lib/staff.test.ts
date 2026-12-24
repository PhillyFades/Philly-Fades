import assert from "node:assert/strict";
import test from "node:test";
import { matchStaff, nailTechsFromNotes, offerText, skillCoverage, skillsForNotes, type StaffRow } from "./staff";

const person = (id: string, skills: string[], extra: Partial<StaffRow> = {}): StaffRow => ({
  id, name: id, phone: "215-555-0100", email: null, skills, auto_offers: true, active: true, notes: null, ...extra,
});

test("event services become the skills to match", () => {
  assert.deepEqual(skillsForNotes("Services: Barber and nails + chair massage (full spa day)\nNails: 2 techs"), ["barber", "nails", "massage"]);
  assert.deepEqual(skillsForNotes("Services: Nails"), ["nails"]);
  assert.deepEqual(skillsForNotes("Sample record."), ["barber"]);
  assert.equal(nailTechsFromNotes("Nails: 2 techs, about 20 guests"), 2);
  assert.equal(nailTechsFromNotes(null), null);
});

test("only active, textable staff with a matching skill who were not offered yet", () => {
  const staff = [
    person("adora", ["barber", "cosmetology"]),
    person("rubin", ["eyebrows"]),
    person("nina", ["nails"]),
    person("off", ["nails"], { active: false }),
    person("nophone", ["nails"], { phone: "" }),
  ];
  assert.deepEqual(matchStaff(staff, ["nails"]).map((row) => row.id), ["nina"]);
  assert.deepEqual(matchStaff(staff, ["barber", "eyebrows"], ["adora"]).map((row) => row.id), ["rubin"]);
});

test("the offer names the nail tech count and leaves out the client's contact details", () => {
  const text = offerText(
    { id: "1", package_name: "Corporate event", event_date: "2027-01-09", city: "Philadelphia", guest_count: 40, notes: "Services: Nails\nNails: 3 techs", offered_staff: [] },
    ["nails"],
  );
  assert.match(text, /Nails \(3 techs\)/);
  assert.match(text, /in Philadelphia/);
  assert.match(text, /Reply STOP/);
});

test("skill coverage counts only people taking gigs", () => {
  const coverage = skillCoverage([
    { skills: ["barber", "nails"], active: true },
    { skills: ["barber"], active: false },
  ]);
  assert.deepEqual(
    coverage.map((skill) => [skill.id, skill.count]),
    [["barber", 1], ["cosmetology", 0], ["nails", 1], ["eyebrows", 0], ["massage", 0]],
  );
});
