import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminCheck, AdminField, AdminFields, PageHeading, ReadOnlyField, ReadOnlyGrid, RecordCard } from "@/components/admin/fields";
import { StatusBadge } from "@/components/admin/ui";
import { addSlot, deleteSlot, makeEventPaymentLink, offerToStaff, saveRequest, sendEventInvoice } from "@/lib/admin/actions";
import { loadRequest, loadStaff } from "@/lib/admin/data";
import { matchStaff, nailTechsFromNotes, skillsForNotes, staffSkills } from "@/lib/staff";
import { adminPath } from "@/lib/admin/path";
import { formatDollars } from "@/content/pricing";
import { formatClock, formatStamp, formatWhen, newYorkToday, relativeDay } from "@/lib/admin/dates";
import { statusLabel } from "@/components/admin/design";
import { mapsUrl, telHref } from "@/lib/admin/clients";
import { paymentLinkText, requestText, smsHref, staffEventText } from "@/lib/admin/reminder";
import { dateOf } from "@/lib/admin/request-groups";
import { NewTabNote } from "@/components/ui";
import { requestNextStep } from "@/lib/admin/todo";

const statuses = ["requested", "reviewing", "scheduled", "confirmed", "declined", "completed", "cancelled"];

export default function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading the request…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row, staff] = await Promise.all([loadRequest(id), loadStaff()]);
  if (!row) notFound();
  const needed = skillsForNotes(row.notes);
  const offered = staff.rows.filter((person) => row.offered_staff?.includes(person.id));
  const matching = matchStaff(staff.rows, needed, row.offered_staff ?? []);
  const techs = nailTechsFromNotes(row.notes);
  const next = requestNextStep(row, newYorkToday());
  return (
    <>
      <Link href={adminPath("/requests")} className="inline-flex min-h-9 items-center text-sm text-sun hover:underline">
        ← All requests
      </Link>
      <PageHeading
        title={row.organization || row.contact_name}
        lede={row.package_name}
        action={
          <div className="flex items-center gap-2">
            <EditDrawer title="Edit request">
              <AdminForm action={saveRequest}>
                <input type="hidden" name="id" value={row.id} />
                <AdminFields>
                  <AdminField
                    label="Status"
                    name="status"
                    width="narrow"
                    defaultValue={row.status}
                    options={statuses.map((value) => ({ value, label: statusLabel(value) }))}
                  />
                  <AdminField
                    label="Quote"
                    name="quote"
                    width="narrow"
                    inputMode="decimal"
                    defaultValue={row.quote_cents == null ? "" : row.quote_cents / 100}
                  />
                  <AdminField label="Notes" name="admin_notes" defaultValue={row.admin_notes || ""} rows={3} span={3} />
                </AdminFields>
              </AdminForm>
            </EditDrawer>
            {row.paid_at ? null : (
              <EditDrawer title="Payment link" trigger={row.payment_link_url ? "New payment link" : "Payment link"}>
                <AdminForm action={makeEventPaymentLink} submitLabel={row.payment_link_url ? "Make a new link" : "Make the link"}>
                  <input type="hidden" name="id" value={row.id} />
                  <p className="text-sm leading-5 text-muted">
                    {row.quote_cents
                      ? `A Stripe link for the ${formatDollars(row.quote_cents)} quote that can be paid once. Send it to ${row.contact_name}. The request turns confirmed when it is paid.`
                      : "Set the quote with Edit first."}
                    {row.payment_link_url ? " Making a new link switches off the old one." : ""}
                  </p>
                  {row.phone ? <AdminCheck name="text_link" label={`Text the link to ${row.phone}`} defaultChecked /> : null}
                  {row.payment_link_url ? (
                    <label className="block text-xs text-muted">
                      Current link
                      <input readOnly value={row.payment_link_url} className="mt-1" />
                    </label>
                  ) : null}
                </AdminForm>
                {row.payment_link_url ? (
                  <div className="mt-6 border-t border-line pt-4">
                    <AdminForm
                      action={sendEventInvoice}
                      submitLabel="Send invoice"
                      confirmText={row.email ? `Email the ${formatDollars(row.payment_link_cents ?? 0)} invoice to ${row.email}?` : undefined}
                    >
                      <input type="hidden" name="id" value={row.id} />
                      <h3 className="font-display text-lg leading-none">Invoice</h3>
                      <p className="text-sm leading-5 text-muted">
                        {row.email
                          ? `Emails ${row.email} an invoice for ${formatDollars(row.payment_link_cents ?? 0)} with a Pay button for the current link, from the desk Gmail.`
                          : "Add the client's email with Edit first."}
                      </p>
                    </AdminForm>
                  </div>
                ) : null}
              </EditDrawer>
            )}
            <EditDrawer title="Add a 4-hour slot" trigger="+ Slot" tone="primary">
              <AdminForm action={addSlot} submitLabel="Add slot">
                <input type="hidden" name="inquiry_id" value={row.id} />
                <AdminFields>
                  <AdminField label="Date" name="slot_date" type="date" width="narrow" defaultValue={row.slots?.length ? undefined : row.event_date || undefined} required />
                  <AdminField label="Start" name="start_time" type="time" width="narrow" required />
                </AdminFields>
                <p className="text-xs text-muted">The end time is four hours later.</p>
              </AdminForm>
            </EditDrawer>
          </div>
        }
      />
      {next ? (
        <p className="-mt-3 mb-5 rounded-xl border border-sun/40 bg-sun/10 px-3 py-2 text-sm text-white">
          <span className="font-semibold text-sun">Next:</span> {next}
        </p>
      ) : null}
      <ReadOnlyGrid>
        <ReadOnlyField label="Status" value={<StatusBadge status={row.status} />} />
        <ReadOnlyField label="Contact" value={row.contact_name} />
        <ReadOnlyField label="Email" value={row.email ? <a href={`mailto:${row.email}`} className="inline-flex min-h-9 items-center break-all text-gold hover:underline">{row.email}</a> : null} />
        <ReadOnlyField
          label="Phone"
          value={
            telHref(row.phone) ? (
              <span className="flex flex-wrap gap-x-4">
                <a href={telHref(row.phone)!} className="inline-flex min-h-9 items-center text-gold hover:underline">{row.phone}</a>
                <a href={smsHref(telHref(row.phone)!, requestText(row.contact_name, formatWhen(dateOf(row)), row.status === "confirmed" || row.status === "scheduled"))} className="inline-flex min-h-9 items-center text-gold hover:underline">Text</a>
              </span>
            ) : row.phone
          }
        />
        <ReadOnlyField label="Date" value={row.event_date ? `${formatWhen(row.event_date)} · ${relativeDay(row.event_date)}` : null} />
        <ReadOnlyField label="Guests" value={row.guest_count} />
        <ReadOnlyField label="Quote" value={row.quote_cents == null ? <span className="text-muted">Not quoted yet</span> : formatDollars(row.quote_cents)} />
        <ReadOnlyField label="Location type" value={row.location_type ? String(row.location_type).replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase()) : null} />
        <ReadOnlyField label="Location" value={row.event_location ? <a href={mapsUrl(row.event_location)} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center text-gold hover:underline">{row.event_location}<NewTabNote /></a> : null} wide />
        <ReadOnlyField
          label="Payment"
          value={
            row.paid_at
              ? `Paid ${formatDollars(row.amount_paid_cents ?? 0)} on ${formatStamp(row.paid_at)}`
              : row.payment_link_url
                ? (
                  <>
                    {`Link for ${formatDollars(row.payment_link_cents ?? 0)} sent, not paid yet${row.payment_link_cents !== row.quote_cents ? ". The quote changed, so make a new link" : ""}`}
                    {telHref(row.phone) && row.payment_link_cents === row.quote_cents ? (
                      <a href={smsHref(telHref(row.phone)!, paymentLinkText(row.contact_name, formatWhen(dateOf(row)), row.payment_link_url))} className="ml-3 inline-flex min-h-9 items-center text-gold hover:underline">
                        Text the link again
                      </a>
                    ) : null}
                  </>
                )
                : "No payment link yet"
          }
          wide
        />
        <ReadOnlyField label="Notes" value={row.notes} wide />
        <ReadOnlyField label="Admin notes" value={row.admin_notes} wide />
      </ReadOnlyGrid>
      <div className="mb-2 mt-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl leading-none">Staff</h2>
        <EditDrawer title="Offer to staff" trigger="Offer to staff">
          <AdminForm action={offerToStaff} submitLabel="Text the offer">
            <input type="hidden" name="id" value={row.id} />
            <p className="text-sm leading-5 text-muted">
              Texts the date, area, guest count and skills needed to everyone taking gigs with a checked skill. It leaves out the client&apos;s name and contact. Staff already offered this event are skipped.
            </p>
            <fieldset>
              <legend className="mb-2 text-xs text-muted">Skills needed</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {staffSkills.map((skill) => (
                  <label key={skill.id} className="inline-flex items-center gap-2 text-sm text-white">
                    <input type="checkbox" name="skills" value={skill.id} defaultChecked={needed.includes(skill.id)} />
                    {skill.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </AdminForm>
        </EditDrawer>
      </div>
      <p className="text-sm text-soft">
        Needs {needed.map((skill) => staffSkills.find((item) => item.id === skill)?.label ?? skill).join(", ")}
        {techs ? `, ${techs} nail tech${techs > 1 ? "s" : ""}` : ""}.{" "}
        {offered.length ? "" : "Not offered to staff yet. "}
        {matching.length ? `Can still offer to ${matching.map((person) => person.name).join(", ")}.` : offered.length ? "" : "No staff with these skills yet."}
      </p>
      {offered.length ? (
        // Who was offered, each with a text that names this event, so Mike can follow up without leaving the request.
        <>
          <p className="mt-2 text-xs text-muted">Offered to</p>
          <ul className="text-sm">
          {offered.map((person) => (
            <li key={person.id} className="flex flex-wrap items-center gap-x-3">
              <Link href={adminPath("/staff")} className="inline-flex min-h-9 items-center text-white hover:text-sun">
                {person.name}
              </Link>
              {telHref(person.phone) ? (
                <a
                  href={smsHref(telHref(person.phone)!, staffEventText(person.name, row.package_name, formatWhen(dateOf(row))))}
                  className="inline-flex min-h-9 items-center text-gold hover:underline"
                >
                  Text about it
                </a>
              ) : null}
            </li>
          ))}
          </ul>
        </>
      ) : null}
      <h2 className="mb-2 mt-6 font-display text-xl leading-none">4-hour slots</h2>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {(row.slots ?? []).length ? (
          row.slots.map((slot) => (
            <RecordCard key={slot.id}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-white">
                  {formatWhen(slot.slot_date, slot.start_time)}–{formatClock(slot.end_time)}
                </p>
                <AdminForm action={deleteSlot} confirmText="Remove this slot?" submitLabel="Delete" tone="danger" compact>
                  <input type="hidden" name="id" value={slot.id} />
                  <input type="hidden" name="inquiry_id" value={row.id} />
                </AdminForm>
              </div>
            </RecordCard>
          ))
        ) : (
          <p className="text-sm text-muted">No slots yet.</p>
        )}
      </div>
    </>
  );
}
