type Groupable = { status: string; event_date: string | null; slots?: { slot_date: string }[] | null };

export const requestGroups = [
  { id: "reply", title: "Needs a reply", empty: "Nothing waiting on you." },
  { id: "booked", title: "Booked", empty: "No booked events coming up." },
  { id: "closed", title: "Past and closed", empty: "" },
] as const;

export const dateOf = (row: Groupable) => row.slots?.[0]?.slot_date || row.event_date || "";

// Open requests soonest first; anything declined, finished or already past drops to the bottom, newest first.
export function groupRequests<T extends Groupable>(rows: T[], today: string) {
  const groups: Record<(typeof requestGroups)[number]["id"], T[]> = { reply: [], booked: [], closed: [] };
  for (const row of rows) {
    const date = dateOf(row);
    if (["declined", "completed", "cancelled"].includes(row.status) || (date && date < today)) groups.closed.push(row);
    else if (row.status === "confirmed" || row.status === "scheduled") groups.booked.push(row);
    else groups.reply.push(row);
  }
  groups.reply.sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
  groups.booked.sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
  groups.closed.sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
  return groups;
}
