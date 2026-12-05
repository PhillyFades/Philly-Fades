import assert from "node:assert/strict";
import test from "node:test";
import { canonicalHost, redirectHostPattern, redirectHosts } from "./site";

const host = new RegExp(`^${redirectHostPattern()}$`);

test("old Philly Fades hosts redirect, and the new apex does not", () => {
  for (const name of redirectHosts) assert.equal(host.test(name), true);
  assert.equal(host.test(canonicalHost), false);
  assert.equal(host.test("localhost"), false);
  assert.equal(host.test("philly-fades.vercel.app"), false);
  assert.equal(host.test("phillyfades.com.evil.example"), false);
  assert.equal(host.test("phillyfadesXcom"), false);
});
