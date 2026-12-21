import { site, siteUrl } from "@/content/site";
import { formatDollars } from "@/content/pricing";

export type EventInvoice = {
  id: string;
  organization: string | null;
  contactName: string;
  eventDate: string | null;
  eventLocation: string | null;
  guestCount: number | null;
  packageName: string | null;
  amountCents: number;
  payUrl: string;
  issued: string;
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
  const billTo = invoice.organization || invoice.contactName;
  const service = invoice.packageName || "Event grooming service";
  const when = longDate(invoice.eventDate);
  const subject = `Invoice ${number} from ${site.name}: ${total} for ${billTo}${invoice.eventDate ? ` on ${when}` : ""}`;
  const details = [
    ["Event date", when],
    ["Location", invoice.eventLocation || ""],
    ["Guests", invoice.guestCount ? String(invoice.guestCount) : ""],
  ].filter(([, value]) => value);

  const text = [
    `Hi ${invoice.contactName},`,
    "",
    `Here is your invoice from ${site.name}.`,
    "",
    `Invoice ${number}, issued ${longDate(invoice.issued)}`,
    `Bill to: ${billTo}`,
    ...details.map(([label, value]) => `${label}: ${value}`),
    `${service}: ${total}`,
    `Amount due: ${total}`,
    "",
    `Pay securely with Stripe: ${invoice.payUrl}`,
    "The link can be paid once. Your event is confirmed as soon as it is paid.",
    "",
    `Questions? Call or text ${site.phone} or write to ${site.email}.`,
    "",
    site.barber,
    site.dba,
  ].join("\n");

  const font = "'Inter',Helvetica,Arial,sans-serif";
  const display = "'Space Grotesk','Inter',Helvetica,Arial,sans-serif";
  const label = `font:600 11px/16px ${font};letter-spacing:1.5px;text-transform:uppercase;color:#f8c800`;
  const row = (left: string, right: string, strong = false) =>
    `<tr><td style="padding:12px 16px 12px 0;border-top:1px solid #2a2a2d;font:${strong ? "600" : "400"} 15px/22px ${font};color:${strong ? "#f5f3ee" : "#c9c6bf"}">${left}</td>` +
    `<td align="right" style="padding:12px 0;border-top:1px solid #2a2a2d;font:${strong ? "600" : "400"} 15px/22px ${font};color:#f5f3ee${strong ? ";white-space:nowrap" : ""}">${right}</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#0b0b0c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0b0b0c" style="background:#0b0b0c"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td align="center" style="padding:0 0 24px"><img src="${siteUrl()}/images/logo-email.png" width="200" alt="${esc(site.name)}" style="display:block;width:200px;height:auto;border:0"></td></tr>
<tr><td bgcolor="#161618" style="background:#161618;border:1px solid #2a2a2d;border-radius:24px;padding:32px 28px">
  <div style="${label}">Invoice ${number}</div>
  <h1 style="margin:8px 0 4px;font:700 34px/40px ${display};color:#f5f3ee;letter-spacing:-0.5px">${total} due</h1>
  <p style="margin:0 0 24px;font:400 15px/22px ${font};color:#a8a6a1">Issued ${esc(longDate(invoice.issued))}</p>
  <p style="margin:0 0 24px;font:400 16px/25px ${font};color:#f5f3ee">Hi ${esc(invoice.contactName)}, thanks for booking ${esc(site.nameLead)}. Here is your invoice. Your event is confirmed as soon as it is paid.</p>
  <div style="${label};margin-bottom:6px">Bill to</div>
  <p style="margin:0 0 20px;font:600 16px/24px ${font};color:#f5f3ee">${esc(billTo)}</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    ${details.map(([left, right]) => row(esc(left), esc(right))).join("\n    ")}
    ${row(esc(service), total, true)}
    <tr><td style="padding:16px 0 0;border-top:1px solid #f8c800;font:700 18px/24px ${display};color:#f5f3ee;white-space:nowrap">Amount due</td><td align="right" style="padding:16px 0 0;border-top:1px solid #f8c800;font:700 22px/24px ${display};color:#f8c800">${total}</td></tr>
  </table>
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 12px"><tr><td bgcolor="#f8c800" style="border-radius:999px;background:#f8c800">
    <a href="${esc(invoice.payUrl)}" style="display:inline-block;padding:15px 32px;font:700 16px/20px ${font};color:#0b0b0c;text-decoration:none;border-radius:999px">Pay ${total} now</a>
  </td></tr></table>
  <p style="margin:0;font:400 13px/20px ${font};color:#a8a6a1">Secure checkout by Stripe. The link can be paid once.</p>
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
