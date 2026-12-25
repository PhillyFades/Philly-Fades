import { Suspense } from "react";
import { PageHeading, RecordCard, RecordGrid, RecordName } from "@/components/admin/fields";
import { NewMembershipDrawer } from "@/components/admin/NewRecords";
import { EditClientDrawer } from "@/components/admin/EditClient";
import { EmptyState, StatusBadge, Warning } from "@/components/admin/ui";
import { formatWhen, newYorkToday, relativeDay } from "@/lib/admin/dates";
import { loadBookings, loadMemberships } from "@/lib/admin/data";
import { getPublicCatalog } from "@/lib/cms";
import { adminPath } from "@/lib/admin/path";
import { telHref } from "@/lib/admin/clients";
import { planText, smsHref } from "@/lib/admin/reminder";
import { formatDollars } from "@/content/pricing";
import { carryoverUsage, usageSentence, visitMoment, visitsAllowed, visitsForMember } from "@/lib/schedule";

export default function MembershipsPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading care plans…</p>}>
      <Memberships />
    </Suspense>
  );
}

async function Memberships() {
  const [{ rows, warning }, bookings, catalog] = await Promise.all([loadMemberships(), loadBookings({}), getPublicCatalog()]);
  const today = newYorkToday();
  const stamps = bookings.rows.map((row) => {
    const moment = visitMoment(row);
    return {
      id: row.id,
      membershipId: row.membership_id,
      email: row.client_email || "",
      paymentMethod: row.payment_method,
      status: row.status,
      date: moment.date,
      time: moment.start,
    };
  });
  // Active plans first, then ones waiting on payment, paused and cancelled; by name within each.
  const order = (status: string) => ({ active: 0, paused: 2, cancelled: 3 })[status] ?? 1;
  const sorted = [...rows].sort((a, b) => order(a.status) - order(b.status) || a.full_name.localeCompare(b.full_name));
  const count = (rank: number) => rows.filter((row) => order(row.status) === rank).length;
  const active = rows.filter((row) => row.status === "active");
  const monthly = active.reduce((sum, row) => sum + row.price_cents, 0);
  return (
    <>
      <PageHeading title="Care plans" lede="Tap a plan to see the plan and the visits left, including cuts carried over." action={<NewMembershipDrawer plans={catalog.plans} />} />
      <Warning message={warning} />
      {rows.length ? (
        <p className="mb-4 text-sm text-muted">
          <span className="text-white">
            {active.length} active · {formatDollars(monthly)} a month
          </span>
          {count(1) ? ` · ${count(1)} waiting on the first payment` : ""}
          {count(2) ? ` · ${count(2)} paused` : ""}
          {count(3) ? ` · ${count(3)} cancelled` : ""}
        </p>
      ) : (
        <EmptyState>No care plans yet.</EmptyState>
      )}
      <RecordGrid>
        {sorted.map((row) => {
          const linked = visitsForMember(row, stamps);
          const { used, allowed } = carryoverUsage(linked, today, visitsAllowed(row.tier_id, null, row.visits_per_month));
          const next = linked
            .filter((visit) => visit.date >= today && visit.status !== "cancelled" && visit.status !== "completed")
            .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
          return (
          <RecordCard key={row.id}>
            <div className="flex items-start justify-between gap-2">
              <RecordName href={adminPath(`/memberships/${row.id}`)}>{row.full_name}</RecordName>
              <span className="relative z-10 -mt-1.5 flex items-center gap-1">
                <StatusBadge status={row.status} />
                <EditClientDrawer client={{ name: row.full_name, phone: row.phone, email: row.email }} />
              </span>
            </div>
            <p className="mt-2 text-sm text-white">
              {row.tier_name} · {formatDollars(row.price_cents)}/mo
            </p>
            <p className="mt-1 text-sm text-muted">{usageSentence(used, allowed, today)}</p>
            {next ? (
              <p className="mt-1 text-sm text-white">
                Next visit {formatWhen(next.date, next.time)} <span className="text-muted">· {relativeDay(next.date, today)}</span>
              </p>
            ) : row.status === "active" && used < allowed ? (
              <p className="mt-1 text-sm font-medium text-[#ffb547]">No visit booked yet</p>
            ) : null}
            {telHref(row.phone) ? (
              <p className="relative z-10 mt-1 flex flex-wrap gap-x-4 self-start text-sm">
                <a href={telHref(row.phone)!} className="inline-flex min-h-9 items-center text-gold hover:underline">
                  Call {row.phone}
                </a>
                <a
                  href={smsHref(telHref(row.phone)!, planText(row.full_name, row.tier_name, { pending: order(row.status) === 1, left: row.status === "active" && !next ? allowed - used : 0 }))}
                  className="inline-flex min-h-9 items-center text-gold hover:underline"
                >
                  Text
                </a>
              </p>
            ) : null}
          </RecordCard>
          );
        })}
      </RecordGrid>
    </>
  );
}
