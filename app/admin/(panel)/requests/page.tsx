import { Suspense } from "react";
import { PageHeading, RecordCard, RecordGrid, RecordName } from "@/components/admin/fields";
import { EmptyState, StatusBadge, Warning } from "@/components/admin/ui";
import { NewEventDrawer } from "@/components/admin/NewRecords";
import { formatDollars } from "@/content/pricing";
import { formatClock, formatWhen, newYorkToday, relativeDay } from "@/lib/admin/dates";
import { loadRequests } from "@/lib/admin/data";
import { mapsUrl, telHref } from "@/lib/admin/clients";
import { NewTabNote } from "@/components/ui";
import { adminPath } from "@/lib/admin/path";
import { mailHref, requestText, smsHref } from "@/lib/admin/reminder";
import { dateOf, groupRequests, requestGroups } from "@/lib/admin/request-groups";
import { requestNextStep } from "@/lib/admin/todo";

export default function RequestsPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading requests…</p>}>
      <Requests />
    </Suspense>
  );
}

async function Requests() {
  const { rows, warning } = await loadRequests();
  const today = newYorkToday();
  const groups = groupRequests(rows, today);
  return (
    <>
      <PageHeading title="Requests" lede="New requests first, soonest date at the top. Tap a request to set the slots, the quote and the payment link." action={<NewEventDrawer />} />
      <Warning message={warning} />
      {rows.length ? null : <EmptyState>No event or program requests yet.</EmptyState>}
      {rows.length
        ? requestGroups.map((group) =>
            groups[group.id].length || group.empty ? (
              <section key={group.id} className="mb-8">
                <h2 className="mb-3 font-display text-2xl leading-none">
                  {group.title} <span className="font-sans text-base text-muted">{groups[group.id].length}</span>
                  {/* What the booked events ahead are worth, quoted ones only. */}
                  {group.id === "booked" && booked(groups.booked) ? <span className="font-sans text-base text-muted"> · {formatDollars(booked(groups.booked))} quoted</span> : null}
                </h2>
                {groups[group.id].length ? null : <p className="text-sm text-muted">{group.empty}</p>}
                <RecordGrid>
                  {groups[group.id].map((row) => (
          <RecordCard key={row.id}>
            <div className="flex items-start justify-between gap-2">
              <RecordName href={adminPath(`/requests/${row.id}`)}>{row.organization || row.contact_name}</RecordName>
              <StatusBadge status={row.status} />
            </div>
            <p className="mt-2 text-sm text-white">
              {[row.package_name, relativeDay(row.slots?.[0]?.slot_date || row.event_date || "", today)].filter(Boolean).join(" · ")}
            </p>
            {services(row.notes) ? <p className="mt-1 text-sm text-gold">{services(row.notes)}</p> : null}
            <p className="mt-1 line-clamp-2 text-sm text-muted">
              {row.slots?.length
                ? row.slots.map((slot) => `${formatWhen(slot.slot_date, slot.start_time)}–${formatClock(slot.end_time)}`).join(", ")
                : `${formatWhen(row.event_date)} · ${row.guest_count} guests · no slots yet`}
            </p>
            {row.event_location ? <p className="mt-1 truncate text-sm text-muted">{row.event_location}</p> : null}
            <p className="mt-1 text-sm text-white">
              {row.quote_cents == null ? "No quote" : formatDollars(row.quote_cents)}
              {row.paid_at ? " · Paid" : row.payment_link_url ? " · Link sent" : ""}
            </p>
            {requestNextStep(row, today) ? (
              // First sentence only; the request page has the full hint.
              <p className="mt-1 text-sm font-medium text-sun">Next: {requestNextStep(row, today)!.split(". ")[0].replace(/\.?$/, ".")}</p>
            ) : null}
            {telHref(row.phone) || row.email || row.event_location ? (
              <p className="relative z-10 mt-1 flex flex-wrap gap-x-4 self-start text-sm">
                {telHref(row.phone) ? (
                  <>
                    <a href={telHref(row.phone)!} className="inline-flex min-h-9 items-center text-gold hover:underline">
                      Call {firstName(row.contact_name) || row.phone}
                    </a>
                    <a href={smsHref(telHref(row.phone)!, replyText(row, group.id))} aria-label={`Text ${who(row)}`} className="inline-flex min-h-9 items-center text-gold hover:underline">
                      Text
                    </a>
                  </>
                ) : null}
                {row.email ? (
                  <a href={mailHref(row.email, "Your Philly Fades request", replyText(row, group.id))} aria-label={`Email ${who(row)}`} className="inline-flex min-h-9 items-center text-gold hover:underline">
                    Email
                  </a>
                ) : null}
                {row.event_location ? (
                  <a href={mapsUrl(row.event_location)} target="_blank" rel="noreferrer" aria-label={`Directions to ${who(row)}, opens in a new tab`} className="inline-flex min-h-9 items-center text-gold hover:underline">
                    Directions
                    <NewTabNote />
                  </a>
                ) : null}
              </p>
            ) : null}
          </RecordCard>
                  ))}
                </RecordGrid>
              </section>
            ) : null,
          )
        : null}
    </>
  );
}

// Event requests carry their services as the "Services:" line of the notes.
function services(notes: string | null) {
  return notes?.match(/^Services: (.+)$/m)?.[1] ?? "";
}

function replyText(row: Parameters<typeof dateOf>[0] & { contact_name: string | null }, group: string) {
  return requestText(row.contact_name ?? "", formatWhen(dateOf(row)), group === "booked");
}

function who(row: { organization: string | null; contact_name: string | null }) {
  return row.organization || row.contact_name || "this request";
}

function booked(rows: { quote_cents: number | null }[]) {
  return rows.reduce((sum, row) => sum + (row.quote_cents ?? 0), 0);
}

function firstName(name: string | null) {
  return name?.trim().split(/\s+/)[0] ?? "";
}
