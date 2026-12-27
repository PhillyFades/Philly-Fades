type Groupable = { status: string; scheduled_date?: string | null; requested_date: string };

export const visitGroups = [
  { id: "upcoming", title: "Coming up" },
  { id: "unmarked", title: "Past, not marked done" },
  { id: "closed", title: "Done and cancelled" },
] as const;

const dateOf = (row: Groupable) => row.scheduled_date || row.requested_date;

// Upcoming soonest first; past visits still open get their own group so Mike marks them done; the rest newest first.
export function groupVisits<T extends Groupable>(rows: T[], today: string) {
  const groups: Record<(typeof visitGroups)[number]["id"], T[]> = { upcoming: [], unmarked: [], closed: [] };
  for (const row of rows) {
    if (row.status === "cancelled" || row.status === "completed") groups.closed.push(row);
    else if (dateOf(row) < today) groups.unmarked.push(row);
    else groups.upcoming.push(row);
  }
  groups.upcoming.sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
  groups.unmarked.sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
  groups.closed.sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
  return groups;
}
