import { Suspense } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminCheck, AdminCheckRow, AdminField, AdminFields, Badge, PageHeading, RecordCard, RecordGrid } from "@/components/admin/fields";
import { Warning } from "@/components/admin/ui";
import { deleteEvent, saveEvent } from "@/lib/admin/actions";
import { loadSiteEvents, type EventRow } from "@/lib/admin/data";

export default function EventsAdminPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading events…</p>}>
      <EventsAdmin />
    </Suspense>
  );
}

async function EventsAdmin() {
  const { rows, warning } = await loadSiteEvents();
  return (
    <>
      <PageHeading
        title="Events"
        lede="Past and upcoming days. An empty upcoming list keeps the public “new dates soon” line."
        action={
          <EditDrawer title="New event" trigger="+ New event" tone="primary">
            <EventForm />
          </EditDrawer>
        }
      />
      <Warning message={warning} />
      {[
        { title: "Upcoming", rows: rows.filter((row) => row.kind === "upcoming"), empty: "No upcoming events. The site shows its \u201cnew dates soon\u201d line." },
        { title: "Past", rows: rows.filter((row) => row.kind !== "upcoming"), empty: "No past events yet." },
      ].map((group) => (
        <section key={group.title} className="mb-6">
          <h2 className="mb-2 font-display text-xl leading-none">
            {group.title} <span className="text-base text-muted">({group.rows.length})</span>
          </h2>
          {group.rows.length ? (
            <RecordGrid>
              {group.rows.map((item) => (
              <RecordCard key={item.id}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-xl leading-none">{item.title}</h3>
                  <EditDrawer title={`Edit ${item.title}`}>
                    <EventForm item={item} />
                    <div className="mt-6 border-t border-line pt-4">
                      <AdminForm action={deleteEvent} confirmText={`Delete ${item.title}?`} submitLabel="Delete event" tone="danger" compact>
                        <input type="hidden" name="id" value={item.id} />
                      </AdminForm>
                    </div>
                  </EditDrawer>
                </div>
                <p className="mt-2 text-sm text-white">{item.event_date || "Date not set"}</p>
                {/* Skip the location line when the description already opens with it. */}
                {item.location && !item.description?.startsWith(item.location) ? <p className="mt-1 line-clamp-1 text-sm text-muted">{item.location}</p> : null}
                <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted">{item.description}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone={item.published ? "sun" : "muted"}>{item.published ? "Published" : "Hidden"}</Badge>
                  {item.published ? <Badge tone="muted">Shown #{group.rows.filter((row) => row.published).indexOf(item) + 1} on the site</Badge> : null}
                </div>
              </RecordCard>
              ))}
            </RecordGrid>
          ) : (
            <p className="text-sm text-muted">{group.empty}</p>
          )}
        </section>
      ))}
    </>
  );
}

function EventForm({ item }: { item?: EventRow }) {
  return (
    <AdminForm action={saveEvent}>
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <AdminField label="Title" name="title" defaultValue={item?.title} required />
      <AdminFields>
        <AdminField label="Date" name="event_date" defaultValue={item?.event_date} />
        <AdminField
          label="Kind"
          name="kind"
          width="narrow"
          defaultValue={item?.kind ?? "past"}
          options={[
            { value: "past", label: "Past" },
            { value: "upcoming", label: "Upcoming" },
          ]}
        />
        <AdminField label="Order (lowest first)" name="sort_order" width="narrow" inputMode="numeric" defaultValue={item?.sort_order ?? 0} />
        <AdminField label="Location" name="location" defaultValue={item?.location} span={3} />
      </AdminFields>
      <AdminField label="Description" name="description" defaultValue={item?.description} rows={3} />
      <AdminField label="Instagram link" name="instagram_url" defaultValue={item?.instagram_url} />
      <AdminField label="Image URL" name="image_url" defaultValue={item?.image_url} />
      <AdminCheckRow>
        <AdminCheck name="published" label="Published" defaultChecked={item?.published ?? true} />
      </AdminCheckRow>
    </AdminForm>
  );
}
