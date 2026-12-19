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
