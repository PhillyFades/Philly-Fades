import { Suspense } from "react";
import { PageHeading, RecordCard, RecordGrid, RecordName } from "@/components/admin/fields";
import { NewMembershipDrawer } from "@/components/admin/NewRecords";
import { EmptyState, StatusBadge, Warning } from "@/components/admin/ui";
import { newYorkToday } from "@/lib/admin/dates";
import { loadBookings, loadMemberships } from "@/lib/admin/data";
import { getPublicCatalog } from "@/lib/cms";
import { adminPath } from "@/lib/admin/path";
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
  return (
    <>
      <PageHeading title="Care plans" lede="Open a name to see the plan and the visits left, including cuts carried over." action={<NewMembershipDrawer plans={catalog.plans} />} />
      <Warning message={warning} />
      {rows.length ? null : <EmptyState>No care plans yet.</EmptyState>}
      <RecordGrid>
        {rows.map((row) => {
          const linked = visitsForMember(row, stamps);
          const { used, allowed } = carryoverUsage(linked, today, visitsAllowed(row.tier_id, null, row.visits_per_month));
          return (
          <RecordCard key={row.id}>
            <div className="flex items-start justify-between gap-2">
              <RecordName href={adminPath(`/memberships/${row.id}`)}>{row.full_name}</RecordName>
              <StatusBadge status={row.status} />
            </div>
            <p className="mt-2 text-sm text-[#1c1915]">
              {row.tier_name} · ${Math.round(row.price_cents / 100)}/mo
            </p>
            <p className="mt-1 text-sm text-muted">{usageSentence(used, allowed, today)}</p>
            <p className="mt-1 text-sm text-muted">{row.service_county}</p>
          </RecordCard>
          );
        })}
      </RecordGrid>
    </>
  );
}
