import Link from "next/link";
import { Suspense } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminCheck, AdminCheckRow, AdminField, AdminFields, Badge, PageHeading, RecordCard, RecordGrid } from "@/components/admin/fields";
import { EmptyState, Warning } from "@/components/admin/ui";
import { deleteStaff, saveStaff } from "@/lib/admin/actions";
import { loadRequests, loadStaff } from "@/lib/admin/data";
import { formatWhen, newYorkToday, relativeDay } from "@/lib/admin/dates";
import { adminPath } from "@/lib/admin/path";
import { telHref } from "@/lib/admin/clients";
import { smsHref, staffEventText } from "@/lib/admin/reminder";
import { skillCoverage, skillLabel, staffSkills, type StaffRow } from "@/lib/staff";

export default function StaffPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading staff…</p>}>
      <Staff />
    </Suspense>
  );
}

function StaffForm({ row }: { row?: StaffRow }) {
  return (
    <AdminForm action={saveStaff}>
      {row ? <input type="hidden" name="id" value={row.id} /> : null}
      <AdminFields>
        <AdminField label="Name" name="name" defaultValue={row?.name} required span={3} />
        <AdminField label="Cell" name="phone" type="tel" inputMode="tel" defaultValue={row?.phone} required />
        <AdminField label="Email (optional)" name="email" type="email" inputMode="email" defaultValue={row?.email} span={2} />
      </AdminFields>
      <fieldset>
        <legend className="mb-2 text-xs text-muted">Skills</legend>
        <AdminCheckRow>
          {staffSkills.map((skill) => (
            <label key={skill.id} className="inline-flex items-center gap-2 text-sm text-white">
              <input type="checkbox" name="skills" value={skill.id} defaultChecked={row?.skills.includes(skill.id)} />
              {skill.label}
            </label>
          ))}
        </AdminCheckRow>
      </fieldset>
      <div className="space-y-2">
        <AdminCheck name="auto_offers" label="Text them new event requests that match their skills" defaultChecked={row?.auto_offers ?? true} />
        <AdminCheck name="active" label="Taking gigs" defaultChecked={row?.active ?? true} />
      </div>
      <AdminField label="Notes" name="notes" defaultValue={row?.notes} rows={2} />
    </AdminForm>
  );
}

async function Staff() {
  const [{ rows: all, warning }, requests] = await Promise.all([loadStaff(), loadRequests()]);
  const today = newYorkToday();
  // Events still ahead that Mike already offered, so each card shows where that person may be working.
  const ahead = requests.rows
    .filter((request) => request.event_date >= today && !["declined", "cancelled", "completed"].includes(request.status))
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
  // People taking gigs first, so the ones Mike can send are on top.
  const rows = [...all].sort((a, b) => Number(b.active) - Number(a.active));
  const coverage = skillCoverage(rows);
  const gaps = coverage.filter((skill) => !skill.count);
  return (
    <>
      <PageHeading
        title="Staff"
        lede="Barbers, nail techs and other pros you send to events. When an event request comes in, everyone taking gigs with a matching skill and automatic offers on gets a text. You can also offer any request from its page."
        action={
          <EditDrawer title="Add staff" trigger="+ Staff" tone="primary">
            <StaffForm />
          </EditDrawer>
        }
      />
      <Warning message={warning} />
      {rows.length ? (
        <div className="mb-4 text-sm">
          <p className="text-muted">
            Taking gigs: {coverage.filter((skill) => skill.count).map((skill) => `${skill.label} ${skill.count}`).join(" · ") || "nobody yet"}
          </p>
          {gaps.length ? (
            <p className="mt-1 font-medium text-[#ffb547]">No one taking gigs for {gaps.map((skill) => skill.label.toLowerCase()).join(", ")} yet.</p>
          ) : null}
        </div>
      ) : null}
      {rows.length ? null : <EmptyState>No staff yet. Add the people you send to events, with their skills.</EmptyState>}
      <RecordGrid>
        {rows.map((row) => (
          <RecordCard key={row.id}>
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-2xl leading-none tracking-tight text-white">{row.name}</h2>
              <div className="flex items-center gap-2">
                <EditDrawer title={`Edit ${row.name}`} label={`Edit ${row.name}`}>
                  <StaffForm row={row} />
                  <div className="mt-6 border-t border-line pt-4">
                    <AdminForm action={deleteStaff} confirmText={`Remove ${row.name}?`} submitLabel="Remove" tone="danger" compact>
                      <input type="hidden" name="id" value={row.id} />
                    </AdminForm>
                  </div>
                </EditDrawer>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {row.skills.map((skill) => (
                <Badge key={skill}>{skillLabel(skill)}</Badge>
              ))}
            </div>
            <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
              {telHref(row.phone) ? (
                <a href={telHref(row.phone)!} className="inline-flex min-h-9 items-center text-gold hover:underline">
                  {row.phone}
                </a>
              ) : (
                <span className="inline-flex min-h-9 items-center text-soft">{row.phone}</span>
              )}
              {telHref(row.phone) ? (
                <a href={smsHref(telHref(row.phone)!, `Hi ${row.name.trim().split(/\s+/)[0]}, it's Mike from Philly Fades. `)} aria-label={`Text ${row.name}`} className="inline-flex min-h-9 items-center text-gold hover:underline">
                  Text
                </a>
              ) : null}
              {row.email ? (
                <a href={`mailto:${row.email}`} className="inline-flex min-h-9 items-center break-all text-gold hover:underline">
                  {row.email}
                </a>
              ) : null}
            </p>
            <p className="mt-1 text-sm text-muted">
              {row.active ? (row.auto_offers ? "Gets new event requests by text" : "Offered by hand only") : "Not taking gigs"}
            </p>
            {row.notes ? <p className="mt-1 text-sm text-muted">{row.notes}</p> : null}
            {ahead.some((request) => request.offered_staff?.includes(row.id)) ? (
              <div className="mt-3 border-t border-line pt-2 text-sm">
                <p className="text-xs text-muted">Offered, coming up</p>
                {ahead
                  .filter((request) => request.offered_staff?.includes(row.id))
                  .map((request) => (
                    <div key={request.id} className="flex flex-wrap items-center gap-x-3">
                      <Link href={adminPath(`/requests/${request.id}`)} className="block min-h-9 py-1 text-white hover:text-sun">
                        {/* The organization tells two offers of the same package apart. */}
                        {request.organization ? <span className="block">{request.organization}</span> : null}
                        {request.package_name} · {formatWhen(request.event_date)} <span className="text-muted">· {relativeDay(request.event_date, today)}</span>
                      </Link>
                      {telHref(row.phone) ? (
                        <a
                          href={smsHref(telHref(row.phone)!, staffEventText(row.name, request.package_name, formatWhen(request.event_date)))}
                          aria-label={`Text ${row.name} about ${request.organization || request.package_name}`}
                          className="inline-flex min-h-9 items-center text-gold hover:underline"
                        >
                          Text about it
                        </a>
                      ) : null}
                    </div>
                  ))}
              </div>
            ) : null}
          </RecordCard>
        ))}
      </RecordGrid>
    </>
  );
}
