import { demographics } from "@/content/site";
import { formatWhen } from "@/lib/admin/dates";
import type { BookingRow } from "@/lib/admin/data";

export function personLabel(id: string | null | undefined) {
  if (!id) return "";
  return demographics.find((item) => item.id === id)?.label ?? id.replaceAll("_", " ");
}

export function visitPlace(row: Pick<BookingRow, "address_line1" | "address_line2" | "city" | "state" | "zip" | "service_address" | "service_county">) {
  const street = [row.address_line1, row.address_line2].filter(Boolean).join(", ");
  const city = row.city ? `${row.city}, ${[row.state, row.zip].filter(Boolean).join(" ")}` : [row.state, row.zip].filter(Boolean).join(" ");
  const line = street && city ? `${street}, ${city}` : row.service_address;
  return { line, county: row.service_county };
}

export function visitWhen(row: Pick<BookingRow, "requested_date" | "requested_time" | "scheduled_date" | "scheduled_time">) {
  const requested = formatWhen(row.requested_date, row.requested_time);
  const scheduled = row.scheduled_date ? formatWhen(row.scheduled_date, row.scheduled_time) : "";
  if (scheduled && scheduled !== requested) return { primary: scheduled, note: `Requested ${requested}` };
  if (scheduled) return { primary: scheduled, note: "Scheduled" };
  return { primary: requested, note: "Requested" };
}

const payments: Record<string, string> = {
  pending_card: "Card, not charged yet",
  invoice: "Invoice",
  voucher: "Voucher",
  membership: "Membership",
  sponsor: "Sponsor",
};

export function paymentLabel(method: string) {
  return payments[method] ?? method.replaceAll("_", " ");
}
