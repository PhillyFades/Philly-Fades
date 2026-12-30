import assert from "node:assert/strict";
import test from "node:test";
import { mailHref, smsHref, visitReminder } from "./admin/reminder";

test("visit reminder greets by first name and names the time and place", () => {
  assert.equal(
    visitReminder("Ana Lee", "Mon, Dec 21 · 10:00 AM", "410 Sample St, Philadelphia, PA"),
    "Hi Ana, it's Mike from Philly Fades. Confirming your home visit on Mon, Dec 21 at 10:00 AM, at 410 Sample St, Philadelphia, PA. Reply here if anything changes.",
  );
  assert.match(visitReminder("  ", "Mon", ""), /^Hi there, .* visit on Mon\. Reply/);
  assert.equal(
    visitReminder("Pat Doe", "Mon", "", "Ana Lee"),
    "Hi Pat, it's Mike from Philly Fades. Confirming the home visit for Ana Lee on Mon. Reply here if anything changes.",
  );
});

test("reminder links encode the message", () => {
  assert.equal(smsHref("tel:+12155550111", "Hi & bye"), "sms:+12155550111?&body=Hi%20%26%20bye");
  assert.equal(mailHref("a@b.co", "Your visit", "Hi"), "mailto:a@b.co?subject=Your%20visit&body=Hi");
});
