import assert from "node:assert/strict";
import test from "node:test";
import { deleteBlocker } from "./admin/clients";

test("delete is blocked by payments and live Stripe plans only", () => {
  assert.equal(deleteBlocker([{ payment_status: "none" }, { payment_status: "card_on_file" }], []), "");
  assert.match(deleteBlocker([{ payment_status: "paid" }], []), /charged/);
  assert.match(deleteBlocker([], [{ status: "active", stripe_subscription_id: "sub_1" }]), /Stripe/);
  assert.equal(deleteBlocker([], [{ status: "cancelled", stripe_subscription_id: "sub_1" }, { status: "pending", stripe_subscription_id: null }]), "");
});
