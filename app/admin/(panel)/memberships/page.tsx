import Link from "next/link";
import { Suspense } from "react";
import { PageHeading, RecordCard, RecordGrid } from "@/components/admin/fields";
import { StatusBadge, Warning } from "@/components/admin/ui";
import { newYorkToday } from "@/lib/admin/dates";
import { loadBookings, loadMemberships } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { monthUsage, usageSentence, visitMoment, visitsAllowed, visitsForMember } from "@/lib/schedule";

export default function MembershipsPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading memberships…</p>}>
      <Memberships />
    </Suspense>
  );
}

async function Memberships() {
  const [{ rows, warning }, bookings] = await Promise.all([loadMemberships(), loadBookings({})]);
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
      <PageHeading title="Memberships" lede="In-home plans and the visits they have left. Each visit is also on the calendar." />
      <Warning message={warning} />
      <RecordGrid>
        {rows.map((row) => {
          const linked = visitsForMember(row, stamps);
          const allowed = visitsAllowed(row.tier_id, null, row.visits_per_month);
          const used = monthUsage(linked, today).used;
          return (
          <RecordCard key={row.id}>
            <div className="flex items-start justify-between gap-2">
              <Link href={adminPath(`/memberships/${row.id}`)} className="font-display text-xl leading-none text-sun underline decoration-sun decoration-2 underline-offset-4">
                {row.full_name}
              </Link>
              <StatusBadge status={row.status} />
            </div>
            <p className="mt-2 text-sm text-white">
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
