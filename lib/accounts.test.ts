import assert from "node:assert/strict";
import test from "node:test";
import { bookingDefaults, exactly, type ClientAccount } from "./accounts";

test("exactly escapes ilike wildcards so one email cannot match another", () => {
  assert.equal(exactly("a_b%c@x.com"), "a\\_b\\%c@x.com");
  assert.equal(exactly("plain@x.com"), "plain@x.com");
});

test("booking defaults carry the saved profile and drop unknown intake values", () => {
  const account = { email: "a@x.com", name: "Ana Lee", phone: "2155550100", addressLine1: "1 Main St", addressLine2: "", city: "Philadelphia", state: "PA", zip: "19121", reason: "post_surgical", addressType: "spaceship" } as ClientAccount;
  const defaults = bookingDefaults(account);
  assert.equal(defaults.name, "Ana Lee");
  assert.equal(defaults.line1, "1 Main St");
  assert.equal(defaults.reason, "post_surgical");
  assert.equal(defaults.addressType, "");
});
