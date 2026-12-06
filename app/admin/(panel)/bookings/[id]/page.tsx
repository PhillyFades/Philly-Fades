import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminField, AdminFields, PageHeading } from "@/components/admin/fields";
import { StatusBadge } from "@/components/admin/ui";
import { formatDollars } from "@/content/pricing";
import { saveBooking } from "@/lib/admin/actions";
import { statusLabel } from "@/components/admin/design";
import { formatStamp } from "@/lib/admin/dates";
import { loadBooking, type BookingRow } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { paymentLabel, personLabel, visitPlace, visitWhen } from "@/lib/admin/visit";
import { safeGoogleUrl } from "@/lib/google";
import { addressTypeLabel, reasonLabel } from "@/content/compliance";
import { bookingKey, mapsUrl, planText, serviceStyle, serviceType, telHref } from "@/lib/admin/clients";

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
  const when = visitWhen(row);
  const place = visitPlace(row);
  const googleUrl = safeGoogleUrl(row.google_event_url);
  const fee = row.fee_cents == null ? "Fee confirmed before the visit" : formatDollars(row.fee_cents);
  return (
    <>
      <Link href={adminPath("/bookings")} className="text-xs text-muted hover:text-[#1c1915]">
        Home visits
      </Link>
      <PageHeading
        title={row.client_name}
        lede={personLabel(row.demographic_category)}
        action={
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
                    ...(statuses.includes(row.status) ? [] : [{ value: row.status, label: row.status }]),
                  ]}
                />
                <AdminField label="Scheduled date" name="scheduled_date" type="date" width="narrow" defaultValue={row.scheduled_date || ""} />
                <AdminField label="Scheduled time" name="scheduled_time" type="time" width="narrow" defaultValue={(row.scheduled_time || "").slice(0, 5)} />
                <AdminField label="Internal notes" name="internal_notes" defaultValue={row.internal_notes || ""} rows={3} span={3} />
              </AdminFields>
            </AdminForm>
          </EditDrawer>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <KeyFact label="Who">
          <Link href={adminPath(`/clients/${bookingKey(row)}`)} className="text-lg leading-6 text-[#1c1915] underline decoration-[#d9d1c3] underline-offset-4 hover:decoration-[#1c1915]">
            {row.client_name}
          </Link>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm leading-5">
            {telHref(row.client_phone) ? (
              <a href={telHref(row.client_phone)!} className="text-[#8a5a12] hover:underline">
                {row.client_phone}
              </a>
            ) : null}
            {row.client_email ? (
              <a href={`mailto:${row.client_email}`} className="text-[#8a5a12] hover:underline">
                {row.client_email}
              </a>
            ) : null}
            {!row.client_phone && !row.client_email ? <span className="text-muted">No phone or email</span> : null}
          </p>
          {row.booking_on_behalf ? (
            <p className="mt-2 text-sm leading-5 text-muted">
              Booked by {row.referrer_name}
              {row.referrer_organization ? `, ${row.referrer_organization}` : ""}
              {row.referrer_contact ? ` · ${row.referrer_contact}` : ""}
            </p>
          ) : null}
        </KeyFact>
        <KeyFact label="What">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${serviceStyle[serviceType(row)].chip}`}>{serviceStyle[serviceType(row)].label}</span>
            <p className="text-lg leading-6 text-[#1c1915]">{planText(row.fee_plan)}</p>
            <StatusBadge status={row.status} />
          </div>
          <p className="mt-1 text-sm leading-5 text-[#1c1915]">{fee}</p>
          <p className="mt-1 text-sm text-muted">{paymentLabel(row.payment_method)}</p>
          {row.membership_id ? (
            <p className="mt-2 text-sm">
              <Link href={adminPath(`/memberships/${row.membership_id}`)} className="text-sun underline">
                Open the care plan
              </Link>
            </p>
          ) : null}
        </KeyFact>
        <KeyFact label="Where">
          <a href={mapsUrl(place.line)} target="_blank" rel="noreferrer" className="text-lg leading-6 text-[#1c1915] underline decoration-[#d9d1c3] underline-offset-4 hover:decoration-[#1c1915]">
            {place.line}
          </a>
          <p className="mt-1 text-sm text-muted">
            {[addressTypeLabel(row.service_address_type), place.county ? `${place.county} County` : ""].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-2 text-sm">
            <a href={mapsUrl(place.line)} target="_blank" rel="noreferrer" className="text-sun underline">
              Directions in Google Maps
            </a>
          </p>
        </KeyFact>
        <KeyFact label="When">
          <p className="text-lg leading-6 text-[#1c1915]">{when.primary}</p>
          <p className="mt-1 text-sm text-muted">{when.note}</p>
          {googleUrl ? (
            <p className="mt-2 text-sm">
              <a href={googleUrl} className="text-sun underline">
                Open in Google Calendar
              </a>
            </p>
          ) : null}
        </KeyFact>
      </div>
      <More row={row} />
    </>
  );
}

function disability(value: string | null | undefined) {
  const text = String(value ?? "").replaceAll("_", " ").trim();
  return text ? text[0].toUpperCase() + text.slice(1) : "";
}

function KeyFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-[#e4dfd6] bg-white p-4">
      <h2 className="text-sm text-muted">{label}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function More({ row }: { row: BookingRow }) {
  const log = row as BookingRow & {
    qualifying_reason?: string | null;
    service_address_type?: string | null;
    attested_at?: string | null;
    barber_license?: string | null;
  };
  const lines = [
    ["Qualifying reason", reasonLabel(log.qualifying_reason) || "Not recorded (booked before the intake)"],
    ["Address type", addressTypeLabel(log.service_address_type) || "Not recorded"],
    ["Certified", log.attested_at ? formatStamp(log.attested_at) : row.eligibility_confirmed ? "Yes, at booking" : ""],
    ["Barber license", log.barber_license || "Pending"],
    ["Veteran", row.is_veteran == null ? "" : row.is_veteran ? "Yes" : "No"],
    ["Disability", disability(row.has_disability)],
    ["Barber", row.barber_name],
    ["Leaves from", row.dispatched_from],
    ["Logged", formatStamp(row.created_at)],
    ["Notes", row.notes || ""],
    ["Internal notes", row.internal_notes || ""],
  ].filter(([, value]) => value);
  if (!lines.length) return null;
  return (
    <section className="mt-6">
      <h2 className="text-sm text-muted">Dispatch log</h2>
      <dl className="mt-2 divide-y divide-white/10">
        {lines.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-2 sm:grid-cols-[9rem_1fr]">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-sm leading-5 text-[#6b645c]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
