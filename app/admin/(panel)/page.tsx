import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeading } from "@/components/admin/fields";
import { EmptyState, Notice, StatusBadge, Warning } from "@/components/admin/ui";
import { removeSampleRecords } from "@/lib/admin/actions";
import { dismissPasskeyPrompt } from "@/lib/admin/auth-actions";
import { PROMPT_COOKIE } from "@/lib/admin/cookies";
import { loadDashboard } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { licenses } from "@/content/compliance";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading the week…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const data = await loadDashboard();
  const jar = await cookies();
  const promptPasskey = jar.get(PROMPT_COOKIE)?.value === "1";
  return (
    <>
      {data.mustChangePassword ? (
        <Notice>
          Choose a password only you know.{" "}
          <Link href={adminPath("/account")} className="font-medium text-[#8a5a12] underline underline-offset-4">
            Open Account
          </Link>
        </Notice>
      ) : null}
      {promptPasskey ? (
        <Notice>
          <p>
            This sign-in used a password from a device that is not remembered.{" "}
            <Link href={adminPath("/account")} className="font-medium text-[#8a5a12] underline underline-offset-4">
              Add a passkey
            </Link>
          </p>
          <form action={dismissPasskeyPrompt} className="mt-2">
            <button type="submit" className="text-sm font-medium text-[#8a5a12] underline underline-offset-4">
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
            <button type="submit" className="rounded-lg bg-[#1c1915] px-3 py-2 text-sm font-medium text-white">
              Remove sample records
            </button>
          </form>
        </Notice>
      ) : null}
      <Warning message={data.warning} />
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          ["Home visits", "New this week", data.counts.bookings, adminPath("/bookings")],
          ["Care plans", "New this week", data.counts.memberships, adminPath("/memberships")],
          ["Requests", "Events and programs, new this week", data.counts.requests, adminPath("/requests")],
        ].map(([label, hint, count, href]) => (
          <Link key={String(href)} href={String(href)} className="group rounded-2xl border border-white/70 bg-white p-3 sm:p-5 shadow-[0_1px_0_rgba(28,25,21,0.04)] hover:border-[#1c1915]">
            <p className="text-sm font-medium text-[#1c1915]">{label}</p>
            <p className="mt-2 font-display text-4xl leading-none sm:mt-3 sm:text-5xl tracking-tight text-[#1c1915]">{count}</p>
            <p className="mt-2 hidden text-xs text-[#6b645c] sm:block">{hint}</p>
          </Link>
        ))}
      </div>
      <section className="mt-3 grid gap-3 rounded-2xl border border-white/70 bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <h2 className="text-sm font-medium text-[#1c1915]">Dispatch log</h2>
          <p className="mt-1 text-sm leading-6 text-[#6b645c]">
            {data.missingIntake
              ? `${data.missingIntake} open home ${data.missingIntake === 1 ? "visit has" : "visits have"} no qualifying reason on file because ${data.missingIntake === 1 ? "it was" : "they were"} booked before the intake. Confirm eligibility with the client and note it on the visit.`
              : "Every open home visit has a qualifying reason and certification on file."}{" "}
            {licenses.barber ? null : "Your barber license number is not set yet, so new records show it as pending."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={adminPath("/dispatch-log")} className="rounded-lg bg-[#1c1915] px-3 py-2 text-sm font-medium text-white">
            Download dispatch log
          </a>
          <Link href={adminPath("/calendar")} className="rounded-lg border border-[#e4dfd6] bg-white px-3 py-2 text-sm font-medium">
            Calendar
          </Link>
        </div>
      </section>
      <h2 className="mb-3 mt-8 font-display text-2xl leading-none">Coming up</h2>
      {data.upcoming.length ? (
        <ul className="divide-y divide-[#e4dfd6] overflow-hidden rounded-2xl border border-white/70 bg-white">
          {data.upcoming.map((item) => (
            <li key={`${item.href}-${item.when}`}>
              <Link href={item.href} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#faf8f4]">
                <span>
                  <span className="block font-medium text-[#1c1915]">{item.title}</span>
                  <span className="text-sm text-[#6b645c]">{item.when}</span>
                </span>
                <StatusBadge status={item.status} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>Nothing is scheduled after today.</EmptyState>
      )}
    </>
  );
}
