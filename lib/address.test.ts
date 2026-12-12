import assert from "node:assert/strict";
import test from "node:test";
import { splitUnit } from "./address";

test("splitUnit pulls the unit off a typed street address", () => {
  assert.deepEqual(splitUnit("3366 S Main Rd unit a"), { street: "3366 S Main Rd", unit: "a" });
  assert.deepEqual(splitUnit("100 Market St, Apt. 4B"), { street: "100 Market St", unit: "4B" });
  assert.deepEqual(splitUnit("100 Market St #12"), { street: "100 Market St", unit: "12" });
  assert.deepEqual(splitUnit("1 Suite Ave"), { street: "1 Suite Ave", unit: "" });
  assert.deepEqual(splitUnit("3366 S Stewart"), { street: "3366 S Stewart", unit: "" });
  assert.deepEqual(splitUnit("200 Unity St"), { street: "200 Unity St", unit: "" });
});
