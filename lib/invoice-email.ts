import { site, siteUrl } from "@/content/site";
import { formatDollars } from "@/content/pricing";

export type EventInvoice = {
  id: string;
  contactName: string;
  amountCents: number;
  /** The event date: the invoice is due by then. Null means due on receipt. */
  dueDate: string | null;
  payUrl: string;
};

const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function invoiceNumber(id: string) {
  return `PF-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

function longDate(date: string | null) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return date || "";
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

/** The event invoice as a subject, a plain-text body and a dark, brand-yellow HTML body. */
export function eventInvoiceEmail(invoice: EventInvoice) {
  if (!/^https:\/\//.test(invoice.payUrl)) throw new Error("The payment link must be an https link.");
  const number = invoiceNumber(invoice.id);
  const total = formatDollars(invoice.amountCents);
  const due = invoice.dueDate ? longDate(invoice.dueDate) : "On receipt";
  const subject = `Invoice ${number} from ${site.name}: ${total} due ${invoice.dueDate ? `by ${due}` : "on receipt"}`;

  const text = [
    `Hi ${invoice.contactName},`,
    "",
    `Invoice ${number} from ${site.name}`,
    `Amount due: ${total}`,
    `Due date: ${due}`,
    "",
    `Pay securely with Stripe: ${invoice.payUrl}`,
    "",
    `Questions? Call or text ${site.phone} or write to ${site.email}.`,
    "",
    site.barber,
    site.dba,
  ].join("\n");

  const font = "'Inter',Helvetica,Arial,sans-serif";
  const display = "'Space Grotesk','Inter',Helvetica,Arial,sans-serif";
  const label = `font:600 11px/16px ${font};letter-spacing:1.5px;text-transform:uppercase;color:#f8c800`;
  const row = (left: string, right: string, color = "#f5f3ee") =>
    `<tr><td style="padding:14px 16px 14px 0;border-top:1px solid #2a2a2d;font:400 15px/22px ${font};color:#c9c6bf">${left}</td>` +
    `<td align="right" style="padding:14px 0;border-top:1px solid #2a2a2d;font:700 18px/22px ${display};color:${color}">${right}</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#0b0b0c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0b0b0c" style="background:#0b0b0c"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td align="center" style="padding:0 0 24px"><img src="${siteUrl()}/images/logo-email.png" width="200" alt="${esc(site.name)}" style="display:block;width:200px;height:auto;border:0"></td></tr>
<tr><td bgcolor="#161618" style="background:#161618;border:1px solid #2a2a2d;border-radius:24px;padding:32px 28px">
  <div style="${label}">Invoice ${number}</div>
  <h1 style="margin:8px 0 24px;font:700 34px/40px ${display};color:#f5f3ee;letter-spacing:-0.5px">Hi ${esc(invoice.contactName)}</h1>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    ${row("Amount due", total, "#f8c800")}
    ${row("Due date", esc(due))}
  </table>
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 12px"><tr><td bgcolor="#f8c800" style="border-radius:999px;background:#f8c800">
    <a href="${esc(invoice.payUrl)}" style="display:inline-block;padding:15px 32px;font:700 16px/20px ${font};color:#0b0b0c;text-decoration:none;border-radius:999px">Pay ${total} now</a>
  </td></tr></table>
  <p style="margin:0;font:400 13px/20px ${font};color:#a8a6a1">Secure checkout by Stripe.</p>
</td></tr>
<tr><td align="center" style="padding:24px 8px 0;font:400 13px/20px ${font};color:#a8a6a1">
  Questions? Call or text <a href="${site.phoneHref}" style="color:#f8c800;text-decoration:none">${site.phone}</a> or email <a href="mailto:${site.email}" style="color:#f8c800;text-decoration:none">${site.email}</a><br>
  ${esc(site.barber)} · ${esc(site.dba)}
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, text, html };
}
