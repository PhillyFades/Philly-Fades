import type { SupabaseClient } from "@supabase/supabase-js";
import type { ScheduleBlock } from "@/lib/availability";
import { onCalendar, visitMoment, type MemberCandidate, type TimeHold, type VisitStamp } from "@/lib/schedule";

type BookingHold = {
  id: string;
  status: string;
  requested_date: string;
  requested_time?: string | null;
  scheduled_date?: string | null;
  scheduled_time?: string | null;
  membership_id?: string | null;
  client_email?: string | null;
  payment_method?: string | null;
};

type SlotHold = {
  id: string;
  slot_date: string;
  start_time: string;
  end_time: string;
};

export type DeskSnapshot = {
  readable: boolean;
  holds: TimeHold[];
  visits: VisitStamp[];
  blocks: ScheduleBlock[];
  members: MemberCandidate[] | null;
};

function stamp(row: BookingHold): VisitStamp {
  const moment = visitMoment(row);
  return {
    id: row.id,
    membershipId: row.membership_id ?? null,
    email: row.client_email || "",
    paymentMethod: row.payment_method || "",
    status: row.status,
    date: moment.date,
    time: moment.start,
  };
}

function hold(row: BookingHold): TimeHold | null {
  if (!onCalendar(row.status)) return null;
  const moment = visitMoment(row);
  if (!moment.date || !moment.start || !moment.end) return null;
  return { id: row.id, date: moment.date, start: moment.start, end: moment.end };
}

export async function loadDesk(supabase: SupabaseClient, email?: string): Promise<DeskSnapshot> {
  const bookingSelect = "id, status, requested_date, requested_time, scheduled_date, scheduled_time, membership_id, client_email, payment_method";
  const withLink = await supabase.from("bookings").select(bookingSelect).limit(1000);
  const bookings = withLink.error
    ? await supabase
        .from("bookings")
        .select("id, status, requested_date, requested_time, scheduled_date, scheduled_time, client_email, payment_method")
        .limit(1000)
    : withLink;
  const [slots, blocks, members] = await Promise.all([
    supabase.from("request_slots").select("id, slot_date, start_time, end_time").limit(500),
    supabase.from("availability_blocks").select("starts_on, ends_on, kind").limit(200),
    email
      ? supabase
          .from("membership_signups")
          .select("id, email, status, tier_id, tier_name, visits_per_month")
          .ilike("email", email.trim())
          .limit(20)
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (bookings.error) {
    console.error("schedule read failed", bookings.error.message);
    return { readable: false, holds: [], visits: [], blocks: [], members: null };
  }

  const bookingRows = (bookings.data ?? []) as BookingHold[];
  const holds = bookingRows.flatMap((row) => {
    const next = hold(row);
    return next ? [next] : [];
  });
  if (!slots.error) {
    for (const slot of (slots.data ?? []) as SlotHold[]) {
      holds.push({
        id: slot.id,
        date: slot.slot_date,
        start: String(slot.start_time).slice(0, 5),
        end: String(slot.end_time).slice(0, 5),
      });
    }
  }

  const scheduleBlocks: ScheduleBlock[] = blocks.error
    ? []
    : ((blocks.data ?? []) as { starts_on: string; ends_on: string; kind: string }[])
        .filter((row) => row.kind === "blackout" || row.kind === "available")
        .map((row) => ({ startsOn: row.starts_on, endsOn: row.ends_on, kind: row.kind as ScheduleBlock["kind"] }));

  let memberRows: MemberCandidate[] | null = null;
  if (email) {
    if (members.error) {
      const again = await supabase
        .from("membership_signups")
        .select("id, email, status, tier_id, tier_name")
        .ilike("email", email.trim())
        .limit(20);
      memberRows = again.error ? null : mapMembers(again.data ?? []);
    } else {
      memberRows = mapMembers(members.data ?? []);
    }
  }

  return {
    readable: true,
    holds,
    visits: bookingRows.map(stamp),
    blocks: scheduleBlocks,
    members: memberRows,
  };
}

function mapMembers(rows: Record<string, unknown>[]): MemberCandidate[] {
  return rows.map((row) => ({
    id: String(row.id),
    email: String(row.email ?? ""),
    status: String(row.status ?? ""),
    tierId: String(row.tier_id ?? ""),
    tierName: String(row.tier_name ?? "Membership"),
    visitsPerMonth: typeof row.visits_per_month === "number" ? row.visits_per_month : null,
  }));
}
