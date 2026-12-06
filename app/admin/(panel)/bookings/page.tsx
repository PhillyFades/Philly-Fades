import { Suspense } from "react";
import { PageHeading, RecordCard, RecordGrid, RecordName } from "@/components/admin/fields";
import { EmptyState, StatusBadge, Warning } from "@/components/admin/ui";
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
      <PageHeading
        title="Visits & dispatch log"
        lede="Open a name to see the visit and its dispatch log. Filter when the list is longer than this week."
        action={
          <a href={adminPath("/dispatch-log")} className="inline-flex h-9 items-center rounded-lg border border-[#e4dfd6] bg-white px-3 text-sm font-medium text-[#1c1915] hover:bg-[#faf8f4]">
            Download dispatch log
          </a>
        }
      />
      <Warning message={warning} />
      <form className="mb-4 grid grid-cols-2 items-end gap-2 rounded-xl border border-[#e4dfd6] bg-white p-3 sm:grid-cols-4" action={adminPath("/bookings")}>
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
        <button type="submit" className="inline-flex h-9 items-center justify-center rounded-lg bg-[#1c1915] px-3 text-sm font-medium text-white">
          Show
        </button>
      </form>
      {rows.length ? null : <EmptyState>No house calls match this filter.</EmptyState>}
      <RecordGrid>
        {rows.map((row) => {
          const when = visitWhen(row);
          const place = visitPlace(row);
          return (
            <RecordCard key={row.id}>
              <div className="flex items-start justify-between gap-3">
                <RecordName href={adminPath(`/bookings/${row.id}`)}>{row.client_name}</RecordName>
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
      <dd className="text-sm leading-5 text-[#1c1915]">
        {value}
        {note ? <span className="mt-0.5 block text-muted">{note}</span> : null}
      </dd>
    </div>
  );
}
