import { csvFile } from "@/lib/admin/csv";
import { loadClients } from "@/lib/admin/data";

// Everyone on the Clients page, for Mike's own contact list or a mail merge.
export async function GET() {
  const clients = await loadClients();
  const body = csvFile(
    ["Name", "Phone", "Email", "Address", "Visits", "Care plans", "Next visit", "Last visit"],
    clients.map((row) => [row.name, row.phone, row.email, row.address, row.visits, row.plans, row.next, row.last]),
  );
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="clients-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
