import assert from "node:assert/strict";
import test from "node:test";
import { exactly } from "./accounts";

test("exactly escapes ilike wildcards so one email cannot match another", () => {
  assert.equal(exactly("a_b%c@x.com"), "a\\_b\\%c@x.com");
  assert.equal(exactly("plain@x.com"), "plain@x.com");
});
