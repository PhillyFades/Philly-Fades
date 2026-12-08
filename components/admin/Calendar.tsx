"use client";

import Link from "next/link";
import { formatClock } from "@/lib/admin/dates";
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
  booking: "bg-[#fff3cc] text-[#6b4e10] hover:bg-[#ffc72c] hover:text-[#1c1915]",
  membership: "bg-[#f3ead7] text-[#6a5428] hover:bg-[#c5a059] hover:text-[#1c1915]",
  event: "bg-[#e7eef6] text-[#1e3a5f] hover:bg-[#c5d4ea] hover:text-[#1c1915]",
};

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
  const byDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const item of items) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [items]);

  const days = mode === "week" ? weekDays(cursor) : weeksFrom(cursor, 5);
  const label = `${days[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${days[days.length - 1].toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

  function shift(direction: number) {
    const next = new Date(cursor);
    next.setDate(next.getDate() + direction * (mode === "week" ? 7 : 35));
    setCursor(next);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button type="button" className="rounded-lg border border-[#e4dfd6] bg-white px-3 py-2 text-sm" onClick={() => shift(-1)}>
            Previous
          </button>
          <button type="button" className="rounded-lg border border-[#e4dfd6] bg-white px-3 py-2 text-sm" onClick={() => setCursor(parseDate(initialDate))}>
            Today
          </button>
          <button type="button" className="rounded-lg border border-[#e4dfd6] bg-white px-3 py-2 text-sm" onClick={() => shift(1)}>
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
              className={`rounded-lg px-3 py-2 text-sm capitalize ${mode === value ? "bg-[#1c1915] text-white" : "border border-[#e4dfd6] bg-white"}`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-3 text-xs">
        <Legend swatch="bg-[#c5922a]" label="Home visit" />
        <Legend swatch="bg-[#8a5a12]" label="Membership" />
        <Legend swatch="bg-[#1e3a5f]" label="Event" />
        <Legend swatch="bg-[#e7d7a8]" label="Closed" />
      </div>
      <div className="grid grid-cols-7 gap-1 text-center sm:gap-2 text-xs font-medium text-[#6b645c]">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <p key={day}>{day}</p>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((day) => {
          const key = isoDate(day);
          const entries = (byDate.get(key) ?? []).slice().sort((a, b) => a.start.localeCompare(b.start));
          const today = key === initialDate;
          const closed = blocks.some((block) => block.kind === "blackout" && key >= block.startsOn && key <= block.endsOn);
          return (
            <div key={key} className={`min-h-20 rounded-xl border p-1 max-sm:rounded-lg! sm:min-h-28 sm:p-2 ${today ? "border-[#c5922a] bg-[#fff8e8]" : closed ? "border-[#e7d7a8] bg-[#fbf6ea]" : "border-[#e4dfd6] bg-white"}`}>
              <p className={`text-xs ${today ? "font-semibold text-[#8a5a12]" : "text-[#6b645c]"}`}>
                {day.getDate()}
                {today ? <span className="ml-1 hidden sm:inline">Today</span> : null}
                {closed ? <span className="ml-1 hidden text-[#8a5a12] sm:inline">Closed</span> : null}
              </p>
              <div className="mt-1 space-y-1">
                {entries.map((entry) => (
                  <Link key={entry.id} href={entry.href} title={entry.title} className={`block rounded-md px-1 py-0.5 text-left text-[10px] leading-4 sm:rounded-lg sm:px-1.5 sm:py-1 sm:text-xs ${tones[entry.kind]}`}>
                    {/* Phone cells are ~45px wide: show the start time only, full slot and name from sm up. */}
                    <span className="block font-semibold sm:hidden">{formatClock(entry.start).replace(/:00| /g, "") || "Visit"}</span>
                    <span className="hidden font-semibold sm:block">{formatClock(entry.start) || "Visit"}{entry.end ? `–${formatClock(entry.end)}` : ""}</span>
                    <span className="hidden truncate sm:block">{entry.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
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
