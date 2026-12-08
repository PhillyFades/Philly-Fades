import assert from "node:assert/strict";
import test from "node:test";
import { expireOpenCheckouts, handleStripeWebhook, renewalTerms, statusForSubscription, TERMS_VERSION } from "./billing";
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

test("a new payment link expires the care plan's earlier open links only", async () => {
  const expired: string[] = [];
  let listed: unknown = null;
  const fake = {
    checkout: {
      sessions: {
        list(params: unknown) {
          listed = params;
          return (async function* () {
            yield { id: "cs_old", client_reference_id: "plan-1" };
            yield { id: "cs_other", client_reference_id: "plan-2" };
          })();
        },
        async expire(id: string) {
          expired.push(id);
        },
      },
    },
  };
  await expireOpenCheckouts(fake as never, "plan-1", 1_000_000_000_000);
  assert.deepEqual(expired, ["cs_old"]);
  assert.deepEqual(listed, { status: "open", created: { gte: 1_000_000_000 - 86400 }, limit: 100 });
});
