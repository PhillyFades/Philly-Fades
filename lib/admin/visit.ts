import { demographics } from "@/content/site";
import { formatWhen, relativeDay } from "@/lib/admin/dates";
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

export function visitWhen(
  row: Pick<BookingRow, "requested_date" | "requested_time" | "scheduled_date" | "scheduled_time">,
  today?: string,
) {
  const requested = formatWhen(row.requested_date, row.requested_time);
  const scheduled = row.scheduled_date ? formatWhen(row.scheduled_date, row.scheduled_time) : "";
  const day = relativeDay(row.scheduled_date || row.requested_date, today);
  const note = (text: string) => [day, text].filter(Boolean).join(" · ");
  if (scheduled && scheduled !== requested) return { primary: scheduled, note: note(`Requested ${requested}`) };
  if (scheduled) return { primary: scheduled, note: day || "Scheduled" };
  return { primary: requested, note: note("Requested time") };
}
