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
      <PageHeading title="This week" lede={`${data.weekLabel}. The numbers are new records. Coming up is the next visit.`} />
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
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["House calls", "New this week", data.counts.bookings, adminPath("/bookings")],
          ["Memberships", "New this week", data.counts.memberships, adminPath("/memberships")],
          ["Requests", "Events and programs", data.counts.requests, adminPath("/requests")],
        ].map(([label, hint, count, href]) => (
          <Link key={String(href)} href={String(href)} className="rounded-xl border border-[#e4dfd6] bg-white p-4 hover:border-[#1c1915]">
            <p className="font-display text-4xl leading-none text-[#1c1915]">{count}</p>
            <p className="mt-2 text-sm font-medium">{label}</p>
            <p className="text-sm text-[#6b645c]">{hint}</p>
          </Link>
        ))}
      </div>
      <h2 className="mb-3 mt-8 font-display text-2xl leading-none">Coming up</h2>
      {data.upcoming.length ? (
        <ul className="divide-y divide-[#e4dfd6] overflow-hidden rounded-xl border border-[#e4dfd6] bg-white">
          {data.upcoming.map((item) => (
            <li key={`${item.href}-${item.when}`}>
              <Link href={item.href} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[#faf8f4]">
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
