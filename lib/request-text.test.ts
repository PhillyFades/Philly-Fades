import assert from "node:assert/strict";
import test from "node:test";
import { requestText } from "./admin/reminder";

test("request text asks for a call when open and confirms when booked", () => {
  assert.equal(requestText("Ana Lee", "Fri, Jan 1", false), "Hi Ana, it's Mike from Philly Fades. I got your request for Fri, Jan 1. When's a good time to talk it through?");
  assert.match(requestText(" ", "Wed, Dec 30", true), /^Hi there, .*set for Wed, Dec 30\. Reply/);
});
