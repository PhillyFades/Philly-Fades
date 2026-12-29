import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeading } from "@/components/admin/fields";
import { NewTabNote } from "@/components/ui";
import { EmptyState, Notice, StatusBadge, Warning } from "@/components/admin/ui";
import { removeSampleRecords } from "@/lib/admin/actions";
import { dismissPasskeyPrompt } from "@/lib/admin/auth-actions";
import { PROMPT_COOKIE } from "@/lib/admin/cookies";
import { loadClients, loadDashboard } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { dueForCut, mapsUrl, telHref } from "@/lib/admin/clients";
import { smsHref } from "@/lib/admin/reminder";
import { toConfirm } from "@/lib/admin/todo";
import { licenses } from "@/content/compliance";
import { newYorkToday } from "@/lib/admin/dates";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading the week…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const [data, clients] = await Promise.all([loadDashboard(), loadClients()]);
  const shown = data.upcoming.slice(0, 8);
  const more = data.upcoming.length - shown.length;
  const due = clients.filter((row) => dueForCut(row, newYorkToday())).length;
  const jar = await cookies();
  const promptPasskey = jar.get(PROMPT_COOKIE)?.value === "1";
  return (
    <>
      {data.mustChangePassword ? (
        <Notice>
          Choose a password only you know.{" "}
          <Link href={adminPath("/account")} className="font-medium text-gold underline underline-offset-4">
            Open Account
          </Link>
        </Notice>
      ) : null}
      {promptPasskey ? (
        <Notice>
          <p>
            This sign-in used a password from a device that is not remembered.{" "}
            <Link href={adminPath("/account")} className="font-medium text-gold underline underline-offset-4">
              Add a passkey
            </Link>
          </p>
          <form action={dismissPasskeyPrompt} className="mt-2">
            <button type="submit" className="text-sm font-medium text-gold underline underline-offset-4">
              Dismiss
            </button>
          </form>
        </Notice>
      ) : null}
      <PageHeading title="This week" lede={`${data.weekLabel}. New records this week, what needs attention, and what is coming up.`} />
      {data.sample ? (
        <Notice tone="plain">
          <p>These are sample records so you can open every screen. The names, phones, and emails are made up.</p>
          <form action={removeSampleRecords} className="mt-2">
            <button type="submit" className="rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm font-medium text-white hover:border-gold">
              Remove sample records
            </button>
          </form>
        </Notice>
      ) : null}
      <Warning message={data.warning} />
      <NeedsYou todo={data.todo} due={due} />
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          ["Home visits", "New this week", data.counts.bookings, adminPath("/bookings")],
          ["Care plans", "New this week", data.counts.memberships, adminPath("/memberships")],
          ["Requests", "Events and programs, new this week", data.counts.requests, adminPath("/requests")],
        ].map(([label, hint, count, href]) => (
          <Link key={String(href)} href={String(href)} className="group rounded-2xl border border-line bg-card p-3 sm:p-5 hover:border-gold">
            <p className="text-sm font-medium text-white">{label}</p>
            <p className="mt-2 font-display text-4xl leading-none sm:mt-3 sm:text-5xl tracking-tight text-white">{count}</p>
            <p className="mt-2 hidden text-xs text-muted sm:block">{hint}</p>
          </Link>
        ))}
      </div>
      <section className="mt-3 grid gap-3 rounded-2xl border border-line bg-card p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <h2 className="text-sm font-medium text-white">Dispatch log</h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            {data.missingIntake
              ? `${data.missingIntake} open home ${data.missingIntake === 1 ? "visit has" : "visits have"} no qualifying reason on file because ${data.missingIntake === 1 ? "it was" : "they were"} booked before the intake. Confirm eligibility with the client and note it on the visit.`
              : "Every open home visit has a qualifying reason and certification on file."}{" "}
            {licenses.barber ? null : "Your barber license number is not set yet, so new records show it as pending."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={adminPath("/dispatch-log")} className="rounded-lg bg-sun hover:bg-[#ffd633] px-3 py-2 text-sm font-medium text-ink">
            Download dispatch log
          </a>
        </div>
      </section>
      <div className="mb-3 mt-8 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-2xl leading-none">Coming up</h2>
        <Link href={adminPath("/calendar")} className="inline-flex min-h-9 items-center text-sm text-gold hover:underline">
          Open the calendar
        </Link>
      </div>
      {data.upcoming.length ? (
        // One block per day, so Mike reads the run of a day at a glance instead of a date on every row.
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
          {Object.entries(Object.groupBy(shown, (item) => item.day)).map(([day, items]) => (
            <li key={day}>
              <h3 className="bg-white/[0.03] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">{day}</h3>
              <ul className="divide-y divide-line border-t border-line">
                {items!.map((item) => (
                  <li key={`${item.href}-${item.when}`} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={item.href} className="min-w-0 hover:underline">
                        <span className="block font-medium text-white">{item.title}</span>
                        <span className="text-sm text-muted">
                          {item.when} · {item.kind}
                        </span>
                      </Link>
                      <StatusBadge status={item.status} />
                    </div>
                    {item.address || telHref(item.phone) ? (
                      <div className="mt-1 flex flex-wrap gap-x-4 text-sm">
                        {item.address ? (
                          <a href={mapsUrl(item.address)} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center text-gold hover:underline">
                            {item.address}
                            <NewTabNote />
                          </a>
                        ) : null}
                        {telHref(item.phone) ? (
                          <a href={telHref(item.phone)!} className="inline-flex min-h-9 items-center text-gold hover:underline">
                            Call {item.phone}
                          </a>
                        ) : null}
                        {telHref(item.phone) && item.reminder ? (
                          <a href={smsHref(telHref(item.phone)!, item.reminder)} className="inline-flex min-h-9 items-center text-gold hover:underline">
                            {toConfirm.includes(item.status) ? "Text to confirm" : "Text a reminder"}
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>Nothing is on the calendar from today on.</EmptyState>
      )}
      {more > 0 ? (
        <Link href={adminPath("/calendar")} className="mt-2 inline-flex min-h-9 items-center text-sm text-gold hover:underline">
          {more} more coming up on the calendar
        </Link>
      ) : null}
    </>
  );
}

function NeedsYou({ todo, due }: { todo: { confirm: number; reply: number; close: number }; due: number }) {
  const yesterday = new Date(Date.parse(`${newYorkToday()}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const items = [
    { count: todo.confirm, label: todo.confirm === 1 ? "home visit to confirm" : "home visits to confirm", href: adminPath("/bookings?status=new") },
    { count: todo.reply, label: todo.reply === 1 ? "event request needs a reply" : "event requests need a reply", href: adminPath("/requests") },
    { count: todo.close, label: todo.close === 1 ? "past visit to mark done" : "past visits to mark done", href: adminPath(`/bookings?status=open&to=${yesterday}`) },
    { count: due, label: due === 1 ? "client due for a cut" : "clients due for a cut", href: adminPath("/clients?show=due") },
  ].filter((item) => item.count > 0);
  return (
    <section aria-labelledby="needs-you" className="mb-3 rounded-2xl border border-line bg-card px-4 py-3 sm:px-5">
      <h2 id="needs-you" className="text-sm font-medium text-white">
        Needs you
      </h2>
      {items.length ? (
        <ul className="mt-1 flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-6">
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="inline-flex min-h-10 items-center gap-2 text-sm text-gold hover:underline">
                <span className="font-display text-xl leading-none text-white">{item.count}</span>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-muted">Nothing waiting on you.</p>
      )}
    </section>
  );
}
