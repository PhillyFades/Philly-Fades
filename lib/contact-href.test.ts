import assert from "node:assert/strict";
import test from "node:test";
import { contactHref } from "./admin/clients";

test("referrer contact becomes a call or mail link only when it is one", () => {
  assert.equal(contactHref("(215) 555-0100"), "tel:+12155550100");
  assert.equal(contactHref(" coordinator@example.com "), "mailto:coordinator@example.com");
  assert.equal(contactHref("ask for Jo at the front desk"), null);
  assert.equal(contactHref(""), null);
  assert.equal(contactHref(null), null);
});
