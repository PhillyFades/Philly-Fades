import Link from "next/link";
import { Suspense } from "react";
import { PageHeading } from "@/components/admin/fields";
import { InviteClientDrawer, NewBookingDrawer, NewMembershipDrawer } from "@/components/admin/NewRecords";
import { EditClientDrawer } from "@/components/admin/EditClient";
import { EmptyState } from "@/components/admin/ui";
import { formatWhen, newYorkToday, relativeDay } from "@/lib/admin/dates";
import { dueForCut, mapsUrl, telHref } from "@/lib/admin/clients";
import { checkInText, smsHref } from "@/lib/admin/reminder";
import { loadClients } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { getPublicCatalog } from "@/lib/cms";

export default function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading clients…</p>}>
      <Clients searchParams={searchParams} />
    </Suspense>
  );
}

async function Clients({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  const { q = "", show } = await searchParams;
  const [all, catalog] = await Promise.all([loadClients(), getPublicCatalog()]);
  const needle = q.trim().toLowerCase();
  const digits = needle.replace(/\D/g, "");
  const today = newYorkToday();
  const due = all.filter((row) => dueForCut(row, today));
  const dueOnly = show === "due" && !needle;
  // Who Mike sees next, soonest first.
  const booked = all.filter((row) => row.next).sort((a, b) => a.next!.localeCompare(b.next!));
  const bookedOnly = show === "booked" && !needle;
  const rows = dueOnly
    ? due
    : bookedOnly
    ? booked
    : needle
    ? all.filter(
        (row) =>
          row.name.toLowerCase().includes(needle) ||
          row.email.toLowerCase().includes(needle) ||
          (row.address || "").toLowerCase().includes(needle) ||
          (digits.length >= 3 && row.phone.replace(/\D/g, "").includes(digits)),
      )
    : all;
  return (
    <>
      <PageHeading
        title="Clients"
        lede="Everyone who has booked a home visit or a care plan, grouped by email or phone. Open a name for their full profile. Add someone with New client to send them an account invite, or book their first visit or care plan."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <InviteClientDrawer />
            <NewBookingDrawer />
            <NewMembershipDrawer plans={catalog.plans} />
            <a href={adminPath("/clients-export")} className="inline-flex h-9 items-center rounded-lg border border-white/20 bg-white/5 px-3 text-sm font-medium text-white hover:bg-white/5">
              Download clients
            </a>
          </div>
        }
      />
      <form action={adminPath("/clients")} className="mb-4 flex gap-2 rounded-xl border border-line bg-card p-3">
        <input type="search" name="q" defaultValue={q} placeholder="Name, phone, email or address" className="flex-1" aria-label="Search clients" />
        <button type="submit" className="inline-flex h-9 items-center rounded-lg border border-white/20 bg-white/5 px-3 text-sm font-medium text-white hover:border-gold">
          Search
        </button>
      </form>
      <nav aria-label="Client filters" className="mb-3 flex flex-wrap gap-2 text-sm">
        {[
          { label: `All clients (${all.length})`, href: "/clients", current: !dueOnly && !bookedOnly && !needle },
          { label: `Booked next (${booked.length})`, href: "/clients?show=booked", current: bookedOnly },
          { label: `Due for a cut (${due.length})`, href: "/clients?show=due", current: dueOnly },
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
      {dueOnly ? <p className="mb-3 text-sm text-muted">Last visit 4 or more weeks ago and nothing booked. Text them to set up the next one.</p> : null}
      {needle ? (
        <p className="mb-3 text-sm text-muted">
          {rows.length} of {all.length} {all.length === 1 ? "client" : "clients"} match “{q.trim()}”.{" "}
          <Link href={adminPath("/clients")} className="text-gold hover:underline">
            Show all
          </Link>
        </p>
      ) : null}
      {bookedOnly ? <p className="mb-3 text-sm text-muted">Clients with a visit coming up, soonest first.</p> : null}
      {rows.length ? null : <EmptyState>{needle ? "No clients match that search." : bookedOnly ? "Nobody has a visit booked." : dueOnly ? "Nobody is due. Everyone with a past visit has one booked or was seen in the last 4 weeks." : "No clients yet."}</EmptyState>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => {
          const tel = telHref(row.phone);
          return (
            <li key={row.key} className="rounded-2xl border border-line bg-card p-4">
              <div className="-my-1.5 flex items-center justify-between gap-2">
              <Link
                href={adminPath(`/clients/${row.key}`)}
                className="inline-flex min-h-9 items-center text-base font-semibold text-white underline decoration-[#d9d1c3] underline-offset-4 hover:decoration-[#1c1915]"
              >
                {row.name || "Unnamed client"}
              </Link>
              <EditClientDrawer client={row} />
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 text-sm">
                {tel ? (
                  <a href={tel} className="inline-flex min-h-9 items-center text-gold hover:underline">
                    {row.phone}
                  </a>
                ) : null}
                {tel ? (
                  <a href={smsHref(tel, dueForCut(row, today) ? checkInText(row.name) : `Hi ${row.name.trim().split(/\s+/)[0] || "there"}, it's Mike from Philly Fades. `)} aria-label={`${dueForCut(row, today) ? "Text a check-in" : "Text"} to ${row.name || row.phone}`} className="inline-flex min-h-9 items-center text-gold hover:underline">
                    {dueForCut(row, today) ? "Text a check-in" : "Text"}
                  </a>
                ) : null}
                {row.email ? (
                  <a href={`mailto:${row.email}`} className="inline-flex min-h-9 min-w-0 items-center truncate text-gold hover:underline">
                    {row.email}
                  </a>
                ) : null}
              </div>
              {row.address ? (
                <a href={mapsUrl(row.address)} target="_blank" rel="noreferrer" className="mt-1 flex min-h-9 items-center text-sm leading-5 text-muted hover:text-white">
                  {row.address}
                </a>
              ) : null}
              <p className="mt-3 border-t border-line pt-2 text-xs text-muted">
                {row.visits} {row.visits === 1 ? "visit" : "visits"}
                {row.plans ? ` · ${row.plans} care ${row.plans === 1 ? "plan" : "plans"}` : ""}
                {row.next ? ` · Next ${formatWhen(row.next, null)} (${relativeDay(row.next, today).toLowerCase()})` : ""}
                {row.last ? ` · Last ${formatWhen(row.last, null)} (${relativeDay(row.last, today).toLowerCase()})` : ""}
              </p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
