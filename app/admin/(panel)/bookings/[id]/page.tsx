import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { EditClientDrawer } from "@/components/admin/EditClient";
import { NewBookingDrawer } from "@/components/admin/NewRecords";
import { AdminField, AdminFields } from "@/components/admin/fields";
import { StatusBadge } from "@/components/admin/ui";
import { formatDollars } from "@/content/pricing";
import { deleteBooking, saveBooking } from "@/lib/admin/actions";
import { statusLabel } from "@/components/admin/design";
import { formatStamp, newYorkToday } from "@/lib/admin/dates";
import { nextStep } from "@/lib/admin/todo";
import { loadBooking, loadMembership, type BookingRow } from "@/lib/admin/data";
import { VisitPayment } from "@/components/admin/Billing";
import { adminPath } from "@/lib/admin/path";
import { personLabel, visitPlace, visitWhen } from "@/lib/admin/visit";
import { safeGoogleUrl } from "@/lib/google";
import { addressTypeLabel, attestationText, licenses, reasonLabel } from "@/content/compliance";
import { mailHref, smsHref, visitReminder } from "@/lib/admin/reminder";
import { bookingKey, contactHref, mapsUrl, planText, serviceStyle, serviceType, telHref } from "@/lib/admin/clients";

const statuses = ["new", "confirmed", "scheduled", "completed", "cancelled"];

export default function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading the visit…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await loadBooking(id);
  if (!row) notFound();
  const plan = row.membership_id ? await loadMembership(row.membership_id) : null;
  const when = visitWhen(row);
  const place = visitPlace(row);
  const type = serviceType(row);
  const style = serviceStyle[type];
  const tel = telHref(row.client_phone);
  const googleUrl = safeGoogleUrl(row.google_event_url);
  const closed = row.status === "cancelled" || row.status === "completed";
  // Open visits get a prefilled confirmation in the text and email; closed ones just open a blank message.
  const reminder = closed ? "" : visitReminder(row.client_name, when.primary, place.line);
  const sms = tel ? (reminder ? smsHref(tel, reminder) : tel.replace("tel:", "sms:")) : null;
  const mail = row.client_email ? (reminder ? mailHref(row.client_email, `Your home visit, ${when.primary}`, reminder) : `mailto:${row.client_email}`) : null;
  // The coordinator who booked gets the same confirmation, naming the client, by text or email.
  const referrer = row.booking_on_behalf ? contactHref(row.referrer_contact) : null;
  const referrerNote = reminder && referrer ? visitReminder(row.referrer_name ?? "", when.primary, place.line, row.client_name) : "";
  const referrerHref = !referrerNote ? null : referrer!.startsWith("tel:") ? smsHref(referrer!, referrerNote) : mailHref(row.referrer_contact!.trim(), `Home visit for ${row.client_name}, ${when.primary}`, referrerNote);
  const today = newYorkToday();
  const next = nextStep(row, today);
  // A done visit offers the next one four weeks out (or tomorrow if that has passed), with the client filled in.
  const fourWeeks = new Date(Date.parse(`${row.scheduled_date || row.requested_date}T00:00:00Z`) + 28 * 86_400_000).toISOString().slice(0, 10);
  const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const fee = row.fee_cents == null ? "Total confirmed before the visit" : formatDollars(row.fee_cents);
  const profile = adminPath(`/clients/${bookingKey(row)}`);

  return (
    <>
      <Link href={adminPath("/bookings")} className="inline-flex min-h-9 items-center text-sm text-sun hover:underline">
        ← All home visits
      </Link>

      <section className={`frost-tint tint-${type} relative mt-3 overflow-hidden p-6 pl-7 ${closed ? "opacity-80" : ""}`}>
        <span aria-hidden className={`absolute inset-y-4 left-0 w-1.5 rounded-r-full ${style.bar}`} />
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-white/70 ${style.chip}`}>{style.label}</span>
          <StatusBadge status={row.status} />
        </div>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[2.2rem] leading-none tracking-tight text-white">{when.primary}</h1>
            <p className="mt-2 text-sm text-soft">{when.note}</p>
            <p className="mt-3 text-lg font-semibold text-white">
              {planText(row.fee_plan)} {planText(row.fee_plan).includes(fee) ? null : <span className="font-normal text-soft">· {fee}</span>}
            </p>
            <p className="mt-1 text-sm text-soft">
              for{" "}
              <Link href={profile} className="font-semibold text-white underline decoration-[#1c1915]/30 underline-offset-4 hover:decoration-[#1c1915]">
                {row.client_name}
              </Link>
              <span className="-my-2 ml-1 inline-flex align-middle">
                <EditClientDrawer client={{ name: row.client_name, phone: row.client_phone, email: row.client_email }} />
              </span>
            </p>
          </div>
          <EditDrawer title="Edit visit">
            <AdminForm action={saveBooking}>
              <input type="hidden" name="id" value={row.id} />
              <AdminFields>
                <AdminField
                  label="Status"
                  name="status"
                  width="narrow"
                  defaultValue={row.status}
                  options={[
                    ...statuses.map((status) => ({ value: status, label: statusLabel(status) })),
                    ...(statuses.includes(row.status) ? [] : [{ value: row.status, label: statusLabel(row.status) }]),
                  ]}
                />
                <AdminField label="Scheduled date" name="scheduled_date" type="date" width="narrow" defaultValue={row.scheduled_date || ""} />
                <AdminField label="Scheduled time" name="scheduled_time" type="time" width="narrow" defaultValue={(row.scheduled_time || "").slice(0, 5)} />
                <AdminField label="Internal notes" name="internal_notes" defaultValue={row.internal_notes || ""} rows={3} span={3} />
              </AdminFields>
            </AdminForm>
          </EditDrawer>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {next ? <StatusButton row={row} status={next.status} label={next.label} /> : null}
          {row.status === "completed" ? (
            <NewBookingDrawer
              trigger="Book the next visit"
              date={fourWeeks > today ? fourWeeks : tomorrow}
              client={{
                client_name: row.client_name,
                client_phone: row.client_phone,
                client_email: row.client_email,
                address_line1: row.address_line1,
                address_line2: row.address_line2,
                city: row.city,
                state: row.state,
                zip: row.zip,
                qualifying_reason: row.qualifying_reason,
                service_address_type: row.service_address_type,
              }}
            />
          ) : null}
          {tel ? <Pill href={tel}>Call</Pill> : null}
          {sms ? <Pill href={sms}>Text</Pill> : null}
          {mail ? <Pill href={mail}>Email</Pill> : null}
          <Pill href={mapsUrl(place.line)} external>
            Directions
          </Pill>
          <Pill href={profile}>Client profile</Pill>
          {googleUrl ? (
            <Pill href={googleUrl} external>
              Google Calendar
            </Pill>
          ) : null}
          {closed ? null : (
            <span className="ml-auto">
              <StatusButton row={row} status="cancelled" label="Cancel visit" danger />
            </span>
          )}
        </div>
      </section>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Panel label="Client">
          <div className="-my-1.5 flex items-center justify-between gap-2">
            <Link href={profile} className="text-lg font-semibold text-white underline decoration-[#d9d1c3] underline-offset-4 hover:decoration-[#1c1915]">
              {row.client_name}
            </Link>
            <EditClientDrawer client={{ name: row.client_name, phone: row.client_phone, email: row.client_email }} />
          </div>
          <div className="mt-1 text-sm">
            {tel ? (
              <a href={tel} className="flex min-h-9 items-center text-gold hover:underline">
                {row.client_phone}
              </a>
            ) : null}
            {row.client_email ? (
              <a href={`mailto:${row.client_email}`} className="flex min-h-9 items-center break-all text-gold hover:underline">
                {row.client_email}
              </a>
            ) : null}
            {!tel && !row.client_email ? <p className="text-soft">No phone or email on file</p> : null}
          </div>
          {row.demographic_category ? <p className="mt-2 text-xs text-soft">Client type: {personLabel(row.demographic_category)}</p> : null}
          {row.booking_on_behalf ? (
            <p className="mt-2 text-sm leading-5 text-soft">
              Booked by {row.referrer_name}
              {row.referrer_organization ? `, ${row.referrer_organization}` : ""}
              {row.referrer_contact ? " · " : ""}
              {referrer ? (
                <a href={referrer} className="break-all text-gold hover:underline">
                  {row.referrer_contact}
                </a>
              ) : (
                row.referrer_contact
              )}
              {referrerHref ? (
                <>
                  {" · "}
                  <a href={referrerHref} className="whitespace-nowrap text-gold hover:underline">
                    {referrer!.startsWith("tel:") ? "Text to confirm" : "Email to confirm"}
                  </a>
                </>
              ) : null}
            </p>
          ) : null}
        </Panel>
        <Panel label="Where">
          <a href={mapsUrl(place.line)} target="_blank" rel="noreferrer" className="text-lg leading-6 text-white underline decoration-[#d9d1c3] underline-offset-4 hover:decoration-[#1c1915]">
            {place.line}
          </a>
          <p className="mt-1 text-sm text-soft">
            {[addressTypeLabel(row.service_address_type), place.county ? `${place.county} County` : ""].filter(Boolean).join(" · ")}
          </p>
        </Panel>
        <Panel label="Payment">
          <p className="mb-2 text-lg text-white">{fee}</p>
          <VisitPayment row={row} plan={plan} />
        </Panel>
      </div>

      <DispatchLog row={row} />

      <section className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <p className="mr-auto max-w-xl text-sm leading-5 text-muted">
          Delete is for test, duplicate or spam visits. A real visit that is not happening should be cancelled, so it stays in the client&apos;s history.
        </p>
        <AdminForm
          action={deleteBooking}
          confirmText={`Delete this visit for ${row.client_name} for good? This cannot be undone.`}
          submitLabel="Delete visit"
          tone="danger"
          compact
        >
          <input type="hidden" name="id" value={row.id} />
        </AdminForm>
      </section>
    </>
  );
}

function StatusButton({ row, status, label, danger }: { row: BookingRow; status: string; label: string; danger?: boolean }) {
  // saveBooking writes every field, so the current schedule and notes ride along unchanged.
  return (
    <AdminForm
      action={saveBooking}
      compact
      submitLabel={label}
      tone={danger ? "danger" : "primary"}
      confirmText={danger ? "Cancel this visit? A cancellation inside 24 hours is charged half the booking." : undefined}
    >
      <input type="hidden" name="id" value={row.id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="scheduled_date" value={row.scheduled_date || ""} />
      <input type="hidden" name="scheduled_time" value={(row.scheduled_time || "").slice(0, 5)} />
      <input type="hidden" name="internal_notes" value={row.internal_notes || ""} />
    </AdminForm>
  );
}

function Pill({ href, external, children }: { href: string; external?: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className="inline-flex h-10 items-center rounded-full border border-white/20 bg-white/5 px-4 text-sm font-medium text-white hover:bg-white/10"
    >
      {children}
    </a>
  );
}

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{label}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function DispatchLog({ row }: { row: BookingRow }) {
  const missing = <span className="font-medium text-[#ffb547]">Not recorded</span>;
  const groups: [string, [string, ReactNode][]][] = [
    [
      "Eligibility",
      [
        ["Qualifying reason", reasonLabel(row.qualifying_reason) || <span className="font-medium text-[#ffb547]">Not recorded. Booked before the intake, so confirm with the client.</span>],
        ["Service address type", addressTypeLabel(row.service_address_type) || missing],
        ["Certification", row.attested_at ? `Signed ${formatStamp(row.attested_at)}` : row.eligibility_confirmed ? "Confirmed at booking (no timestamp)" : missing],
        ["Certification text", row.attested_at ? <span className="text-soft">{attestationText}</span> : null],
      ],
    ],
    [
      "Dispatch",
      [
        ["Barber", row.barber_name || missing],
        ["Barber license", row.barber_license || `${licenses.barber} (current license; not stamped on this record)`],
        ["Request logged", formatStamp(row.created_at)],
        ["Record ID", <span key="id" className="font-mono text-xs">{row.id}</span>],
      ],
    ],
    [
      "Notes",
      [
        ["Client notes", row.notes || null],
        ["Internal notes", row.internal_notes || null],
        ["Veteran", row.is_veteran == null ? null : row.is_veteran ? "Yes" : "No"],
        ["Disability", disability(row.has_disability) || null],
      ],
    ],
  ];
  return (
    <section className="mt-6 rounded-2xl border border-line bg-card p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl text-white">Dispatch log</h2>
        <p className="text-xs text-muted">The compliance record for this visit. Included in the dispatch log download.</p>
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        {groups.map(([title, lines]) => {
          const shown = lines.filter(([, value]) => value != null && value !== "");
          if (!shown.length) return null;
          return (
            <div key={title}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{title}</h3>
              <dl className="mt-2 divide-y divide-line">
                {shown.map(([label, value]) => (
                  <div key={label} className="py-2">
                    <dt className="text-xs text-muted">{label}</dt>
                    <dd className="mt-0.5 text-sm leading-5 text-white">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function disability(value: string | null | undefined) {
  const text = String(value ?? "").replaceAll("_", " ").trim();
  return text ? text[0].toUpperCase() + text.slice(1) : "";
}
