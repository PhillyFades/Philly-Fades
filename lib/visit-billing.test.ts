import assert from "node:assert/strict";
import test from "node:test";
import { cardLinkToken, validCardLinkToken } from "./visit-billing";

test("a card link only opens for the visit it was made for", () => {
  process.env.ADMIN_DEVICE_SECRET = "test-secret-at-least-16";
  const token = cardLinkToken("visit-a");
  assert.ok(validCardLinkToken("visit-a", token));
  assert.equal(validCardLinkToken("visit-b", token), false);
  assert.equal(validCardLinkToken("visit-a", ""), false);
});
