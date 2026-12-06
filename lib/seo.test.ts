import assert from "node:assert/strict";
import test from "node:test";
import { businessJsonLd, homeDescription, indexablePaths } from "./seo";

test("the homepage description fits a search snippet", () => {
  assert.ok(homeDescription.length <= 160, homeDescription);
  assert.match(homeDescription, /Philadelphia/);
  assert.match(homeDescription, /house call/i);
});

test("the sitemap lists public pages and leaves private ones out", () => {
  assert.ok(indexablePaths.includes("/"));
  assert.ok(indexablePaths.includes("/book"));
  assert.equal(indexablePaths.some((path) => path.includes("billing")), false);
  assert.equal(indexablePaths.some((path) => path.includes("confirmed")), false);
  assert.equal(indexablePaths.some((path) => path.startsWith("/admin")), false);
});

test("business details stay off the page until a phone or email is set", () => {
  const data = businessJsonLd({ url: "https://phillyfadesbuzzboxx.com" });
  const business = data["@graph"][0] as Record<string, unknown>;
  assert.equal(business["@type"], "BarberShop");
  assert.equal(business.telephone, undefined);
  assert.equal(business.email, undefined);
  assert.equal(business.image, "https://phillyfadesbuzzboxx.com/images/mobile-van.jpg");
});

test("a saved phone is included for local search", () => {
  const data = businessJsonLd({ url: "https://phillyfadesbuzzboxx.com/", phone: "215-555-0100" });
  const business = data["@graph"][0] as Record<string, unknown>;
  assert.equal(business.telephone, "215-555-0100");
  assert.equal(String(business.url).endsWith("/"), false);
});
