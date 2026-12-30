import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { EditClientDrawer } from "@/components/admin/EditClient";
import { AdminField, AdminFields, PageHeading, ReadOnlyField, ReadOnlyGrid, yesNo } from "@/components/admin/fields";
import { StatusBadge } from "@/components/admin/ui";
import { formatDollars } from "@/content/pricing";
import { MemberVisitForm } from "@/components/admin/NewRecords";
import { openMemberBilling, saveMembership, sendPaymentLink } from "@/lib/admin/actions";
import { formatWhen, newYorkToday, relativeDay } from "@/lib/admin/dates";
import { loadBookings, loadMembership } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { mapsUrl, memberKey, telHref } from "@/lib/admin/clients";
import { planText, smsHref } from "@/lib/admin/reminder";
import { carryoverUsage, usageSentence, visitMoment, visitsAllowed, visitsForMember } from "@/lib/schedule";

export default function MembershipDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading the care plan…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}

const link = "inline-flex min-h-9 items-center text-gold hover:underline";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row, bookings] = await Promise.all([loadMembership(id), loadBookings({})]);
  if (!row) notFound();
  const status = row.status === "pending_payment" || row.status === "requested" ? "pending" : row.status;
  const today = newYorkToday();
  const linked = visitsForMember(
    row,
    bookings.rows.map((visit) => {
      const moment = visitMoment(visit);
      return {
        id: visit.id,
        membershipId: visit.membership_id,
        email: visit.client_email || "",
        paymentMethod: visit.payment_method,
        status: visit.status,
        date: moment.date,
        time: moment.start,
      };
    }),
  ).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const { used, allowed } = carryoverUsage(linked, today, visitsAllowed(row.tier_id, null, row.visits_per_month));
  const booked = linked.some((visit) => visit.date >= today && visit.status !== "cancelled" && visit.status !== "completed");
  // The same prefilled text as the plan's card on Care plans: a payment nudge, a restart ask or a booking ask.
  const text = planText(row.full_name, row.tier_name, { pending: status === "pending", paused: row.status === "paused", left: row.status === "active" && !booked ? allowed - used : 0 });
  return (
    <>
      <div className="flex gap-4 text-sm">
        <Link href={adminPath("/memberships")} className="inline-flex min-h-9 items-center text-sun hover:underline">
          ← All care plans
        </Link>
        <Link href={adminPath(`/clients/${memberKey(row)}`)} className="inline-flex min-h-9 items-center text-sun hover:underline">
          Client profile
        </Link>
      </div>
      <PageHeading
        title={
          <EditClientDrawer client={{ name: row.full_name, phone: row.phone, email: row.email }}>
            {row.full_name}
          </EditClientDrawer>
        }
        lede={`${row.tier_name} · ${formatDollars(row.price_cents)}/mo`}
        action={
          <EditDrawer title="Edit care plan">
            <AdminForm action={saveMembership}>
              <input type="hidden" name="id" value={row.id} />
              <AdminFields>
                <AdminField
                  label="Status"
                  name="status"
                  width="narrow"
                  defaultValue={status}
                  options={["pending", "active", "paused", "cancelled"].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))}
                />
                <AdminField label="Notes" name="admin_notes" defaultValue={row.admin_notes || ""} rows={3} span={3} />
              </AdminFields>
            </AdminForm>
          </EditDrawer>
        }
      />
      <ReadOnlyGrid>
        <ReadOnlyField label="Status" value={<StatusBadge status={row.status} />} />
        <ReadOnlyField label="Plan" value={row.tier_name} />
        {row.status === "active" ? <ReadOnlyField label="This month" value={usageSentence(used, allowed, today)} /> : null}
        <ReadOnlyField label="Price" value={`${formatDollars(row.price_cents)}/mo`} />
        <ReadOnlyField
          label="Phone"
          value={
            telHref(row.phone) ? (
              <span className="flex flex-wrap gap-x-4">
                <a href={telHref(row.phone)!} className={link}>{row.phone}</a>
                <a href={smsHref(telHref(row.phone)!, text)} className={link}>Text</a>
              </span>
            ) : row.phone
          }
        />
        <ReadOnlyField label="Email" value={row.email ? <a href={`mailto:${row.email}`} className={`${link} break-all`}>{row.email}</a> : null} wide />
        <ReadOnlyField label="County" value={row.service_county} />
        <ReadOnlyField label="Location" value={row.service_location?.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())} />
        <ReadOnlyField label="Eligibility confirmed" value={yesNo(row.eligibility_confirmed)} />
        <ReadOnlyField label="Veteran" value={yesNo(row.is_veteran)} />
        <ReadOnlyField label="Disability" value={row.has_disability?.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())} />
        <ReadOnlyField label="Address" value={row.service_address ? <a href={mapsUrl(row.service_address)} target="_blank" rel="noreferrer" className={link}>{row.service_address}</a> : null} wide />
        <ReadOnlyField label="Household notes" value={row.household_notes} wide />
        <ReadOnlyField label="Admin notes" value={row.admin_notes} wide />
      </ReadOnlyGrid>
      {status === "pending" ? (
        <section className="mt-8 max-w-xl">
          <h2 className="font-display text-2xl leading-none">Payment link</h2>
          <p className="mt-2 text-sm leading-5 text-muted">
            The plan turns active once the client agrees to the monthly terms and pays on Stripe. Each link works for 24 hours, so make a new one if the last one ran out.
          </p>
          <div className="mt-4">
            <AdminForm action={sendPaymentLink} submitLabel="Make and text payment link">
              <input type="hidden" name="id" value={row.id} />
            </AdminForm>
          </div>
        </section>
      ) : null}
      {/* Only a plan that went through Stripe checkout has a billing page to open; before that the button could only fail. */}
      {row.stripe_customer_id ? (
        <section className="mt-8 max-w-xl">
          <h2 className="font-display text-2xl leading-none">Billing</h2>
          <p className="mt-2 text-sm leading-5 text-muted">
            Open Stripe to cancel the monthly plan or update the card. Cancelling stops the next charge.
          </p>
          <div className="mt-4">
            <AdminForm action={openMemberBilling} submitLabel="Open billing">
              <input type="hidden" name="id" value={row.id} />
            </AdminForm>
          </div>
        </section>
      ) : null}
      <section className="mt-8">
        <h2 className="font-display text-2xl leading-none">Visits</h2>
        <p className="mt-2 max-w-2xl text-sm leading-5 text-muted">
          These home visits are on this care plan and on the calendar. A cancelled visit does not use one of the monthly cuts.
        </p>
        <ul className="mt-3 divide-y divide-white/10">
          {linked.length ? linked.map((visit) => (
            <li key={visit.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <Link href={adminPath(`/bookings/${visit.id}`)} className="inline-flex min-h-9 items-center gap-2 text-sm">
                <span className="text-sun underline">{formatWhen(visit.date, visit.time)}</span>
                <span className="text-muted">{relativeDay(visit.date, today)}</span>
              </Link>
              <StatusBadge status={visit.status} />
            </li>
          )) : <li className="py-2 text-sm text-muted">No visits yet.</li>}
        </ul>
      </section>
      <section className="mt-8 max-w-xl">
        <h2 className="font-display text-2xl leading-none">Add a visit</h2>
        <p className="mt-2 text-sm leading-5 text-muted">
          The date has to be open, clear of other visits and events, and inside the visits left this month.
        </p>
        <div className="mt-4">
          <MemberVisitForm id={row.id} />
        </div>
      </section>
    </>
  );
}
