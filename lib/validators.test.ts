import assert from "node:assert/strict";
import test from "node:test";
import { fieldMax, validateBooking, validateEvent, validateMembership } from "./validators";

// The forms validate in the browser, then send the parsed value to the server, which validates it again.
// Every answer must survive that second pass.
const base = {
  clientName: "Test Person",
  clientPhone: "215-555-0100",
  clientEmail: "test@example.com",
  requestedDate: "2099-06-15",
  requestedTime: "14:00",
  addressLine1: "200 Bridge St",
  city: "Phoenixville",
  state: "PA",
  zip: "19460",
  qualifyingReason: "chronic_illness",
  serviceAddressType: "hospital_room",
  eligibilityConfirmed: "true",
  feePlan: "single_house_call",
};

for (const [isVeteran, hasDisability] of [["yes", "yes"], ["no", "no"], ["", "prefer_not_to_say"], ["no", ""]]) {
  test(`booking survives a second pass: veteran "${isVeteran}", disability "${hasDisability}"`, () => {
    const first = validateBooking({ ...base, isVeteran, hasDisability });
    assert.ok(first.ok, JSON.stringify(!first.ok && first.fieldErrors));
    const second = validateBooking(first.value);
    assert.ok(second.ok, JSON.stringify(!second.ok && second.fieldErrors));
    assert.deepEqual(second.value, first.value);
  });
}

test("care plan intake survives a second pass", () => {
  const raw = {
    fullName: "Test Person",
    email: "test@example.com",
    phone: "215-555-0100",
    tierId: "the-lineup",
    firstVisitDate: "2099-06-15",
    firstVisitTime: "14:00",
    addressLine1: "200 Bridge St",
    city: "Phoenixville",
    state: "PA",
    zip: "19460",
    qualifyingReason: "chronic_illness",
    serviceAddressType: "private_residence",
    eligibilityConfirmed: "true",
    billingConsent: "true",
    isVeteran: "no",
    hasDisability: "no",
  };
  const first = validateMembership(raw);
  assert.ok(first.ok, JSON.stringify(!first.ok && first.fieldErrors));
  const second = validateMembership(first.value);
  assert.ok(second.ok, JSON.stringify(!second.ok && second.fieldErrors));
});

const eventBase = {
  requestType: "community-event",
  detail: "private",
  contactName: "Ann Lee",
  organization: "Lee wedding",
  email: "ann@example.com",
  phone: "215-555-0100",
  eventDate: "2099-06-15",
  guestCount: "40",
  addressLine1: "200 Bridge St",
  city: "Phoenixville",
  state: "PA",
  zip: "19460",
};

test("one slot needs no arrangement, two slots do", () => {
  const one = validateEvent({ ...eventBase, slotCount: "1", requestType: "youth", detail: "school" });
  assert.ok(one.ok, JSON.stringify(!one.ok && one.fieldErrors));
  assert.equal(one.value.slotArrangement, "back_to_back");
  const two = validateEvent({ ...eventBase, slotCount: "2", requestType: "youth", detail: "school" });
  assert.ok(!two.ok && two.fieldErrors.slotArrangement);
});

test("event organization is optional and falls back to the contact name", () => {
  const result = validateEvent({ ...eventBase, organization: "", slotCount: "1", requestType: "youth", detail: "school" });
  assert.ok(result.ok, JSON.stringify(!result.ok && result.fieldErrors));
  assert.equal(result.value.organization, "Ann Lee");
});

test("event request survives a second pass", () => {
  const first = validateEvent({ ...eventBase, slotCount: "2", slotArrangement: "concurrent", requestType: "youth", detail: "school" });
  assert.ok(first.ok, JSON.stringify(!first.ok && first.fieldErrors));
  const second = validateEvent(first.value);
  assert.ok(second.ok, JSON.stringify(!second.ok && second.fieldErrors));
  assert.deepEqual(second.value, first.value);
});

test("event with services needs a time frame and derives its slots", () => {
  const missing = validateEvent({ ...eventBase, services: "both" });
  assert.ok(!missing.ok);
  assert.deepEqual(Object.keys(missing.fieldErrors).sort(), ["barberId", "crowd", "endTime", "startTime"]);
  const first = validateEvent({ ...eventBase, services: "both", barberId: "mike", crowd: "mix", startTime: "13:00", endTime: "18:00", massage: "true", massageTable: "true" });
  assert.ok(first.ok, JSON.stringify(!first.ok && first.fieldErrors));
  assert.equal(first.value.slotCount, 2);
  assert.equal(first.value.massageTable, true);
  const second = validateEvent(first.value);
  assert.ok(second.ok);
  assert.deepEqual(second.value, first.value);
});

test("booking with no phone or email gives one shared contact message", () => {
  const result = validateBooking({ ...base, clientPhone: "", clientEmail: "" });
  assert.equal(result.ok, false);
  const errors = result.ok ? {} : result.fieldErrors;
  assert.equal(errors.clientPhone, errors.clientEmail);
  assert.match(errors.clientPhone ?? "", /phone number or an email/);
});

test("booking keeps text up to the same limit the form sets as maxLength", () => {
  const result = validateBooking({ ...base, notes: "x".repeat(fieldMax.notes + 50), clientName: "y".repeat(fieldMax.clientName + 5) });
  assert.ok(result.ok);
  if (!result.ok) return;
  assert.equal(result.value.notes.length, fieldMax.notes);
  assert.equal(result.value.clientName.length, fieldMax.clientName);
});
