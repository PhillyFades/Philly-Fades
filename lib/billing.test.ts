import assert from "node:assert/strict";
import test from "node:test";
import { handleStripeWebhook, renewalTerms, statusForSubscription, TERMS_VERSION } from "./billing";
import { memberships } from "../content/pricing";

test("monthly terms state the price, the renewal, and how to cancel", () => {
  for (const plan of memberships) {
    const terms = renewalTerms(plan);
    assert.match(terms, /every month until you cancel/);
    assert.match(terms, /Cancel on the billing page/);
    assert.match(terms, new RegExp(plan.name));
    assert.match(terms, /\$\d+/);
    assert.match(terms, /Unused cuts carry over/);
    assert.match(terms, /half the booking total/);
  }
  assert.equal(TERMS_VERSION, "2026-12-06");
});

test("a failed or disputed subscription stops new visits", () => {
  assert.equal(statusForSubscription("active"), "active");
  assert.equal(statusForSubscription("past_due"), "paused");
  assert.equal(statusForSubscription("unpaid"), "paused");
  assert.equal(statusForSubscription("canceled"), "cancelled");
  assert.equal(statusForSubscription("incomplete"), "pending_payment");
});

test("a webhook without a signature is refused", async () => {
  const result = await handleStripeWebhook("{}", null);
  assert.equal(result.status, 400);
});
