"use client";

import Link from "next/link";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminForm } from "@/components/admin/Form";
import { AdminField, AdminFields } from "@/components/admin/fields";
import { NewBookingDrawer } from "@/components/admin/NewRecords";
import { saveBlock } from "@/lib/admin/actions";
import { formatClock, formatWhen, relativeDay } from "@/lib/admin/dates";
import { useMemo, useState } from "react";
import type { ScheduleBlock } from "@/lib/availability";

export type CalendarEntry = {
  id: string;
  href: string;
  title: string;
  date: string;
  start: string;
  end: string;
  kind: "booking" | "membership" | "event";
};

const tones = {
  booking: "bg-sun/15 text-sun hover:bg-sun/25",
  membership: "bg-[#a796ff]/15 text-[#c9bdff] hover:bg-[#a796ff]/25",
  event: "bg-[#7fb2ff]/15 text-[#b9d3ff] hover:bg-[#7fb2ff]/25",
};

// The same words as the legend, so the kind is said in text and not by color alone.
const kindLabels = { booking: "Home visit", membership: "Care plan", event: "Event" };

function parseDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function isoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function startOfWeek(date: Date) {
  const copy = new Date(date);
  const weekday = copy.getDay();
  copy.setDate(copy.getDate() - (weekday === 0 ? 6 : weekday - 1));
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function CalendarBoard({
  items,
  initialDate,
  blocks = [],
}: {
  items: CalendarEntry[];
  initialDate: string;
  blocks?: ScheduleBlock[];
}) {
  const [cursor, setCursor] = useState(() => parseDate(initialDate));
  const [mode, setMode] = useState<"month" | "week">("month");
  const [selected, setSelected] = useState(initialDate);
  const byDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const item of items) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [items]);

  const wide = mode === "week";
  const days = wide ? weekDays(cursor) : weeksFrom(cursor, 5);
  // formatRange shows both years when the range crosses New Year ("Dec 21, 2026 – Jan 24, 2027").
  // Browsers put thin spaces around the dash and Node plain ones, so spaces are normalized or hydration fails.
  const label = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })
    .formatRange(days[0], days[days.length - 1])
    .replace(/\s/g, " ");

  function isClosed(key: string) {
    return blocks.some((block) => block.kind === "blackout" && key >= block.startsOn && key <= block.endsOn);
  }

  function shift(direction: number) {
    const next = new Date(cursor);
    next.setDate(next.getDate() + direction * (mode === "week" ? 7 : 35));
    setCursor(next);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button type="button" className="min-h-11 rounded-lg border border-white/20 bg-white/5 px-3 text-sm" onClick={() => shift(-1)}>
            Previous
          </button>
          <button type="button" className="min-h-11 rounded-lg border border-white/20 bg-white/5 px-3 text-sm" onClick={() => { setCursor(parseDate(initialDate)); setSelected(initialDate); }}>
            Today
          </button>
          <button type="button" className="min-h-11 rounded-lg border border-white/20 bg-white/5 px-3 text-sm" onClick={() => shift(1)}>
            Next
          </button>
        </div>
        <p className="font-display text-2xl leading-none">{label}</p>
        <div className="flex gap-2">
          {(["month", "week"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              aria-pressed={mode === value}
              className={`min-h-11 rounded-lg px-3 text-sm capitalize ${mode === value ? "bg-white/15 text-white" : "border border-white/20 bg-white/5"}`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-3 text-xs">
        <Legend swatch="bg-sun" label="Home visit" />
        <Legend swatch="bg-[#a796ff]" label="Care plan" />
        <Legend swatch="bg-[#7fb2ff]" label="Event" />
        <Legend swatch="bg-white/20" label="Closed" />
      </div>
      {/* On a phone the week view is a list of days, one per row, so each day names itself instead. */}
      <div className={`grid grid-cols-7 gap-1 text-center sm:gap-2 text-xs font-medium text-muted ${wide ? "max-sm:hidden" : ""}`}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <p key={day}>{day}</p>
        ))}
      </div>
      <div className={`mt-2 grid gap-1 sm:grid-cols-7 sm:gap-2 ${wide ? "grid-cols-1" : "grid-cols-7"}`}>
        {days.map((day) => {
          const key = isoDate(day);
          const entries = (byDate.get(key) ?? []).slice().sort((a, b) => a.start.localeCompare(b.start));
          const today = key === initialDate;
          const closed = isClosed(key);
          return (
            <div key={key} className={`min-h-20 rounded-xl ${wide ? "max-sm:min-h-0" : ""} border p-1 max-sm:rounded-lg! sm:min-h-28 sm:p-2 ${key === selected ? "ring-2 ring-gold" : ""} ${today ? "border-sun/60 bg-sun/10" : closed ? "border-white/10 bg-black/40 text-muted" : "border-white/20 bg-white/5"} ${key < initialDate ? "opacity-50" : ""}`}>
              <button
                type="button"
                onClick={() => {
                  setSelected(key);
                  // On a phone the day list sits below the fold; "nearest" leaves the page still when it is already in view, and the CSS scroll-behavior handles reduced motion.
                  document.getElementById("day-agenda")?.scrollIntoView({ block: "nearest" });
                }}
                aria-pressed={key === selected}
                aria-label={`Show ${formatWhen(key)}${today ? ", today" : ""}${closed ? ", closed" : ""}, ${entries.length ? `${entries.length} booked` : "nothing booked"}`}
                // An empty day's button fills the cell, so the whole box is the tap target.
                className={`flex w-full items-start rounded-md text-left text-xs hover:bg-white/10 ${entries.length ? "min-h-6" : wide ? "min-h-9 sm:min-h-[5.5rem]" : "min-h-16 sm:min-h-[5.5rem]"} ${today ? "font-semibold text-gold" : "text-muted"}`}
              >
                {wide ? <span className="mr-1 sm:hidden">{day.toLocaleDateString("en-US", { weekday: "short" })}, {day.toLocaleDateString("en-US", { month: "short" })}</span> : null}
                {day.getDate()}
                {today ? <span className="ml-1 hidden sm:inline">Today</span> : null}
                {/* "Off" fits a ~45px phone cell; the cell's fill alone was too faint to spot a closed day. */}
                {closed ? (
                  <span className="ml-1 text-gold">
                    <span className="sm:hidden">Off</span>
                    <span className="hidden sm:inline">Closed</span>
                  </span>
                ) : null}
              </button>
              <div className="mt-1 space-y-1">
                {entries.map((entry) => (
                  <Link key={entry.id} href={entry.href} title={entry.title} aria-label={`${kindLabels[entry.kind]}: ${entry.title}, ${formatWhen(key, entry.start)}`} className={`block rounded-md px-1 py-0.5 text-left text-[10px] leading-4 sm:rounded-lg sm:px-1.5 sm:py-1 sm:text-xs ${tones[entry.kind]}`}>
                    {/* Phone cells are ~45px wide: show the start time only ("9:30a"), full slot and name from sm up. */}
                    <span className={`font-semibold ${wide ? "hidden" : "block sm:hidden"}`}>{formatClock(entry.start).replace(/:00| |M/g, "").toLowerCase() || "Visit"}</span>
                    <span className={`font-semibold ${wide ? "block" : "hidden sm:block"}`}>{formatClock(entry.start) || "Visit"}{entry.end ? `–${formatClock(entry.end)}` : ""}</span>
                    <span className={`break-words ${wide ? "line-clamp-2" : "hidden sm:line-clamp-2"}`}>{entry.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <DayAgenda date={selected} today={initialDate} closed={isClosed(selected)} entries={(byDate.get(selected) ?? []).slice().sort((a, b) => a.start.localeCompare(b.start))} />
    </div>
  );
}

// The phone grid shows start times only, so the picked day is spelled out below it, with a way to book that day.
function DayAgenda({ date, today, closed, entries }: { date: string; today: string; closed: boolean; entries: CalendarEntry[] }) {
  return (
    <section id="day-agenda" aria-live="polite" className="mt-4 scroll-mb-4 rounded-xl border border-white/20 bg-white/5 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl leading-none">
          {formatWhen(date)} <span className="text-base text-muted">· {relativeDay(date, today)}</span>
        </h2>
        {date >= today ? (
          <span className="flex flex-wrap items-center gap-2">
            {closed ? null : (
              <EditDrawer key={`close-${date}`} title={`Close ${formatWhen(date)}`} trigger="Close this day" triggerClass="inline-flex h-9 items-center rounded-full border border-white/20 bg-white/5 px-3 text-sm font-semibold text-white hover:border-gold">
                <AdminForm action={saveBlock} submitLabel="Close this day">
                  <p className="text-sm leading-5 text-muted">
                    The public booking and request forms stop offering this day. Visits already booked stay on the calendar. Delete the blackout below the calendar to open it again.
                  </p>
                  <input type="hidden" name="kind" value="blackout" />
                  <input type="hidden" name="starts_on" value={date} />
                  <AdminFields>
                    <AdminField label="Note (only you see it)" name="note" span={3} />
                  </AdminFields>
                </AdminForm>
              </EditDrawer>
            )}
            <NewBookingDrawer key={date} date={date} trigger="+ Visit this day" />
          </span>
        ) : null}
      </div>
      {closed ? <p className="mt-2 text-sm text-gold">Closed on the public forms.</p> : null}
      {entries.length ? (
        <ul className="mt-3 space-y-2">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link href={entry.href} className={`flex min-h-11 flex-wrap items-center gap-x-3 rounded-lg px-3 py-2 text-sm ${tones[entry.kind]}`}>
                <span className="font-semibold">{formatClock(entry.start) || "Visit"}{entry.end ? `–${formatClock(entry.end)}` : ""}</span>
                <span>{entry.title}</span>
                <span className="text-xs opacity-80">{kindLabels[entry.kind]}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">Nothing booked.</p>
      )}
    </section>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-muted">
      <span className={`h-2.5 w-2.5 rounded-full ${swatch}`} />
      {label}
    </span>
  );
}

function weekDays(cursor: Date) {
  const start = startOfWeek(cursor);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

function weeksFrom(cursor: Date, weeks: number) {
  const start = startOfWeek(cursor);
  return Array.from({ length: weeks * 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}
