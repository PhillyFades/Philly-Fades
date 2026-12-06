import { addressTypeLabel, licenses, reasonLabel } from "@/content/compliance";
import { requireAdmin } from "@/lib/admin/guard";

// Dispatch log export for a State Board inspection: one row per out-of-shop booking.
const columns = [
  ["Logged at", (row: Row) => row.created_at],
  ["Certified at", (row: Row) => row.attested_at || ""],
  ["Client name", (row: Row) => row.client_name],
  ["Service address", (row: Row) => row.service_address],
  ["Address type", (row: Row) => addressTypeLabel(str(row.service_address_type)) || str(row.service_address_type) || ""],
  ["Qualifying category", (row: Row) => reasonLabel(str(row.qualifying_reason)) || str(row.qualifying_reason) || ""],
  ["Visit date", (row: Row) => row.scheduled_date || row.requested_date || ""],
  ["Visit time", (row: Row) => row.scheduled_time || row.requested_time || ""],
  ["Status", (row: Row) => row.status],
  ["Barber", (row: Row) => row.barber_name || ""],
  ["Barber license", (row: Row) => row.barber_license || `${licenses.barber} (current license, not stamped at booking)`],
  ["Dispatched from", (row: Row) => row.dispatched_from || ""],
  ["Booked by", (row: Row) => (row.booking_on_behalf ? [row.referrer_name, row.referrer_organization].filter(Boolean).join(", ") : "Client")],
  ["Certification", (row: Row) => row.attestation_text || row.eligibility_basis || ""],
  ["Booking id", (row: Row) => row.id],
] as const;

type Row = Record<string, string | boolean | null> & {
  id: string;
  created_at: string;
  client_name: string;
  service_address: string;
  status: string;
};

function str(value: unknown) {
  return typeof value === "string" ? value : "";
}

function cell(value: unknown) {
  let text = String(value ?? "");
  // Keep spreadsheet apps from running a cell as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session.supabase) return new Response("Preview mode has no dispatch log.", { status: 404 });
  const { data, error } = await session.supabase.from("bookings").select("*").order("created_at", { ascending: false });
  if (error) return new Response("The dispatch log could not be read.", { status: 500 });
  const rows = (data ?? []) as Row[];
  const lines = [columns.map(([label]) => cell(label)).join(",")];
  for (const row of rows) lines.push(columns.map(([, read]) => cell(read(row))).join(","));
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="dispatch-log-${stamp}.csv"`,
      "cache-control": "no-store",
    },
  });
}
