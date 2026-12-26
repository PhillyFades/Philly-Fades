type VisitLike = { status: string; requested_date: string; scheduled_date: string | null };

const dateOf = (row: VisitLike) => row.scheduled_date || row.requested_date;

const confirmed = (status: string) => ["confirmed", "scheduled", "dispatched"].includes(status);

// Upcoming soonest first. Recent is the last few completed or confirmed past visits, newest first.
// Cancelled visits and past requests Mike never confirmed are left out.
export function splitVisits<T extends VisitLike>(visits: T[], today: string, recentCount = 5) {
  const live = visits.filter((row) => row.status !== "cancelled");
  const past = (row: T) => row.status === "completed" || dateOf(row) < today;
  return {
    upcoming: live.filter((row) => !past(row)).sort((a, b) => dateOf(a).localeCompare(dateOf(b))),
    recent: live
      .filter((row) => row.status === "completed" || (past(row) && confirmed(row.status)))
      .sort((a, b) => dateOf(b).localeCompare(dateOf(a)))
      .slice(0, recentCount),
  };
}

export function visitStatusLabel(status: string) {
  return confirmed(status) ? "Confirmed" : "Waiting on Mike to confirm";
}

// Google Calendar "add event" link in New York time: one hour from the visit time, or all day when no time is set.
export function calendarUrl(date: string, time: string | null, address: string) {
  const day = date.replaceAll("-", "");
  const clock = /^(\d{1,2}):(\d{2})/.exec(time?.trim() ?? "");
  let dates: string;
  if (clock) {
    const start = Number(clock[1]) * 60 + Number(clock[2]);
    const stamp = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}${String(minutes % 60).padStart(2, "0")}00`;
    // shortcut: a visit starting after 11 PM would end past midnight; home visits are daytime, so the end is capped at 23:59.
    dates = `${day}T${stamp(start)}/${day}T${stamp(Math.min(start + 60, 23 * 60 + 59))}`;
  } else {
    const next = new Date(`${date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    dates = `${day}/${next.toISOString().slice(0, 10).replaceAll("-", "")}`;
  }
  const query = new URLSearchParams({ action: "TEMPLATE", text: "Philly Fades home visit", dates, ctz: "America/New_York", location: address });
  return `https://calendar.google.com/calendar/render?${query}`;
}
