export function newYorkToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
}

export function weekBounds(today = newYorkToday()) {
  const [year, month, day] = today.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const weekday = utc.getUTCDay();
  const monday = new Date(utc);
  monday.setUTCDate(utc.getUTCDate() - (weekday === 0 ? 6 : weekday - 1));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  return { start: iso(monday), end: iso(sunday), today };
}

export function createdInWeek(createdAt: string, bounds = weekBounds()) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(createdAt));
  return day >= bounds.start && day <= bounds.end;
}

export function plusFourHours(time: string) {
  const match = /^(\d{2}):(\d{2})/.exec(time);
  if (!match) return "";
  const total = Number(match[1]) * 60 + Number(match[2]) + 240;
  const mins = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

export function formatStamp(iso?: string | null) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatClock(time?: string | null) {
  if (!time) return "";
  const match = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!match) return time;
  const hour = Number(match[1]);
  const minute = match[2];
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minute} ${suffix}`;
}

export function formatWhen(date: string, time?: string | null) {
  if (!date) return "Date not set";
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  const label = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
  const clock = formatClock(time);
  return clock ? `${label} · ${clock}` : label;
}

export function formatRange(start: string, end: string) {
  return `${formatWhen(start)} – ${formatWhen(end)}`;
}

// "Today", "Tomorrow", "In 4 days", "2 days ago" for a YYYY-MM-DD date, counted in New York days.
export function relativeDay(date: string, today = newYorkToday()) {
  const days = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  if (Number.isNaN(days)) return "";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}
