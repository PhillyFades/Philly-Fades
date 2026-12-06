import type { SupabaseClient } from "@supabase/supabase-js";
import type { ScheduleBlock } from "@/lib/availability";
import { loadDesk } from "@/lib/holds";
import { missingColumnName } from "@/lib/rows";
import {
  chooseMembership,
  carryoverUsage,
  scheduleRefusal,
  visitsAllowed,
  visitsForMember,
} from "@/lib/schedule";
import { getSupabaseAdmin } from "@/lib/supabase";
import { NOT_CONFIGURED_MESSAGE } from "@/lib/types";

export type VisitPlan = {
  id: string;
  name: string;
  cuts: string;
  priceCents: number;
};

export type PreparedVisit =
  | {
      ok: true;
      action: "create" | "use" | "unread";
      membershipId: string | null;
      detail: string;
      allowed: number;
    }
  | { ok: false; code: "not_configured" | "validation"; error: string; field: "" | "date" | "time" | "email" };

export async function insertFlexible(supabase: SupabaseClient, table: string, row: Record<string, unknown>) {
  const id = typeof row.id === "string" ? row.id : crypto.randomUUID();
  const current: Record<string, unknown> = { ...row, id };
  const dropped: string[] = [];
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const { error } = await supabase.from(table).insert(current);
    if (!error) return { ok: true as const, id, dropped };
    const column = missingColumnName(error.message);
    if (column && column in current && column !== "id") {
      delete current[column];
      dropped.push(column);
      continue;
    }
    console.error(`Supabase insert failed for ${table}`, error.message);
    return { ok: false as const, error: error.message };
  }
  return { ok: false as const, error: "Insert failed." };
}

export async function updateFlexible(supabase: SupabaseClient, table: string, id: string, patch: Record<string, unknown>) {
  const current: Record<string, unknown> = { ...patch };
  const dropped: string[] = [];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const { error } = await supabase.from(table).update(current).eq("id", id);
    if (!error) return { ok: true as const, dropped };
    const column = missingColumnName(error.message);
    if (column && column in current) {
      delete current[column];
      dropped.push(column);
      continue;
    }
    console.error(`Supabase update failed for ${table}`, error.message);
    return { ok: false as const, dropped, error: error.message };
  }
  return { ok: false as const, dropped, error: "Update failed." };
}

export async function saveGoogleEvent(
  supabase: SupabaseClient,
  bookingId: string,
  result: { configured: boolean; calendar: string; eventId: string | null; eventUrl: string | null },
) {
  if (!result.configured || result.calendar === "failed") return { ok: true as const, dropped: [] as string[] };
  return updateFlexible(supabase, "bookings", bookingId, {
    google_event_id: result.eventId,
    google_event_url: result.eventUrl,
  });
}

export async function deleteRow(supabase: SupabaseClient, table: string, id: string) {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) console.error(`Supabase delete failed for ${table}`, error.message);
}

export async function prepareMembershipVisit(input: {
  email: string;
  tier: VisitPlan;
  today: string;
  date: string;
  time: string;
  blocks: ScheduleBlock[];
}): Promise<PreparedVisit> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { ok: false, code: "not_configured", error: NOT_CONFIGURED_MESSAGE, field: "" };

  const desk = await loadDesk(supabase, input.email);
  const allowed = visitsAllowed(input.tier.id, input.tier.cuts);
  const closed = scheduleRefusal({
    date: input.date,
    time: input.time,
    today: input.today,
    blocks: desk.blocks.length ? desk.blocks : input.blocks,
    holds: desk.readable ? desk.holds : [],
  });
  if (!desk.readable) {
    if (closed) return { ok: false, code: "validation", error: closed, field: fieldFor(closed) };
    return {
      ok: true,
      action: "unread",
      membershipId: null,
      allowed,
      detail: "The visit is on the request. Linking it to the membership needs the server key before an existing plan can be found.",
    };
  }
  if (desk.members == null) {
    if (closed) return { ok: false, code: "validation", error: closed, field: fieldFor(closed) };
    return {
      ok: true,
      action: "unread",
      membershipId: null,
      allowed,
      detail: "The visit is saved. Apply the membership migration so the next request can attach to this plan.",
    };
  }

  const choice = chooseMembership(desk.members, input.email, input.tier.id);
  if (choice.kind === "other-plan") {
    return {
      ok: false,
      code: "validation",
      error: `This email is already on ${choice.tierName}. Use that plan, or ask Mike to change it.`,
      field: "email",
    };
  }
  if (choice.kind === "paused") {
    return {
      ok: false,
      code: "validation",
      error: "This email has a paused membership. Mike can reopen it before the next visit.",
      field: "email",
    };
  }

  const member = choice.kind === "use" ? choice.member : null;
  const perMonth = member ? visitsAllowed(member.tierId, input.tier.cuts, member.visitsPerMonth) : allowed;
  const usage = member ? carryoverUsage(visitsForMember(member, desk.visits), input.date, perMonth) : { used: 0, allowed: perMonth };
  const used = usage.used;
  const visits = usage.allowed;
  const refusal = scheduleRefusal({
    date: input.date,
    time: input.time,
    today: input.today,
    blocks: desk.blocks.length ? desk.blocks : input.blocks,
    holds: desk.holds,
    member: {
      status: member?.status ?? "pending_payment",
      tierName: member?.tierName ?? input.tier.name,
      used,
      allowed: visits,
    },
  });
  if (refusal) return { ok: false, code: "validation", error: refusal, field: fieldFor(refusal) };

  if (!member) {
    return {
      ok: true,
      action: "create",
      membershipId: null,
      allowed: visits,
      detail: `This visit opened ${input.tier.name} and is on the calendar. Mike confirms it before anyone is charged.`,
    };
  }
  const left = Math.max(visits - used - 1, 0);
  return {
    ok: true,
    action: "use",
    membershipId: member.id,
    allowed: visits,
    detail: `This visit is on ${member.tierName} and on the calendar. ${left} ${left === 1 ? "visit" : "visits"} left this month after this one.`,
  };
}

function fieldFor(message: string): "date" | "time" | "email" {
  if (/time|overlap/i.test(message)) return "time";
  if (/email|paused|plan|membership/i.test(message)) return "email";
  return "date";
}
