import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Card, Container, PageHero, NewTabNote } from "@/components/ui";
import { formatDollars } from "@/content/pricing";
import { signOutClient } from "@/lib/account-actions";
import { accountAddress, accountFromUser, exactly } from "@/lib/accounts";
import { formatWhen, newYorkToday, relativeDay } from "@/lib/admin/dates";
import { smsHref } from "@/lib/admin/reminder";
import { calendarUrl, splitVisits, visitStatusLabel } from "@/lib/account-visits";
import { site } from "@/content/site";
import { carryoverUsage, usageSentence, visitMoment, visitsAllowed, visitsForMember } from "@/lib/schedule";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createSupabaseServer } from "@/lib/supabase/server";
import { PlanButton } from "./forms";

export const metadata = { title: "Your account", robots: { index: false, follow: false } };

type Visit = { id: string; status: string; requested_date: string; requested_time: string | null; scheduled_date: string | null; scheduled_time: string | null; service_address: string; membership_id?: string | null; payment_method?: string | null };
type Plan = { id: string; tier_id: string; tier_name: string; price_cents: number; status: string; stripe_customer_id: string | null; visits_per_month?: number | null };

async function AccountPageBody() {
  // Per-request page: mark it first so Supabase's clock reads stay out of the prerender pass, as requireAdmin does.
  await connection();
  const supabase = await createSupabaseServer();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user?.email) redirect("/account/login");
  const account = accountFromUser(user);
  if (!account.setUp) redirect("/account/setup");
  const service = getSupabaseAdmin();
  // Rows are matched on the signed-in email, which Supabase has verified.
  // select("*") like the admin loaders, so a column a migration has not added yet reads as undefined instead of emptying the page.
  const [visits, plans] = service
    ? await Promise.all([
        service.from("bookings").select("*").ilike("client_email", exactly(user.email)).limit(200).then((r) => (r.data ?? []) as Visit[]),
        service.from("membership_signups").select("*").ilike("email", exactly(user.email)).neq("status", "cancelled").then((r) => (r.data ?? []) as Plan[]),
      ])
    : [[], []];
  const dateOf = (row: Visit) => row.scheduled_date || row.requested_date;
  const today = newYorkToday();
  const { upcoming, recent } = splitVisits(visits, today);
  const first = account.name.split(" ")[0] || "";
  const stamps = visits.map((row) => ({
    id: row.id,
    membershipId: row.membership_id ?? null,
    email: user.email!,
    paymentMethod: row.payment_method || "",
    status: row.status,
    date: visitMoment(row).date,
    time: visitMoment(row).start,
  }));
  return (
    <>
      <PageHero eyebrow="Your account" title={`Hi, ${first || "there"}.`}>
        Your home visits and care plan in one place. To book or change a visit, call or text Mike at{" "}
        <a href={site.phoneHref} className="text-sun hover:underline">
          {site.phone}
        </a>
        .
      </PageHero>
      <section className="pb-16">
        <Container className="grid max-w-4xl gap-4 md:grid-cols-2">
          <Card>
            <h2 className="type-h3 text-white">Upcoming visits</h2>
            {upcoming.length ? (
              <ul className="mt-4 space-y-3 text-soft">
                {upcoming.map((row) => {
                  const when = formatWhen(dateOf(row), row.scheduled_time || row.requested_time);
                  return (
                    <li key={row.id}>
                      <span className="block text-white">
                        {when} <span className="text-soft">· {relativeDay(dateOf(row), today)}</span>
                      </span>
                      <span className="block text-sm">{visitStatusLabel(row.status)}{row.membership_id ? " · Care plan visit" : ""}</span>
                      <span className="block text-sm">{row.service_address}</span>
                      <span className="flex flex-wrap gap-x-4">
                        <a href={smsHref(site.phoneHref, `Hi Mike, it's ${first || account.name}. About my home visit on ${when.replace(" · ", " at ")}: `)} className="inline-flex min-h-9 items-center text-sm text-sun hover:underline">
                          Text Mike about this visit
                        </a>
                        {visitStatusLabel(row.status) === "Confirmed" ? (
                          <a href={calendarUrl(dateOf(row), row.scheduled_time || row.requested_time, row.service_address)} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center text-sm text-sun hover:underline">
                            Add to Google Calendar
                            <NewTabNote />
                          </a>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-4 text-soft">
                {recent.length ? `Nothing booked. Your last visit was ${relativeDay(dateOf(recent[0]), today).toLowerCase()}.` : "No visits on the calendar yet."}
                {recent.length ? (
                  <a href={smsHref(site.phoneHref, `Hi Mike, it's ${first || account.name}. I'd like to book my next home visit.`)} className="flex min-h-11 items-center text-sun hover:underline">
                    Text Mike to book the next one
                  </a>
                ) : null}
              </p>
            )}
            {recent.length ? (
              <>
                <h3 className="mt-6 text-sm font-semibold text-white">Recent visits</h3>
                <ul className="mt-2 space-y-1 text-sm text-soft">
                  {recent.map((row) => (
                    <li key={row.id}>{formatWhen(dateOf(row), row.scheduled_time || row.requested_time)}</li>
                  ))}
                </ul>
              </>
            ) : null}
            <Link href="/book" className="mt-4 inline-flex min-h-11 items-center text-sun hover:underline">Request a home visit</Link>
          </Card>
          <Card>
            <h2 className="type-h3 text-white">Care plan</h2>
            {plans.length ? (
              plans.map((plan) => {
                const pending = ["pending_payment", "pending", "requested"].includes(plan.status);
                return (
                  <div key={plan.id} className="mt-4 space-y-4 text-soft">
                    <p>
                      <span className="block text-white">{plan.tier_name} · {formatDollars(plan.price_cents)}/mo</span>
                      <span className="text-sm">{pending ? "Waiting on the first payment" : plan.status === "paused" ? "Paused" : "Active"}</span>
                      {plan.status === "paused" ? (
                        <a href={smsHref(site.phoneHref, `Hi Mike, it's ${first || account.name}. I'd like to restart my care plan (${plan.tier_name}).`)} className="flex min-h-9 items-center text-sm text-sun hover:underline">
                          Text Mike to restart it
                        </a>
                      ) : null}
                      {plan.status === "active" ? (
                        <span className="mt-2 block text-sm text-white">
                          {(({ used, allowed }) => usageSentence(used, allowed, today))(
                            carryoverUsage(visitsForMember({ id: plan.id, email: user.email! }, stamps), today, visitsAllowed(plan.tier_id, null, plan.visits_per_month)),
                          )}
                        </span>
                      ) : null}
                    </p>
                    {pending || plan.stripe_customer_id ? <PlanButton id={plan.id} pay={pending} /> : null}
                  </div>
                );
              })
            ) : (
              <p className="mt-4 text-soft">
                No care plan yet. <Link href="/memberships" className="inline-flex min-h-11 items-center text-sun hover:underline">See the plans</Link>.
              </p>
            )}
          </Card>
          <Card className="md:col-span-2">
            <h2 className="type-h3 text-white">Your details</h2>
            <p className="mt-4 text-soft">
              {[account.name, account.phone, account.email].filter(Boolean).join(" · ")}
              <br />
              {accountAddress(account)}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6">
              <Link href="/account/setup" className="inline-flex min-h-11 items-center text-sun hover:underline">Edit details or password</Link>
              <form action={signOutClient}>
                <button type="submit" className="inline-flex min-h-11 items-center text-soft hover:text-white">Sign out</button>
              </form>
            </div>
          </Card>
        </Container>
      </section>
    </>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="px-5 pt-40 text-center text-soft">Loading…</p>}>
      <AccountPageBody />
    </Suspense>
  );
}
