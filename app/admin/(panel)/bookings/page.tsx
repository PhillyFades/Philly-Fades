import Link from "next/link";
import { Suspense } from "react";
import { PageHeading, RecordCard, RecordGrid } from "@/components/admin/fields";
import { StatusBadge, Warning } from "@/components/admin/ui";
import { loadBookings } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { visitPlace, visitWhen } from "@/lib/admin/visit";

export default function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; from?: string; to?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted">Loading bookings…</p>}>
      <Bookings searchParams={searchParams} />
    </Suspense>
  );
}

async function Bookings({ searchParams }: { searchParams: Promise<{ status?: string; from?: string; to?: string }> }) {
  const filters = await searchParams;
  const { rows, warning } = await loadBookings(filters);
  return (
    <>
      <PageHeading title="House calls" lede="Who, what, where, and when for each visit." />
      <Warning message={warning} />
      <form className="mb-4 grid grid-cols-2 items-end gap-2 sm:grid-cols-4" action={adminPath("/bookings")}>
        <label className="text-xs text-muted">
          Status
          <select name="status" defaultValue={filters.status || ""} className="mt-1">
            <option value="">Any</option>
            <option value="new">New</option>
            <option value="confirmed">Confirmed</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <label className="text-xs text-muted">
          From
          <input type="date" name="from" defaultValue={filters.from || ""} className="mt-1" />
        </label>
        <label className="text-xs text-muted">
          To
          <input type="date" name="to" defaultValue={filters.to || ""} className="mt-1" />
        </label>
        <button type="submit" className="inline-flex h-9 items-center justify-center rounded-full border border-white/20 px-3 text-sm">
          Filter
        </button>
      </form>
      <RecordGrid>
        {rows.map((row) => {
          const when = visitWhen(row);
          const place = visitPlace(row);
          return (
            <RecordCard key={row.id}>
              <div className="flex items-start justify-between gap-3">
                <Link href={adminPath(`/bookings/${row.id}`)} className="font-display text-2xl leading-none text-white underline decoration-white/30 decoration-2 underline-offset-4">
                  {row.client_name}
                </Link>
                <StatusBadge status={row.status} />
              </div>
              <dl className="mt-3 space-y-2">
                <Fact label="When" value={when.primary} note={when.note} />
                <Fact label="What" value={row.membership_id || row.payment_method === "membership" ? `${row.fee_plan} · Membership` : row.fee_plan} />
                <Fact label="Where" value={place.line} />
              </dl>
            </RecordCard>
          );
        })}
      </RecordGrid>
    </>
  );
}

function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-sm leading-5 text-white">
        {value}
        {note ? <span className="mt-0.5 block text-muted">{note}</span> : null}
      </dd>
    </div>
  );
}
