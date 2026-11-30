import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeading } from "@/components/admin/fields";
import { StatusBadge, Warning } from "@/components/admin/ui";
import { removeSampleRecords } from "@/lib/admin/actions";
import { dismissPasskeyPrompt } from "@/lib/admin/auth-actions";
import { PROMPT_COOKIE } from "@/lib/admin/cookies";
import { loadDashboard } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";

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
        <p className="mb-4 rounded-xl border border-sun/50 bg-sun/10 px-3 py-2 text-sm leading-5 text-white">
          When you have a minute, choose a password only you know.{" "}
          <Link href={adminPath("/account")} className="text-sun underline decoration-sun decoration-2 underline-offset-4">
            Update it on your account page.
          </Link>
        </p>
      ) : null}
      {promptPasskey ? (
        <div className="mb-4 rounded-xl border border-sun/50 bg-sun/10 px-3 py-2 text-sm leading-5 text-white">
          <p>
            This sign-in used a password from a device that is not remembered.{" "}
            <Link href={adminPath("/account")} className="text-sun underline decoration-sun decoration-2 underline-offset-4">
              Add a passkey
            </Link>
            .
          </p>
          <form action={dismissPasskeyPrompt} className="mt-2">
            <button type="submit" className="text-xs text-sun underline decoration-sun underline-offset-4">
              Dismiss
            </button>
          </form>
        </div>
      ) : null}
      <PageHeading title="This week" lede={`New requests from ${data.weekLabel}, America/New_York.`} />
      {data.sample ? (
        <div className="mb-4 rounded-xl border border-white/15 bg-card px-3 py-3 text-sm leading-5 text-white">
          <p>These are sample records so you can open every screen. The names, phones, and emails are made up.</p>
          <form action={removeSampleRecords} className="mt-2">
            <button type="submit" className="inline-flex min-h-11 items-center text-sun underline decoration-sun decoration-2 underline-offset-4">
              Remove sample records
            </button>
          </form>
        </div>
      ) : null}
      <Warning message={data.warning} />
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Bookings", data.counts.bookings, adminPath("/bookings")],
          ["Memberships", data.counts.memberships, adminPath("/memberships")],
          ["Event and program requests", data.counts.requests, adminPath("/requests")],
        ].map(([label, count, href]) => (
          <Link key={String(href)} href={String(href)} className="rounded-xl border border-white/10 bg-card p-3 hover:border-sun/50">
            <p className="font-display text-4xl leading-none text-sun">{count}</p>
            <p className="mt-1.5 text-sm text-white">{label}</p>
          </Link>
        ))}
      </div>
      <h2 className="mb-4 mt-10 font-display text-2xl leading-none">Upcoming visits</h2>
      {data.upcoming.length ? (
        <ul className="divide-y divide-white/10 rounded-2xl border border-white/10">
          {data.upcoming.map((item) => (
            <li key={`${item.href}-${item.when}`}>
              <Link href={item.href} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-white/5">
                <span>
                  <span className="block text-white">{item.title}</span>
                  <span className="text-sm text-muted">{item.when}</span>
                </span>
                <StatusBadge status={item.status} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">Nothing scheduled ahead of today.</p>
      )}
    </>
  );
}
