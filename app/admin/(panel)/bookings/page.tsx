import Link from "next/link";
import { Suspense } from "react";
import { PageHeading } from "@/components/admin/fields";
import { NewBookingDrawer } from "@/components/admin/NewRecords";
import { ServiceLegend, VisitCard } from "@/components/admin/VisitCard";
import { newYorkToday } from "@/lib/admin/dates";
import { EmptyState, Warning } from "@/components/admin/ui";
import { loadBookings } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { groupVisits, visitGroups } from "@/lib/admin/visit-groups";

export default function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; from?: string; to?: string; q?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted">Loading bookings…</p>}>
      <Bookings searchParams={searchParams} />
    </Suspense>
  );
}

async function Bookings({ searchParams }: { searchParams: Promise<{ status?: string; from?: string; to?: string; q?: string }> }) {
  const filters = await searchParams;
  const { rows, warning } = await loadBookings(filters);
  const today = newYorkToday();
  const weekEnd = new Date(Date.parse(`${today}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
  const groups = groupVisits(rows, today);
  return (
    <>
      <PageHeading
        title="Home visits"
        lede="Upcoming visits first. Tap the date for the visit and its dispatch log, the name for the client profile, and the address for directions."
        action={
          <div className="flex flex-wrap items-center gap-2">
          <NewBookingDrawer />
          <a href={adminPath("/dispatch-log")} className="inline-flex h-9 items-center rounded-lg border border-white/20 bg-white/5 px-3 text-sm font-medium text-white hover:bg-white/5">
            Download dispatch log
          </a>
          </div>
        }
      />
      <Warning message={warning} />
      <nav aria-label="Quick filters" className="mb-2 flex flex-wrap gap-2 text-sm">
        {[
          { label: "Today", status: "", from: today, to: today },
          { label: "Next 7 days", status: "", from: today, to: weekEnd },
          { label: "Needs confirming", status: "new", from: "", to: "" },
          { label: "All", status: "", from: "", to: "" },
        ].map(({ label, ...preset }) => {
          const query = new URLSearchParams(Object.entries(preset).filter(([, value]) => value)).toString();
          const current = !filters.q && (filters.status || "") === preset.status && (filters.from || "") === preset.from && (filters.to || "") === preset.to;
          return (
            <Link
              key={label}
              href={adminPath(`/bookings${query ? `?${query}` : ""}`)}
              aria-current={current ? "page" : undefined}
              className={`inline-flex min-h-9 items-center rounded-full border px-3 font-medium ${current ? "border-sun bg-sun text-ink" : "border-white/20 bg-white/5 text-white hover:border-gold"}`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      <form className="mb-4 grid grid-cols-2 items-end gap-2 rounded-xl border border-line bg-card p-3 sm:grid-cols-4" action={adminPath("/bookings")}>
        <input type="search" name="q" defaultValue={filters.q || ""} placeholder="Name, phone, email or address" aria-label="Search home visits" className="col-span-2 sm:col-span-4" />
        <label className="text-xs text-muted">
          Status
          <select name="status" defaultValue={filters.status || ""} className="mt-1">
            <option value="">Any</option>
            <option value="new">New</option>
            <option value="open">Not done yet</option>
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
        <button type="submit" className="inline-flex h-9 items-center justify-center rounded-lg border border-white/20 bg-white/5 px-3 text-sm font-medium text-white hover:border-gold">
          Show
        </button>
      </form>
      {rows.length ? null : <EmptyState>No home visits match this filter.</EmptyState>}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">
          {rows.length} {rows.length === 1 ? "visit" : "visits"}
          {filters.q?.trim() ? ` matching “${filters.q.trim()}”` : ""}
        </p>
        <ServiceLegend />
      </div>
      {visitGroups.map((group) =>
        groups[group.id].length ? (
          <section key={group.id} className="mb-8">
            <h2 className="mb-3 font-display text-2xl leading-none">
              {group.title} <span className="font-sans text-base text-muted">{groups[group.id].length}</span>
            </h2>
            {group.id === "unmarked" ? <p className="mb-3 text-sm text-gold">The date has passed. Open each one and mark it done or cancelled.</p> : null}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {groups[group.id].map((row) => (
                <VisitCard key={row.id} row={row} />
              ))}
            </div>
          </section>
        ) : null,
      )}
    </>
  );
}
