import assert from "node:assert/strict";
import test from "node:test";
import { pendingLabel } from "./admin/pending-label";

test("busy label follows the button's verb", () => {
  assert.equal(pendingLabel("Send"), "Sending…");
  assert.equal(pendingLabel("Text the offer"), "Sending…");
  assert.equal(pendingLabel("Delete"), "Deleting…");
  assert.equal(pendingLabel("Remove"), "Removing…");
  assert.equal(pendingLabel("Add slot"), "Saving…");
});
