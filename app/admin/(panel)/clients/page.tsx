import Link from "next/link";
import { Suspense } from "react";
import { PageHeading } from "@/components/admin/fields";
import { InviteClientDrawer, NewBookingDrawer, NewMembershipDrawer } from "@/components/admin/NewRecords";
import { EmptyState } from "@/components/admin/ui";
import { formatWhen } from "@/lib/admin/dates";
import { mapsUrl, telHref } from "@/lib/admin/clients";
import { loadClients } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { getPublicCatalog } from "@/lib/cms";

export default function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading clients…</p>}>
      <Clients searchParams={searchParams} />
    </Suspense>
  );
}

async function Clients({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const [all, catalog] = await Promise.all([loadClients(), getPublicCatalog()]);
  const needle = q.trim().toLowerCase();
  const digits = needle.replace(/\D/g, "");
  const rows = needle
    ? all.filter(
        (row) =>
          row.name.toLowerCase().includes(needle) ||
          row.email.toLowerCase().includes(needle) ||
          (digits.length >= 3 && row.phone.replace(/\D/g, "").includes(digits)),
      )
    : all;
  return (
    <>
      <PageHeading
        title="Clients"
        lede="Everyone who has booked a home visit or a care plan, grouped by email or phone. Open a name for their full profile. Add someone with New client to send them an account invite, or book their first visit or care plan."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <InviteClientDrawer />
            <NewBookingDrawer />
            <NewMembershipDrawer plans={catalog.plans} />
          </div>
        }
      />
      <form action={adminPath("/clients")} className="mb-4 flex gap-2 rounded-xl border border-[#e4dfd6] bg-white p-3">
        <input type="search" name="q" defaultValue={q} placeholder="Search by name, phone or email" className="flex-1" aria-label="Search clients" />
        <button type="submit" className="inline-flex h-9 items-center rounded-lg bg-[#1c1915] px-3 text-sm font-medium text-white">
          Search
        </button>
      </form>
      {rows.length ? null : <EmptyState>{needle ? "No clients match that search." : "No clients yet."}</EmptyState>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => {
          const tel = telHref(row.phone);
          return (
            <li key={row.key} className="rounded-2xl border border-white/70 bg-white p-4">
              <Link
                href={adminPath(`/clients/${row.key}`)}
                className="text-base font-semibold text-[#1c1915] underline decoration-[#d9d1c3] underline-offset-4 hover:decoration-[#1c1915]"
              >
                {row.name || "Unnamed client"}
              </Link>
              <div className="mt-1 flex flex-wrap gap-x-3 text-sm">
                {tel ? (
                  <a href={tel} className="py-1 text-[#8a5a12] hover:underline">
                    {row.phone}
                  </a>
                ) : null}
                {row.email ? (
                  <a href={`mailto:${row.email}`} className="truncate py-1 text-[#8a5a12] hover:underline">
                    {row.email}
                  </a>
                ) : null}
              </div>
              {row.address ? (
                <a href={mapsUrl(row.address)} target="_blank" rel="noreferrer" className="mt-2 block text-sm leading-5 text-[#6b645c] hover:text-[#1c1915]">
                  {row.address}
                </a>
              ) : null}
              <p className="mt-3 border-t border-[#efeae1] pt-2 text-xs text-[#6b645c]">
                {row.visits} {row.visits === 1 ? "visit" : "visits"}
                {row.plans ? ` · ${row.plans} care ${row.plans === 1 ? "plan" : "plans"}` : ""}
                {row.last ? ` · Last ${formatWhen(row.last, null)}` : ""}
              </p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
