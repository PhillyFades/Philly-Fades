import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, Container, PageHero } from "@/components/ui";
import { formatDollars } from "@/content/pricing";
import { signOutClient } from "@/lib/account-actions";
import { accountAddress, accountFromUser, exactly } from "@/lib/accounts";
import { formatWhen, newYorkToday } from "@/lib/admin/dates";
import { createServiceRole } from "@/lib/admin/service";
import { createSupabaseServer } from "@/lib/supabase/server";
import { PlanButton } from "./forms";

export const metadata = { title: "Your account", robots: { index: false, follow: false } };

type Visit = { id: string; status: string; requested_date: string; requested_time: string | null; scheduled_date: string | null; scheduled_time: string | null; service_address: string };
type Plan = { id: string; tier_name: string; price_cents: number; status: string; stripe_customer_id: string | null };

async function AccountPageBody() {
  const supabase = await createSupabaseServer();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user?.email) redirect("/account/login");
  const account = accountFromUser(user);
  if (!account.setUp) redirect("/account/setup");
  const service = createServiceRole();
  // Rows are matched on the signed-in email, which Supabase has verified.
  const [visits, plans] = service
    ? await Promise.all([
        service.from("bookings").select("id,status,requested_date,requested_time,scheduled_date,scheduled_time,service_address").ilike("client_email", exactly(user.email)).limit(200).then((r) => (r.data ?? []) as Visit[]),
        service.from("membership_signups").select("id,tier_name,price_cents,status,stripe_customer_id").ilike("email", exactly(user.email)).neq("status", "cancelled").then((r) => (r.data ?? []) as Plan[]),
      ])
    : [[], []];
  const today = newYorkToday();
  const dateOf = (row: Visit) => row.scheduled_date || row.requested_date;
  const upcoming = visits
    .filter((row) => row.status !== "cancelled" && row.status !== "completed" && dateOf(row) >= today)
    .sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
  return (
    <>
      <PageHero eyebrow="Your account" title={`Hi, ${account.name.split(" ")[0] || "there"}.`}>
        Your home visits and care plan in one place. To book or change a visit, call or text Mike.
      </PageHero>
      <section className="pb-16">
        <Container className="grid max-w-4xl gap-4 md:grid-cols-2">
          <Card>
            <h2 className="font-display text-2xl text-white">Upcoming visits</h2>
            {upcoming.length ? (
              <ul className="mt-4 space-y-3 text-white/80">
                {upcoming.map((row) => (
                  <li key={row.id}>
                    <span className="block text-white">{formatWhen(dateOf(row), row.scheduled_time || row.requested_time)}</span>
                    <span className="text-sm">{row.status === "scheduled" || row.status === "confirmed" ? "Confirmed" : "Waiting on Mike to confirm"}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-white/70">No visits on the calendar yet.</p>
            )}
            <Link href="/book" className="mt-6 inline-flex text-sun hover:underline">Request a home visit</Link>
          </Card>
          <Card>
            <h2 className="font-display text-2xl text-white">Care plan</h2>
            {plans.length ? (
              plans.map((plan) => {
                const pending = ["pending_payment", "pending", "requested"].includes(plan.status);
                return (
                  <div key={plan.id} className="mt-4 space-y-4 text-white/80">
                    <p>
                      <span className="block text-white">{plan.tier_name} · {formatDollars(plan.price_cents)}/mo</span>
                      <span className="text-sm">{pending ? "Waiting on the first payment" : plan.status === "active" ? "Active" : plan.status}</span>
                    </p>
                    {pending || plan.stripe_customer_id ? <PlanButton id={plan.id} pay={pending} /> : null}
                  </div>
                );
              })
            ) : (
              <p className="mt-4 text-white/70">
                No care plan yet. <Link href="/memberships" className="text-sun hover:underline">See the plans</Link>.
              </p>
            )}
          </Card>
          <Card className="md:col-span-2">
            <h2 className="font-display text-2xl text-white">Your details</h2>
            <p className="mt-4 text-white/80">
              {account.name} · {account.phone} · {account.email}
              <br />
              {accountAddress(account)}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-6">
              <Link href="/account/setup" className="text-sun hover:underline">Edit details or password</Link>
              <form action={signOutClient}>
                <button type="submit" className="text-white/70 hover:text-white">Sign out</button>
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
    <Suspense fallback={<p className="px-5 pt-40 text-center text-white/70">Loading…</p>}>
      <AccountPageBody />
    </Suspense>
  );
}
