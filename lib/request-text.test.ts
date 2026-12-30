import assert from "node:assert/strict";
import test from "node:test";
import { paymentLinkText, requestText, staffEventText } from "./admin/reminder";

test("request text asks for a call when open and confirms when booked", () => {
  assert.equal(requestText("Ana Lee", "Fri, Jan 1", false), "Hi Ana, it's Mike from Philly Fades. I got your request for Fri, Jan 1. When's a good time to talk it through?");
  assert.match(requestText(" ", "Wed, Dec 30", true), /^Hi there, .*set for Wed, Dec 30\. Reply/);
  assert.match(requestText("Ana", "Sat, Jan 2 · 10:00 AM", true), /set for Sat, Jan 2 at 10:00 AM\./);
});

test("payment link text names the day and carries the link", () => {
  assert.equal(paymentLinkText("Ana Lee", "Sat, Jan 2", "https://buy.stripe.com/x"), "Hi Ana, it's Mike from Philly Fades. Here's the payment link for Sat, Jan 2: https://buy.stripe.com/x");
});

test("staff event text names the event and leaves room to finish", () => {
  assert.equal(staffEventText("Adora Price", "Community pop-up", "Thu, Dec 31"), "Hi Adora, it's Mike from Philly Fades. About the community pop-up on Thu, Dec 31: ");
});
