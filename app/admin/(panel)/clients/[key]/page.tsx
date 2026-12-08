import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PageHeading } from "@/components/admin/fields";
import { InviteClientDrawer } from "@/components/admin/NewRecords";
import { StatusBadge } from "@/components/admin/ui";
import { VisitCard } from "@/components/admin/VisitCard";
import { addressTypeLabel, reasonLabel } from "@/content/compliance";
import { formatDollars } from "@/content/pricing";
import { mapsUrl, telHref } from "@/lib/admin/clients";
import { formatStamp, newYorkToday } from "@/lib/admin/dates";
import { loadClient, type BookingRow } from "@/lib/admin/data";
import { accountAddress, type ClientAccount } from "@/lib/accounts";
import { adminPath } from "@/lib/admin/path";
import { personLabel, visitPlace } from "@/lib/admin/visit";

export default function ClientPage({ params }: { params: Promise<{ key: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading the client…</p>}>
      <Profile params={params} />
    </Suspense>
  );
}

const dateOf = (row: BookingRow) => row.scheduled_date || row.requested_date;

async function Profile({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const record = await loadClient(key);
  if (!record) notFound();
  const { visits, plans, account } = record;
  const today = newYorkToday();
  const byNewest = [...visits].sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
  const latest = byNewest[0];
  const plan = plans[0];

  const name = latest?.client_name || plan?.full_name || account?.name || "Client";
  const phone = latest?.client_phone || plan?.phone || account?.phone || "";
  const email = latest?.client_email || plan?.email || account?.email || "";
  const tel = telHref(phone);
  const addresses = [
    ...new Set([...byNewest.map((row) => visitPlace(row).line), ...plans.map((row) => row.service_address), account ? accountAddress(account) : ""].filter(Boolean)),
  ];
  const withReason = byNewest.find((row) => row.qualifying_reason);
  const category = latest?.demographic_category || plan?.demographic_category;

  const open = visits.filter((row) => row.status !== "cancelled" && row.status !== "completed" && dateOf(row) >= today);
  const past = visits.filter((row) => !open.includes(row));
  open.sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
  past.sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
  const completed = visits.filter((row) => row.status === "completed").length;
  const spent = visits.filter((row) => row.status === "completed" && row.fee_cents).reduce((sum, row) => sum + (row.fee_cents || 0), 0);

  const referrers = [
    ...new Map(
      visits
        .filter((row) => row.booking_on_behalf && row.referrer_name)
        .map((row) => [`${row.referrer_name}|${row.referrer_organization}`, row] as const),
    ).values(),
  ];
  const notes = [
    ...byNewest.flatMap((row) => [row.notes, row.internal_notes]),
    ...plans.flatMap((row) => [row.household_notes, row.admin_notes]),
  ].filter((note): note is string => Boolean(note && String(note).trim()));

  return (
    <>
      <Link href={adminPath("/clients")} className="text-xs text-sun hover:underline">
        All clients
      </Link>
      <PageHeading
        title={name}
        lede={[personLabel(category), `Client since ${formatStamp(earliest(visits, plans) || account?.invitedAt)}`, accountStatus(account)].filter(Boolean).join(" · ")}
        action={<InviteClientDrawer name={name} email={email} phone={phone} trigger={account ? "Resend account invite" : "Send account invite"} />}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Upcoming" value={String(open.length)} />
        <Stat label="Completed" value={String(completed)} />
        <Stat label="Care plans" value={String(plans.length)} />
        <Stat label="Paid for visits" value={spent ? formatDollars(spent) : "—"} />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Panel title="Contact">
          <dl className="space-y-2 text-sm">
            <Row label="Phone">
              {tel ? (
                <a href={tel} className="text-[#8a5a12] hover:underline">
                  {phone}
                </a>
              ) : (
                phone || "Not on file"
              )}
            </Row>
            <Row label="Email">
              {email ? (
                <a href={`mailto:${email}`} className="break-all text-[#8a5a12] hover:underline">
                  {email}
                </a>
              ) : (
                "Not on file"
              )}
            </Row>
            <Row label={addresses.length > 1 ? "Addresses" : "Address"}>
              {addresses.length ? (
                <ul className="space-y-1">
                  {addresses.map((line) => (
                    <li key={line}>
                      <a href={mapsUrl(line)} target="_blank" rel="noreferrer" className="text-[#1c1915] underline decoration-[#d9d1c3] underline-offset-4 hover:decoration-[#1c1915]">
                        {line}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                "Not on file"
              )}
            </Row>
          </dl>
        </Panel>

        <Panel title="Eligibility">
          <dl className="space-y-2 text-sm">
            <Row label="Qualifying reason">
              {withReason || account?.reason ? reasonLabel(withReason?.qualifying_reason || account?.reason) : <span className="text-[#9a5b12]">Not recorded yet</span>}
            </Row>
            <Row label="Address type">{addressTypeLabel(withReason?.service_address_type ?? latest?.service_address_type ?? account?.addressType) || "Not recorded"}</Row>
            <Row label="Last certified">
              {withReason?.attested_at
                ? formatStamp(withReason.attested_at)
                : latest?.eligibility_confirmed || plan?.eligibility_confirmed
                  ? "Yes, at booking"
                  : account?.attestedAt
                    ? `${formatStamp(account.attestedAt)}, on their account`
                    : "Not certified"}
            </Row>
            <Row label="Veteran">{yes(latest?.is_veteran ?? plan?.is_veteran)}</Row>
            <Row label="Disability">{capital(String(latest?.has_disability || plan?.has_disability || "").replaceAll("_", " ")) || "Not given"}</Row>
          </dl>
        </Panel>

        <Panel title="Care plan">
          {plans.length ? (
            <ul className="space-y-3">
              {plans.map((row) => (
                <li key={row.id} className="rounded-xl bg-[#f3f0fb] px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <Link href={adminPath(`/memberships/${row.id}`)} className="font-semibold text-[#45389a] hover:underline">
                      {row.tier_name}
                    </Link>
                    <StatusBadge status={row.status} />
                  </div>
                  <p className="mt-1 text-sm text-[#1c1915]">
                    {formatDollars(row.price_cents)}/mo · {row.visits_per_month} {row.visits_per_month === 1 ? "visit" : "visits"} a month
                  </p>
                  <p className="text-xs text-[#6b645c]">Started {formatStamp(row.created_at)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#6b645c]">No care plan. Pays per home visit.</p>
          )}
          {referrers.length ? (
            <div className="mt-4 border-t border-[#efeae1] pt-3">
              <h3 className="text-xs font-medium text-[#6b645c]">Booked on their behalf by</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {referrers.map((row) => (
                  <li key={row.id}>
                    {row.referrer_name}
                    {row.referrer_organization ? `, ${row.referrer_organization}` : ""}
                    {row.referrer_contact ? <span className="block text-xs text-[#6b645c]">{row.referrer_contact}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Panel>
      </div>

      <Section title="Upcoming visits" empty="Nothing on the books.">
        {open.map((row) => (
          <VisitCard key={row.id} row={row} />
        ))}
      </Section>
      <Section title="Visit history" empty="No past visits yet.">
        {past.map((row) => (
          <VisitCard key={row.id} row={row} />
        ))}
      </Section>

      {notes.length ? (
        <section className="mt-8">
          <h2 className="text-sm font-medium text-[#6b645c]">Notes</h2>
          <ul className="mt-2 space-y-2">
            {[...new Set(notes)].map((note) => (
              <li key={note} className="rounded-xl border border-[#e4dfd6] bg-white px-3 py-2 text-sm leading-5 text-[#1c1915]">
                {note}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function accountStatus(account: ClientAccount | null) {
  if (!account) return "No account";
  if (!account.setUp) return "Account invited, not finished";
  return `Account set up${account.lastSignIn ? `, last signed in ${formatStamp(account.lastSignIn)}` : ""}`;
}

function earliest(visits: { created_at: string }[], plans: { created_at: string }[]) {
  return [...visits, ...plans].map((row) => row.created_at).filter(Boolean).sort()[0] ?? null;
}

function capital(text: string) {
  return text ? text[0].toUpperCase() + text.slice(1) : "";
}

function yes(value: boolean | null | undefined) {
  return value == null ? "Not given" : value ? "Yes" : "No";
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/70 bg-white px-4 py-3">
      <p className="text-xs text-[#6b645c]">{label}</p>
      <p className="mt-1 font-display text-2xl leading-none text-[#1c1915]">{value}</p>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/70 bg-white p-4">
      <h2 className="text-sm font-medium text-[#6b645c]">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-[#6b645c]">{label}</dt>
      <dd className="mt-0.5 leading-5 text-[#1c1915]">{children}</dd>
    </div>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children: ReactNode[] }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-sm font-medium text-[#6b645c]">{title}</h2>
      {children.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div> : <p className="text-sm text-[#6b645c]">{empty}</p>}
    </section>
  );
}
