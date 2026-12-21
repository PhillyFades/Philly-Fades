import assert from "node:assert/strict";
import test from "node:test";
import { eventInvoiceEmail, invoiceNumber } from "./invoice-email";

const base = {
  id: "3f2a9c10-aaaa-bbbb-cccc-000000000000",
  contactName: "Jordan <Lee>",
  amountCents: 400000,
  dueDate: "2027-01-15",
  payUrl: "https://buy.stripe.com/test_123",
};

test("the invoice escapes client text and carries the pay link", () => {
  const mail = eventInvoiceEmail(base);
  assert.equal(invoiceNumber(base.id), "PF-3F2A9C10");
  assert.match(mail.html, /Jordan &lt;Lee&gt;/);
  assert.doesNotMatch(mail.html, /<Lee>/);
  assert.match(mail.text, /Due date: Friday, January 15, 2027/);
  assert.match(mail.html, /href="https:\/\/buy\.stripe\.com\/test_123"/);
  assert.match(mail.text, /Amount due: \$4,000/);
});

test("the invoice refuses a pay link that is not https", () => {
  assert.throws(() => eventInvoiceEmail({ ...base, payUrl: "javascript:alert(1)" }));
});
