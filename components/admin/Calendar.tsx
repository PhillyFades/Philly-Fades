"use client";

import Link from "next/link";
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
  booking: "bg-sun/15 text-sun hover:bg-sun hover:text-ink",
  membership: "bg-gold/20 text-gold hover:bg-gold hover:text-ink",
  event: "bg-white/10 text-white hover:bg-white hover:text-ink",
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
          <button type="button" className="rounded-full border border-white/15 px-3 py-2 text-sm" onClick={() => shift(-1)}>
            Previous
          </button>
          <button type="button" className="rounded-full border border-white/15 px-3 py-2 text-sm" onClick={() => setCursor(parseDate(initialDate))}>
            Today
          </button>
          <button type="button" className="rounded-full border border-white/15 px-3 py-2 text-sm" onClick={() => shift(1)}>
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
              className={`rounded-full px-3 py-2 text-sm capitalize ${mode === value ? "bg-sun text-ink" : "border border-white/15"}`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-3 text-xs">
        <Legend swatch="bg-sun" label="House call" />
        <Legend swatch="bg-gold" label="Membership" />
        <Legend swatch="bg-white" label="Event" />
        <Legend swatch="bg-gold/40" label="Closed" />
      </div>
      <div className="grid grid-cols-7 gap-2 text-center text-xs uppercase tracking-wide text-gold">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <p key={day}>{day}</p>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-2">
        {days.map((day) => {
          const key = isoDate(day);
          const entries = (byDate.get(key) ?? []).slice().sort((a, b) => a.start.localeCompare(b.start));
          const today = key === initialDate;
          const closed = blocks.some((block) => block.kind === "blackout" && key >= block.startsOn && key <= block.endsOn);
          return (
            <div key={key} className={`min-h-28 rounded-xl border p-2 ${today ? "border-sun bg-sun/10" : closed ? "border-gold/40 bg-gold/5" : "border-white/10 bg-card"}`}>
              <p className={`text-xs ${today ? "font-semibold text-sun" : "text-muted"}`}>
                {day.getDate()}
                {today ? <span className="ml-1">Today</span> : null}
                {closed ? <span className="ml-1 text-gold">Closed</span> : null}
              </p>
              <div className="mt-1 space-y-1">
                {entries.map((entry) => (
                  <Link key={entry.id} href={entry.href} className={`block rounded-lg px-1.5 py-1 text-left text-xs leading-4 ${tones[entry.kind]}`}>
                    <span className="block font-semibold">{entry.start || "Visit"}{entry.end ? `–${entry.end}` : ""}</span>
                    <span className="block truncate">{entry.title}</span>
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
