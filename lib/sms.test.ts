import assert from "node:assert/strict";
import test from "node:test";
import { readTwilioEnv, sendVisitSms, smsText, toE164 } from "./sms";

test("phone numbers become US E.164", () => {
  assert.equal(toE164("(267) 699-7633"), "+12676997633");
  assert.equal(toE164("1-267-699-7633"), "+12676997633");
  assert.equal(toE164("699-7633"), null);
});

test("texts carry the setup note except on cancel", () => {
  const notice = { date: "2026-12-10", time: "14:00" };
  assert.match(smsText(notice, "confirmed"), /closed, sanitized kit/);
  assert.match(smsText(notice, "confirmed"), /Reply STOP/);
  assert.equal(smsText(notice, "cancelled").includes("sanitized"), false);
});

test("Twilio needs a sid, token, and a sender", () => {
  assert.equal(readTwilioEnv({ TWILIO_ACCOUNT_SID: "AC1", TWILIO_AUTH_TOKEN: "t" }), null);
  assert.ok(readTwilioEnv({ TWILIO_ACCOUNT_SID: "AC1", TWILIO_AUTH_TOKEN: "t", TWILIO_FROM_NUMBER: "+12155550100" }));
});

test("a text posts to the Twilio messages endpoint", async () => {
  let seen: { url: string; body: string } | null = null;
  const fetchImpl = (async (url: string, init: RequestInit) => {
    seen = { url, body: String(init.body) };
    return new Response("{}", { status: 201 });
  }) as unknown as typeof fetch;
  const sent = await sendVisitSms(
    { phone: "267-699-7633", date: "2026-12-10", time: "14:00" },
    "confirmed",
    { env: { TWILIO_ACCOUNT_SID: "AC1", TWILIO_AUTH_TOKEN: "t", TWILIO_FROM_NUMBER: "+12155550100" }, fetchImpl },
  );
  assert.equal(sent, true);
  assert.match(seen!.url, /Accounts\/AC1\/Messages\.json$/);
  assert.match(seen!.body, /To=%2B12676997633/);
});
