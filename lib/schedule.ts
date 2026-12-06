import { isDateOpen, type ScheduleBlock } from "./availability";

export const HOUSE_CALL_MINUTES = 60;

const PLAN_VISITS: Record<string, number> = {
  "the-lineup": 1,
  "the-rotation": 2,
  "the-residence": 4,
};

const OPEN_MEMBER = new Set(["active", "pending", "pending_payment", "requested"]);

export type TimeHold = {
  id: string;
  date: string;
  start: string;
  end: string;
};

export type MemberCandidate = {
  id: string;
  email: string;
  status: string;
  tierId: string;
  tierName: string;
  visitsPerMonth: number | null;
};

export type VisitStamp = {
  id: string;
  membershipId: string | null;
  email: string;
  paymentMethod: string;
  status: string;
  date: string;
  time: string;
};

export function visitsAllowed(tierId: string, cuts?: string | null, stored?: number | null) {
  if (stored && stored > 0) return stored;
  const leading = cuts ? Number.parseInt(cuts, 10) : Number.NaN;
  if (Number.isFinite(leading) && leading > 0) return leading;
  return PLAN_VISITS[tierId] ?? 1;
}

export function minutesOf(time: string) {
  const match = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (hours > 24 || mins > 59) return null;
  if (hours === 24 && mins !== 0) return null;
  return hours * 60 + mins;
}

export function addMinutes(time: string, minutes: number) {
  const start = minutesOf(time);
  if (start == null) return "";
  const total = Math.min(start + minutes, 24 * 60);
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function onCalendar(status: string) {
  return status !== "cancelled" && status !== "completed";
}

export function visitMoment(row: {
  requested_date: string;
  requested_time?: string | null;
  scheduled_date?: string | null;
  scheduled_time?: string | null;
}) {
  const date = row.scheduled_date || row.requested_date;
  const start = (row.scheduled_time || row.requested_time || "").slice(0, 5);
  return { date, start, end: addMinutes(start, HOUSE_CALL_MINUTES) };
}

export function entryKind(row: { membership_id?: string | null; payment_method?: string | null }) {
  return row.membership_id || row.payment_method === "membership" ? ("membership" as const) : ("booking" as const);
}

export function conflictingHold(date: string, start: string, end: string, holds: TimeHold[], exceptId?: string) {
  const open = minutesOf(start);
  const close = minutesOf(end);
  if (open == null || close == null || close <= open) return null;
  for (const hold of holds) {
    if (hold.id === exceptId || hold.date !== date) continue;
    const heldOpen = minutesOf(hold.start);
    const heldClose = minutesOf(hold.end);
    if (heldOpen == null || heldClose == null) continue;
    if (open < heldClose && heldOpen < close) return hold;
  }
  return null;
}

export function monthOf(isoDate: string) {
  return isoDate.slice(0, 7);
}

export function monthUsage(visits: { status: string; date: string }[], today: string) {
  const month = monthOf(today);
  const used = visits.filter((visit) => visit.status !== "cancelled" && monthOf(visit.date) === month).length;
  return { month, used };
}

function monthIndex(isoDate: string) {
  const [year, month] = isoDate.split("-").map(Number);
  return year * 12 + (month - 1);
}

/**
 * Unused cuts carry over. The plan starts in the month of its first
 * non-cancelled visit; each month since then adds the plan's monthly cuts,
 * and every non-cancelled visit before the target month uses one.
 */
export function carryoverUsage(visits: { status: string; date: string }[], date: string, perMonth: number) {
  const counted = visits.filter((visit) => visit.status !== "cancelled" && /^\d{4}-\d{2}/.test(visit.date));
  const target = monthIndex(date);
  const used = counted.filter((visit) => monthIndex(visit.date) === target).length;
  const before = counted.filter((visit) => monthIndex(visit.date) < target);
  if (!before.length) return { used, allowed: perMonth, carried: 0 };
  const start = Math.min(...before.map((visit) => monthIndex(visit.date)));
  const carried = Math.max(perMonth * (target - start) - before.length, 0);
  return { used, allowed: perMonth + carried, carried };
}

export function monthLabel(today: string) {
  const [year, month] = today.split("-").map(Number);
  if (!year || !month) return today;
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
}

export function usageSentence(used: number, allowed: number, today: string) {
  const left = Math.max(allowed - used, 0);
  const noun = allowed === 1 ? "visit" : "visits";
  return `${used} of ${allowed} ${noun} used in ${monthLabel(today)}, including any carried over. ${left} left.`;
}

export function visitsForMember(
  member: { id: string; email: string },
  visits: VisitStamp[],
) {
  const email = member.email.trim().toLowerCase();
  return visits.filter(
    (visit) =>
      visit.membershipId === member.id ||
      (!visit.membershipId && visit.paymentMethod === "membership" && visit.email.trim().toLowerCase() === email),
  );
}

export function chooseMembership(candidates: MemberCandidate[], email: string, tierId: string) {
  const mine = candidates.filter((candidate) => candidate.email.trim().toLowerCase() === email.trim().toLowerCase());
  const open = mine.filter((candidate) => OPEN_MEMBER.has(candidate.status));
  const same = open
    .filter((candidate) => candidate.tierId === tierId)
    .sort((a, b) => Number(b.status === "active") - Number(a.status === "active"));
  if (same[0]) return { kind: "use" as const, member: same[0] };
  if (open[0]) return { kind: "other-plan" as const, tierName: open[0].tierName };
  if (mine.some((candidate) => candidate.status === "paused")) return { kind: "paused" as const };
  return { kind: "create" as const };
}

export function scheduleRefusal(input: {
  date: string;
  time: string;
  today: string;
  blocks: ScheduleBlock[];
  holds: TimeHold[];
  exceptId?: string;
  end?: string;
  minutes?: number;
  member?: { status: string; tierName: string; used: number; allowed: number } | null;
}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return "Choose a date.";
  if (input.date < input.today) return "That date has already passed.";
  if (!isDateOpen(input.date, input.blocks)) return "That date is closed. Choose another day.";
  if (!/^([01]\d|2[0-3]):[0-5]\d/.test(input.time)) return "Choose a time.";
  if (input.member) {
    if (input.member.status === "paused") return "This membership is paused. Set it to active before adding a visit.";
    if (input.member.status === "cancelled") return "This membership is cancelled.";
    if (!OPEN_MEMBER.has(input.member.status)) return "This membership cannot take a visit yet.";
    if (input.member.used >= input.member.allowed) {
      const noun = input.member.allowed === 1 ? "visit" : "visits";
      const already = input.member.used === 1 ? "that visit is" : "those visits are";
      return `${input.member.tierName} includes ${input.member.allowed} ${noun} in ${monthLabel(input.date)}, and ${already} already on the calendar.`;
    }
  }
  const start = input.time.slice(0, 5);
  const end = input.end || addMinutes(start, input.minutes ?? HOUSE_CALL_MINUTES);
  if (conflictingHold(input.date, start, end, input.holds, input.exceptId)) {
    return "That time overlaps another visit or a 4-hour event. Choose a different time.";
  }
  return null;
}
