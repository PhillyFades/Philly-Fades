import assert from "node:assert/strict";
import test from "node:test";
import { pairPhotos } from "./gallery-order";

test("gallery puts one post then two photos, and keeps every item", () => {
  assert.deepEqual(pairPhotos(["P1", "P2"], ["a", "b", "c", "d", "e"]), ["P1", "a", "b", "P2", "c", "d", "e"]);
  assert.deepEqual(pairPhotos(["P1", "P2", "P3"], ["a"]), ["P1", "a", "P2", "P3"]);
  assert.deepEqual(pairPhotos([], ["a", "b", "c"]), ["a", "b", "c"]);
});
