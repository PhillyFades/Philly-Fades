import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PageHeading } from "@/components/admin/fields";
import { InviteClientDrawer, MemberVisitForm, NewBookingDrawer } from "@/components/admin/NewRecords";
import { EditDrawer } from "@/components/admin/drawer";
import { carryoverUsage, usageSentence, visitMoment, visitsAllowed, visitsForMember } from "@/lib/schedule";
import { AdminForm } from "@/components/admin/Form";
import { EditClientDrawer } from "@/components/admin/EditClient";
import { deleteClient } from "@/lib/admin/actions";
import { StatusBadge } from "@/components/admin/ui";
import { VisitCard } from "@/components/admin/VisitCard";
import { ClientBilling } from "@/components/admin/Billing";
import { addressTypeLabel, reasonLabel } from "@/content/compliance";
import { formatDollars } from "@/content/pricing";
import { contactHref, dueForCut, mapsUrl, serviceType, telHref } from "@/lib/admin/clients";
import { checkInText, smsHref, visitReminder } from "@/lib/admin/reminder";
import { formatStamp, formatWhen, newYorkToday } from "@/lib/admin/dates";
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
  const first = name.trim().split(/\s+/)[0];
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
  // Text opens with the next visit's confirmation, or the check-in nudge when they are due for a cut (the same rule as the Clients list).
  const next = open[0];
  const lastDone = past.find((row) => row.status !== "cancelled" && dateOf(row) < today);
  const textBody = next
    ? visitReminder(name, formatWhen(dateOf(next), next.scheduled_time || next.requested_time), visitPlace(next).line)
    : lastDone && dueForCut({ last: dateOf(lastDone), next: "" }, today)
      ? checkInText(name)
      : `Hi ${first}, it's Mike from Philly Fades. `;
  const stamps = visits.map((row) => {
    const moment = visitMoment(row);
    return { id: row.id, membershipId: row.membership_id, email: row.client_email || "", paymentMethod: row.payment_method, status: row.status, date: moment.date, time: moment.start };
  });
  const usage = (row: (typeof plans)[number]) => carryoverUsage(visitsForMember(row, stamps), today, visitsAllowed(row.tier_id, null, row.visits_per_month));
  const completed = visits.filter((row) => row.status === "completed").length;
  // Care plan visits store the monthly plan price as their fee, so counting them would bill the plan once per cut.
  const spent = visits.filter((row) => row.status === "completed" && row.fee_cents && serviceType(row) !== "care_plan").reduce((sum, row) => sum + (row.fee_cents || 0), 0);

  const referrers = [
    ...new Map(
      visits
        .filter((row) => row.booking_on_behalf && row.referrer_name)
        .map((row) => [`${row.referrer_name}|${row.referrer_organization}`, row] as const),
    ).values(),
  ];
  // Each note says where it came from, so the client's own words read apart from Mike's.
  const notes = [
    ...byNewest.flatMap((row) => [
      { text: row.notes, from: `Visit ${formatWhen(dateOf(row))} · from the booking` },
      { text: row.internal_notes, from: `Visit ${formatWhen(dateOf(row))} · your note` },
    ]),
    ...plans.flatMap((row) => [
      { text: row.household_notes, from: `${row.tier_name} · household note` },
      { text: row.admin_notes, from: `${row.tier_name} · your note` },
    ]),
  ].filter((note): note is { text: string; from: string } => Boolean(note.text && String(note.text).trim()));

  return (
    <>
      <Link href={adminPath("/clients")} className="inline-flex min-h-9 items-center text-sm text-sun hover:underline">
        ← All clients
      </Link>
      <PageHeading
        title={
          <EditClientDrawer client={{ name, phone, email }} profile>
            {name}
          </EditClientDrawer>
        }
        lede={[personLabel(category), `Client since ${formatStamp(earliest(visits, plans) || account?.invitedAt)}`, accountStatus(account)].filter(Boolean).join(" · ")}
        action={
          <div className="flex flex-wrap gap-2">
            <NewBookingDrawer
              trigger="Book a visit"
              client={{
                client_name: name,
                client_phone: phone,
                client_email: email,
                address_line1: latest?.address_line1,
                address_line2: latest?.address_line2,
                city: latest?.city,
                state: latest?.state,
                zip: latest?.zip,
                qualifying_reason: withReason?.qualifying_reason || account?.reason,
                service_address_type: withReason?.service_address_type ?? latest?.service_address_type ?? account?.addressType,
              }}
            />
            <InviteClientDrawer name={name} email={email} phone={phone} trigger={account ? "Resend account invite" : "Send account invite"} />
          </div>
        }
      />

      <div className="-mt-2 mb-6 flex flex-wrap gap-2">
        {tel ? <Action href={tel} verb="Call">{phone}</Action> : <Missing>{phone || "No phone on file"}</Missing>}
        {tel ? (
          <Action href={smsHref(tel, textBody)} verb="Text">
            {first}
          </Action>
        ) : null}
        {email ? <Action href={`mailto:${email}`} verb="Email">{email}</Action> : <Missing>No email on file</Missing>}
        {addresses.length ? (
          addresses.map((line) => (
            <Action key={line} href={mapsUrl(line)} verb="Map" external>
              {line}
            </Action>
          ))
        ) : (
          <Missing>No address on file</Missing>
        )}
      </div>

      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-4 sm:grid-cols-4">
        <Stat label="Upcoming" value={String(open.length)} />
        <Stat label="Completed" value={String(completed)} />
        <Stat label="Care plans" value={String(plans.length)} />
        <Stat label="Paid for visits" value={spent ? formatDollars(spent) : "—"} />
      </dl>

      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Eligibility">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
            <Row label="Qualifying reason">
              {withReason || account?.reason ? reasonLabel(withReason?.qualifying_reason || account?.reason) : <span className="text-gold">Not recorded yet</span>}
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
                <li key={row.id} className="rounded-xl bg-[#a796ff]/10 px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <Link href={adminPath(`/memberships/${row.id}`)} className="inline-flex min-h-9 items-center font-semibold text-[#c9bdff] hover:underline">
                      {row.tier_name}
                    </Link>
                    <StatusBadge status={row.status} />
                  </div>
                  <p className="mt-1 text-sm text-white">
                    {formatDollars(row.price_cents)}/mo · {row.visits_per_month} {row.visits_per_month === 1 ? "visit" : "visits"} a month
                  </p>
                  <p className="text-xs text-muted">Started {formatStamp(row.created_at)}</p>
                  {row.status === "active"
                    ? (() => {
                        const { used, allowed } = usage(row);
                        return (
                          <>
                            <p className="mt-1 text-sm text-soft">{usageSentence(used, allowed, today)}</p>
                            {used < allowed ? (
                              <div className="mt-2">
                                <EditDrawer title={`Add a visit for ${row.full_name}`} trigger="Add a plan visit" tone="primary">
                                  <p className="mb-3 text-sm leading-5 text-muted">
                                    {usageSentence(used, allowed, today)} The date has to be open and clear of other visits and events.
                                  </p>
                                  <MemberVisitForm id={row.id} />
                                </EditDrawer>
                              </div>
                            ) : null}
                          </>
                        );
                      })()
                    : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No care plan. Pays per home visit.</p>
          )}
          {referrers.length ? (
            <div className="mt-4 border-t border-line pt-3">
              <h3 className="text-xs font-medium text-muted">Booked on their behalf by</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {referrers.map((row) => (
                  <li key={row.id}>
                    {row.referrer_name}
                    {row.referrer_organization ? `, ${row.referrer_organization}` : ""}
                    {row.referrer_contact ? (
                      contactHref(row.referrer_contact) ? (
                        <a href={contactHref(row.referrer_contact)!} className="flex min-h-9 items-center break-all text-xs text-gold hover:underline">
                          {row.referrer_contact}
                        </a>
                      ) : (
                        <span className="block text-xs text-muted">{row.referrer_contact}</span>
                      )
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Panel>
      </div>

      <ClientBilling visits={visits} plans={plans} />

      <Section title="Upcoming visits" empty="Nothing on the books.">
        {open.map((row) => (
          <VisitCard key={row.id} row={row} hideClient />
        ))}
      </Section>
      <Section title="Visit history" empty="No past visits yet.">
        {past.map((row) => (
          <VisitCard key={row.id} row={row} hideClient />
        ))}
      </Section>

      {notes.length ? (
        <section className="mt-8">
          <h2 className="text-sm font-medium text-muted">Notes</h2>
          <ul className="mt-2 space-y-2">
            {notes.filter((note, index) => notes.findIndex((other) => other.text === note.text) === index).map((note) => (
              <li key={note.text} className="rounded-xl border border-line bg-card px-3 py-2 text-sm leading-5 text-white">
                <span className="block text-xs text-muted">{note.from}</span>
                {note.text}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <p className="mr-auto max-w-xl text-sm leading-5 text-muted">
          Deleting removes this client&apos;s {visits.length} visit{visits.length === 1 ? "" : "s"} and {plans.length} care plan{plans.length === 1 ? "" : "s"}
          {account ? ", and their sign-in account" : ""}. Clients with a charged visit or live Stripe billing cannot be deleted.
        </p>
        <AdminForm
          action={deleteClient}
          confirmText={`Delete ${name} and all of their visits and care plans for good? This cannot be undone.`}
          submitLabel="Delete client"
          tone="danger"
          compact
        >
          <input type="hidden" name="key" value={key} />
        </AdminForm>
      </section>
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
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 font-display text-2xl leading-none text-white">{value}</dd>
    </div>
  );
}

const pill = "inline-flex min-h-10 max-w-full items-center rounded-full border px-4 py-2 text-sm leading-5";

function Action({ href, verb, external, children }: { href: string; verb: string; external?: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className={`${pill} gap-2 break-all border-line bg-white/5 font-medium text-white hover:bg-white/10`}
    >
      <span className="text-xs font-normal text-muted">{verb}</span>
      {children}
    </a>
  );
}

function Missing({ children }: { children: ReactNode }) {
  return <span className={`${pill} border-dashed border-line text-muted`}>{children}</span>;
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-sm font-medium text-muted">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 leading-5 text-white">{children}</dd>
    </div>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children: ReactNode[] }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-sm font-medium text-muted">{title}</h2>
      {children.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div> : <p className="text-sm text-muted">{empty}</p>}
    </section>
  );
}
