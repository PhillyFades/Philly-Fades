import assert from "node:assert/strict";
import test from "node:test";
import { eventInvoiceEmail, invoiceNumber } from "./invoice-email";

const base = {
  id: "3f2a9c10-aaaa-bbbb-cccc-000000000000",
  organization: "Acme <Corp>",
  contactName: "Jordan",
  eventDate: "2027-01-15",
  eventLocation: "1 Market St",
  guestCount: 80,
  packageName: "Barber + nails",
  amountCents: 400000,
  payUrl: "https://buy.stripe.com/test_123",
  issued: "2026-12-21",
};

test("the invoice escapes client text and carries the pay link", () => {
  const mail = eventInvoiceEmail(base);
  assert.equal(invoiceNumber(base.id), "PF-3F2A9C10");
  assert.match(mail.html, /Acme &lt;Corp&gt;/);
  assert.doesNotMatch(mail.html, /<Corp>/);
  assert.match(mail.html, /href="https:\/\/buy\.stripe\.com\/test_123"/);
  assert.match(mail.text, /Amount due: \$4,000/);
});

test("the invoice refuses a pay link that is not https", () => {
  assert.throws(() => eventInvoiceEmail({ ...base, payUrl: "javascript:alert(1)" }));
});
