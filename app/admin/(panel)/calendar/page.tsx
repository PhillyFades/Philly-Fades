import { Suspense } from "react";
import { CalendarBoard } from "@/components/admin/Calendar";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminField, AdminFields, Badge, PageHeading, RecordCard } from "@/components/admin/fields";
import { EmptyState, Warning } from "@/components/admin/ui";
import { deleteBlock, saveBlock } from "@/lib/admin/actions";
import { loadCalendar } from "@/lib/admin/data";
import { formatWhen, newYorkToday } from "@/lib/admin/dates";
import type { ScheduleBlock } from "@/lib/availability";
import { googleDeskLabel } from "@/lib/google";

export default function CalendarPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading the calendar…</p>}>
      <Calendar />
    </Suspense>
  );
}

function toBlock(block: { starts_on: string; ends_on: string; kind: string }): ScheduleBlock {
  return {
    startsOn: block.starts_on,
    endsOn: block.ends_on,
    kind: block.kind === "available" ? "available" : "blackout",
  };
}

async function Calendar() {
  const [{ items, blocks, warning }, googleLabel] = await Promise.all([loadCalendar(), googleDeskLabel()]);
  const today = newYorkToday();
  // Current and future ranges first, soonest at the top; past ones after, newest first.
  const sortedBlocks = [...blocks].sort((a, b) => Number(a.ends_on < today) - Number(b.ends_on < today) || (a.ends_on < today ? b.starts_on.localeCompare(a.starts_on) : a.starts_on.localeCompare(b.starts_on)));
  return (
    <>
      <PageHeading
        title="Calendar"
        lede="Homebound visits, care-plan visits, and 4-hour partnership slots share this calendar. A closed day here is closed on the public forms."
        action={
          <EditDrawer title="Add dates" trigger="+ Dates" tone="primary">
            <AdminForm action={saveBlock} submitLabel="Add dates">
              <AdminFields>
                <AdminField
                  label="Kind"
                  name="kind"
                  width="narrow"
                  defaultValue="blackout"
                  options={[
                    { value: "blackout", label: "Blackout" },
                    { value: "available", label: "Available" },
                  ]}
                />
                <AdminField label="Starts" name="starts_on" type="date" width="narrow" required />
                <AdminField label="Ends" name="ends_on" type="date" width="narrow" />
                <AdminField label="Note" name="note" span={3} />
              </AdminFields>
            </AdminForm>
          </EditDrawer>
        }
      />
      <Warning message={warning} />
      <p className="mb-4 max-w-2xl text-sm leading-5 text-muted">{googleLabel}</p>
      <CalendarBoard items={items} initialDate={today} blocks={blocks.map(toBlock)} />
      <h2 className="mb-2 mt-8 font-display text-xl leading-none">Availability and blackout dates</h2>
      <p className="mb-3 max-w-2xl text-sm leading-5 text-muted">
        A blackout closes those days on the public date pickers. If you add any available window, visits can only be requested inside those windows.
      </p>
      {sortedBlocks.length ? null : <EmptyState>No dates added. Every day is open on the public forms.</EmptyState>}
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {sortedBlocks.map((block) => (
          <RecordCard key={block.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <Badge tone={block.kind === "blackout" ? "gold" : "sun"}>{block.kind === "blackout" ? "Closed" : "Available"}</Badge>
                <p className={`mt-2 text-sm ${block.ends_on < today ? "text-muted" : "text-white"}`}>
                  {formatWhen(block.starts_on)}
                  {block.ends_on && block.ends_on !== block.starts_on ? ` – ${formatWhen(block.ends_on)}` : ""}
                  {block.ends_on < today ? " · past" : ""}
                </p>
                {block.note ? <p className="mt-1 text-sm text-muted">{block.note}</p> : null}
              </div>
              <AdminForm action={deleteBlock} confirmText="Remove this date range?" submitLabel="Delete" tone="danger" compact>
                <input type="hidden" name="id" value={block.id} />
              </AdminForm>
            </div>
          </RecordCard>
        ))}
      </div>
    </>
  );
}
