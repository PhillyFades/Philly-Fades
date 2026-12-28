import assert from "node:assert/strict";
import test from "node:test";
import { audience, parseContacts, promoSms, smsSegments } from "./contacts";

test("reads an iPhone vCard export", () => {
  const vcf = "BEGIN:VCARD\r\nVERSION:3.0\r\nN:Lee;Ana;;;\r\nFN:Ana Lee\r\nitem1.TEL;type=CELL:(215) 555-0101\r\nEMAIL;type=INTERNET:Ana@Example.com\r\nEND:VCARD\r\nBEGIN:VCARD\r\nN:Ray;Bo;;;\r\nTEL:2155550102\r\nEND:VCARD\r\nBEGIN:VCARD\r\nFN:No way to reach\r\nEND:VCARD";
  assert.deepEqual(parseContacts(vcf), [
    { name: "Ana Lee", phone: "+12155550101", email: "ana@example.com" },
    { name: "Bo Ray", phone: "+12155550102", email: "" },
  ]);
});

test("reads a CSV with a header row, quoted cells and duplicates", () => {
  const csv = 'First Name,Last Name,Mobile Phone,E-mail Address\nAna,Lee,215-555-0101,\n"Bo, Jr",Ray,,bo@example.com\nAna,Again,+1 215 555 0101,\n';
  assert.deepEqual(parseContacts(csv), [
    { name: "Ana Lee", phone: "+12155550101", email: "" },
    { name: "Bo, Jr Ray", phone: "", email: "bo@example.com" },
  ]);
  assert.deepEqual(parseContacts("just,some,words\n1,2,3"), []);
});

test("the audience skips opt-outs and counts each person once", () => {
  const clients = [
    { name: "Ana", phone: "215-555-0101", email: "ana@example.com" },
    { name: "Cy", phone: "215-555-0103", email: "" },
  ];
  const contacts = [
    { id: "1", name: "Ana Lee", phone: "+12155550101", email: "", opted_out: false },
    { id: "2", name: "Cy", phone: "+12155550103", email: "", opted_out: true },
  ];
  const result = audience(clients, contacts);
  assert.deepEqual(result.everyone.map((row) => row.name), ["Ana Lee"]);
  assert.equal(result.texts.length, 1);
  assert.equal(result.emails[0]?.email, "ana@example.com");
  assert.equal(result.optedOut, 1);
  assert.match(promoSms("20% off this week."), /Reply STOP to opt out\.$/);
});

test("a client-only audience keeps opt-outs out and adds no uploaded contacts", () => {
  const due = [{ name: "Ana", phone: "215-555-0101", email: "" }, { name: "Cy", phone: "215-555-0103", email: "" }];
  const contacts = [
    { id: "1", name: "Bo", phone: "+12155550102", email: "", opted_out: false },
    { id: "2", name: "Cy", phone: "+12155550103", email: "", opted_out: true },
  ];
  // The same call loadEngage makes for "Clients due for a cut": only the opted-out uploads are passed.
  const result = audience(due, contacts.filter((row) => row.opted_out));
  assert.deepEqual(result.texts.map((row) => row.name), ["Ana"]);
});

test("sms segments follow the plain and unicode limits", () => {
  assert.equal(smsSegments("a".repeat(160)), 1);
  assert.equal(smsSegments("a".repeat(161)), 2);
  assert.equal(smsSegments("a".repeat(307)), 3);
  assert.equal(smsSegments("’".repeat(70)), 1);
  assert.equal(smsSegments("Hi 🎄" + "a".repeat(70)), 2);
});
