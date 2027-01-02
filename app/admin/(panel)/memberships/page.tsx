import Link from "next/link";
import { Suspense } from "react";
import { PageHeading, RecordCard, RecordGrid, RecordName } from "@/components/admin/fields";
import { MemberVisitForm, NewMembershipDrawer } from "@/components/admin/NewRecords";
import { EditDrawer } from "@/components/admin/drawer";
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

export default function MembershipsPage({ searchParams }: { searchParams: Promise<{ show?: string; plan?: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading care plans…</p>}>
      <Memberships searchParams={searchParams} />
    </Suspense>
  );
}

async function Memberships({ searchParams }: { searchParams: Promise<{ show?: string; plan?: string }> }) {
  const { show, plan } = await searchParams;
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
  const sorted = [...rows]
    .sort((a, b) => order(a.status) - order(b.status) || a.full_name.localeCompare(b.full_name))
    .map((row) => {
      const linked = visitsForMember(row, stamps);
      const { used, allowed } = carryoverUsage(linked, today, visitsAllowed(row.tier_id, null, row.visits_per_month));
      const next = linked
        .filter((visit) => visit.date >= today && visit.status !== "cancelled" && visit.status !== "completed")
        .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
      return { row, used, allowed, next, needsVisit: row.status === "active" && !next && used < allowed };
    });
  const needVisit = sorted.filter((plan) => plan.needsVisit);
  const waiting = sorted.filter((plan) => order(plan.row.status) === 1);
  const shown = show === "visit" ? needVisit : show === "waiting" ? waiting : sorted;
  // ?plan= comes from the Prices page's head count, which leaves out cancelled plans.
  const onTier = plan ? shown.filter(({ row }) => row.tier_id === plan && row.status !== "cancelled") : shown;
  const tierName = plan ? rows.find((row) => row.tier_id === plan)?.tier_name : undefined;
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
      {rows.length ? (
        <nav aria-label="Care plan filters" className="mb-4 flex flex-wrap gap-2 text-sm">
          {[
            { label: `All plans (${rows.length})`, href: "/memberships", current: shown === sorted && !plan },
            { label: `Need a visit (${needVisit.length})`, href: "/memberships?show=visit", current: shown === needVisit },
            { label: `Waiting on payment (${waiting.length})`, href: "/memberships?show=waiting", current: shown === waiting },
          ].map((pill) => (
            <Link
              key={pill.href}
              href={adminPath(pill.href)}
              aria-current={pill.current ? "page" : undefined}
              className={`inline-flex min-h-9 items-center rounded-full border px-3 font-medium ${pill.current ? "border-sun bg-sun text-ink" : "border-white/20 bg-white/5 text-white hover:border-gold"}`}
            >
              {pill.label}
            </Link>
          ))}
        </nav>
      ) : null}
      {show === "visit" ? <p className="mb-3 text-sm text-muted">Active plans with visits left this month and nothing booked. Text them to pick a day.</p> : null}
      {show === "waiting" ? <p className="mb-3 text-sm text-muted">Signed up but the first payment has not come in. Text them to resend the payment link.</p> : null}
      {plan ? (
        <p className="mb-3 text-sm text-muted">
          Showing people on {tierName ?? "one plan"}, not counting cancelled.{" "}
          <Link href={adminPath(show ? `/memberships?show=${show}` : "/memberships")} className="text-sun hover:underline">
            Show every plan
          </Link>
        </p>
      ) : null}
      {rows.length && !onTier.length ? <EmptyState>{plan && shown.length ? "Nobody on this plan here." : show === "visit" ? "Every active plan with visits left has one booked." : "No plans are waiting on a payment."}</EmptyState> : null}
      <RecordGrid>
        {onTier.map(({ row, used, allowed, next, needsVisit }) => {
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
            {/* Visits only count on an active plan, so the others say what is holding them instead. */}
            <p className="mt-1 text-sm text-muted">
              {row.status === "active" ? usageSentence(used, allowed, today) : order(row.status) === 1 ? "Starts once the first payment comes in." : row.status === "paused" ? "On pause. Text to start it back up." : "Cancelled."}
            </p>
            {next ? (
              <p className="mt-1 text-sm text-white">
                Next visit {formatWhen(next.date, next.time)} <span className="text-muted">· {relativeDay(next.date, today)}</span>
              </p>
            ) : needsVisit ? (
              <p className="mt-1 text-sm font-medium text-[#ffb547]">No visit booked yet</p>
            ) : null}
            {needsVisit ? (
              <div className="relative z-10 mt-2 self-start">
                <EditDrawer title={`Add a visit for ${row.full_name}`} trigger="Add a visit" tone="primary">
                  <p className="mb-3 text-sm leading-5 text-muted">
                    {usageSentence(used, allowed, today)} The date has to be open and clear of other visits and events.
                  </p>
                  <MemberVisitForm id={row.id} />
                </EditDrawer>
              </div>
            ) : null}
            {telHref(row.phone) ? (
              <p className="relative z-10 mt-1 flex flex-wrap gap-x-4 self-start text-sm">
                <a href={telHref(row.phone)!} className="inline-flex min-h-9 items-center text-gold hover:underline">
                  Call {row.phone}
                </a>
                <a
                  href={smsHref(telHref(row.phone)!, planText(row.full_name, row.tier_name, { pending: order(row.status) === 1, paused: row.status === "paused", left: row.status === "active" && !next ? allowed - used : 0 }))}
                  aria-label={`Text ${row.full_name}`}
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
