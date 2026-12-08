"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { eligibilityAttestation, site, siteUrl } from "@/content/site";
import { portalForCustomer, stripeClient } from "@/lib/billing";
import { formatDollars } from "@/content/pricing";
import { newYorkToday, plusFourHours } from "@/lib/admin/dates";
import { requireAdmin, type AdminSession } from "@/lib/admin/guard";
import { adminPath } from "@/lib/admin/path";
import { clearSampleRecords, sampleBlocks, sampleBookings, sampleMemberships, sampleRequests } from "@/lib/admin/sample";
import { insertFlexible, saveGoogleEvent, updateFlexible } from "@/lib/connect";
import { googleAdminNote, noticeFromBooking, syncVisit } from "@/lib/google";
import { loadDesk } from "@/lib/holds";
import type { ScheduleBlock } from "@/lib/availability";
import {
  carryoverUsage,
  onCalendar,
  scheduleRefusal,
  visitMoment,
  visitsAllowed,
  visitsForMember,
  type TimeHold,
  type VisitStamp,
} from "@/lib/schedule";
import { createSupabaseServer } from "@/lib/supabase/server";

export type AdminResult = { ok: boolean; message: string; href?: string };

const bookingStatuses = new Set(["new", "confirmed", "scheduled", "completed", "cancelled", "pending_payment", "requested", "dispatched"]);
const membershipStatuses = new Set(["pending", "active", "paused", "cancelled", "pending_payment", "requested"]);
const requestStatuses = new Set(["requested", "reviewing", "confirmed", "scheduled", "declined", "completed", "cancelled"]);

function text(formData: FormData, key: string, max = 4000) {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

function checked(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "on" || value === "true";
}

function refreshSite() {
  updateTag("cms");
  revalidatePath("/", "layout");
}

async function session() {
  return requireAdmin();
}

export async function saveBooking(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  const status = text(formData, "status", 40);
  if (!bookingStatuses.has(status)) return { ok: false, message: "Choose a status." };
  const scheduledDate = text(formData, "scheduled_date", 10);
  const scheduledTime = text(formData, "scheduled_time", 8).slice(0, 5);
  if (status !== "cancelled" && status !== "completed" && (scheduledDate || scheduledTime)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate) || !scheduledTime) {
      return { ok: false, message: "Set both the date and the time so the calendar can hold the visit." };
    }
    const clash = await holdRefusal(current, { date: scheduledDate, time: scheduledTime, exceptId: id });
    if (clash) return { ok: false, message: clash };
    const allowance = await membershipAllowance(current, id, scheduledDate);
    if (allowance) return { ok: false, message: allowance };
  }
  if (current.preview) return { ok: true, message: "Saved" };
  const { data: before } = await current.supabase!.from("bookings").select("*").eq("id", id).maybeSingle();
  const { error } = await current.supabase!.from("bookings").update({
    status,
    scheduled_date: scheduledDate || null,
    scheduled_time: scheduledTime || null,
    internal_notes: text(formData, "internal_notes"),
  }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  let note = "";
  if (before) {
    const earlier = visitMoment(before);
    const google = await syncVisit(noticeFromBooking({
      ...before,
      status,
      scheduled_date: scheduledDate || null,
      scheduled_time: scheduledTime || null,
    }), { status: before.status, date: earlier.date, time: earlier.start });
    await saveGoogleEvent(current.supabase!, id, google);
    note = googleAdminNote(google);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/memberships");
  return { ok: true, message: `Saved${note}` };
}

export async function openMemberBilling(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  if (current.preview) return { ok: false, message: "Preview cannot open Stripe." };
  const { data, error } = await current.supabase!.from("membership_signups").select("stripe_customer_id").eq("id", id).maybeSingle();
  const customerId = !error && data ? String(data.stripe_customer_id ?? "") : "";
  if (!customerId) return { ok: false, message: "This membership has no Stripe customer yet." };
  const portal = await portalForCustomer(customerId, `${siteUrl()}${adminPath(`/memberships/${id}`)}`);
  if (!portal.url) return { ok: false, message: portal.message };
  return { ok: true, message: "Opening billing.", href: portal.url };
}

export async function chargeVisit(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  const amountCents = Math.round(Number(text(formData, "amount", 12).replace(/[$,\s]/g, "")) * 100);
  if (!Number.isFinite(amountCents) || amountCents < 100 || amountCents > 200000) {
    return { ok: false, message: "Enter the visit total in dollars, between $1 and $2,000." };
  }
  if (current.preview) return { ok: false, message: "Preview cannot charge cards." };
  const stripe = stripeClient();
  if (!stripe) return { ok: false, message: "Card billing is not connected." };
  const { data: row } = await current.supabase!.from("bookings").select("*").eq("id", id).maybeSingle();
  if (!row) return { ok: false, message: "That visit was not found." };
  if (row.payment_status === "paid") return { ok: false, message: "This visit is already paid." };
  if (!row.stripe_customer_id || !row.stripe_payment_method_id) return { ok: false, message: "There is no card on file for this visit yet." };
  // Claim the visit first so two overlapping charges (even with different totals) cannot both run.
  // shortcut: a crash mid-charge leaves "charging"; fix it from Stripe by hand if that ever happens.
  const { data: claimed } = await current.supabase!.from("bookings")
    .update({ payment_status: "charging" })
    .eq("id", id)
    .not("payment_status", "in", "(paid,charging)")
    .select("id");
  if (!claimed?.length) return { ok: false, message: "This visit is already paid, or a charge is already running. Check Stripe." };
  let patch: Record<string, unknown>;
  let result: AdminResult;
  try {
    const intent = await stripe.paymentIntents.create(
      {
        amount: amountCents,
        currency: "usd",
        customer: row.stripe_customer_id,
        payment_method: row.stripe_payment_method_id,
        off_session: true,
        confirm: true,
        description: `Home visit for ${row.client_name}`,
        metadata: { booking_id: id },
      },
      // A double tap reuses the same charge; a retry after a decline gets a new key.
      { idempotencyKey: `visit-${id}-${amountCents}-${row.stripe_payment_intent_id ?? "first"}` },
    );
    const paid = intent.status === "succeeded";
    patch = paid
      ? { payment_status: "paid", stripe_payment_intent_id: intent.id, amount_paid_cents: intent.amount_received, paid_at: new Date().toISOString(), payment_error: null, fee_cents: row.fee_cents ?? amountCents }
      : { payment_status: "failed", stripe_payment_intent_id: intent.id, payment_error: `Stripe status: ${intent.status.replaceAll("_", " ")}` };
    result = paid ? { ok: true, message: `Charged ${formatDollars(amountCents)}.` } : { ok: false, message: `The charge is ${intent.status.replaceAll("_", " ")}. Check it in Stripe.` };
  } catch (error) {
    const stripeError = error as { message?: string; payment_intent?: { id?: string } };
    const message = stripeError.message || "The charge failed.";
    patch = { payment_status: "failed", payment_error: message, stripe_payment_intent_id: stripeError.payment_intent?.id ?? row.stripe_payment_intent_id };
    result = { ok: false, message: `Not charged: ${message}` };
  }
  await updateFlexible(current.supabase!, "bookings", id, patch);
  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/clients", "layout");
  return result;
}

export async function saveMembership(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  const status = text(formData, "status", 40);
  if (!membershipStatuses.has(status)) return { ok: false, message: "Choose a status." };
  if (current.preview) return { ok: true, message: "Saved" };
  const { error } = await current.supabase!.from("membership_signups").update({
    status,
    admin_notes: text(formData, "admin_notes"),
  }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/memberships");
  revalidatePath(`/admin/memberships/${id}`);
  return { ok: true, message: "Saved" };
}

export async function saveRequest(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  const status = text(formData, "status", 40);
  if (!requestStatuses.has(status)) return { ok: false, message: "Choose a status." };
  const quote = text(formData, "quote", 20);
  const quoteCents = quote ? Math.round(Number(quote) * 100) : null;
  if (quote && !Number.isFinite(quoteCents)) return { ok: false, message: "Enter the quote in dollars." };
  if (current.preview) return { ok: true, message: "Saved" };
  const { error } = await current.supabase!.from("event_inquiries").update({
    status,
    quote_cents: quoteCents,
    admin_notes: text(formData, "admin_notes"),
  }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/requests");
  revalidatePath(`/admin/requests/${id}`);
  revalidatePath("/admin/calendar");
  return { ok: true, message: "Saved" };
}

export async function addSlot(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const inquiryId = text(formData, "inquiry_id", 80);
  const slotDate = text(formData, "slot_date", 10);
  const start = text(formData, "start_time", 8);
  const end = plusFourHours(start);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(slotDate) || !end) return { ok: false, message: "Choose a date and start time." };
  const clash = await holdRefusal(current, { date: slotDate, time: start.slice(0, 5), end });
  if (clash) return { ok: false, message: clash };
  if (current.preview) return { ok: true, message: "Slot added" };
  const { error } = await current.supabase!.from("request_slots").insert({
    inquiry_id: inquiryId,
    slot_date: slotDate,
    start_time: start.slice(0, 5),
    end_time: end,
  });
  if (error) return { ok: false, message: error.message };
  revalidatePath(`/admin/requests/${inquiryId}`);
  revalidatePath("/admin/calendar");
  return { ok: true, message: "Slot added" };
}

export async function deleteSlot(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  const inquiryId = text(formData, "inquiry_id", 80);
  if (current.preview) return { ok: true, message: "Slot removed" };
  const { error } = await current.supabase!.from("request_slots").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath(`/admin/requests/${inquiryId}`);
  revalidatePath("/admin/calendar");
  return { ok: true, message: "Slot removed" };
}

export async function saveBlock(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const starts = text(formData, "starts_on", 10);
  const ends = text(formData, "ends_on", 10) || starts;
  const kind = text(formData, "kind", 20);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(starts) || !/^\d{4}-\d{2}-\d{2}$/.test(ends) || ends < starts) {
    return { ok: false, message: "Choose a start and end date." };
  }
  if (kind !== "blackout" && kind !== "available") return { ok: false, message: "Choose blackout or available." };
  if (current.preview) return { ok: true, message: "Saved" };
  const { error } = await current.supabase!.from("availability_blocks").insert({
    starts_on: starts,
    ends_on: ends,
    kind,
    note: text(formData, "note", 200),
  });
  if (error) return { ok: false, message: error.message };
  refreshSite();
  revalidatePath("/admin/calendar");
  return { ok: true, message: "Saved" };
}

export async function deleteBlock(formData: FormData): Promise<AdminResult> {
  const current = await session();
  if (current.preview) return { ok: true, message: "Removed" };
  const { error } = await current.supabase!.from("availability_blocks").delete().eq("id", text(formData, "id", 80));
  if (error) return { ok: false, message: error.message };
  refreshSite();
  revalidatePath("/admin/calendar");
  return { ok: true, message: "Removed" };
}

export async function scheduleMembershipVisit(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  const date = text(formData, "visit_date", 10);
  const time = text(formData, "visit_time", 8).slice(0, 5);
  const member = await membershipRow(current, id);
  if (!member) return { ok: false, message: "That membership is not on file." };
  const linked = visitsForMember({ id: member.id, email: member.email }, await visitStamps(current));
  const { used, allowed } = carryoverUsage(linked, date, visitsAllowed(member.tier_id, null, member.visits_per_month));
  const refusal = await holdRefusal(current, {
    date,
    time,
    member: { status: member.status, tierName: member.tier_name, used, allowed },
  });
  if (refusal) return { ok: false, message: refusal };
  if (current.preview) return { ok: true, message: "That time is open. Preview does not save visits." };
  const saved = await insertFlexible(current.supabase!, "bookings", {
    client_name: member.full_name,
    client_phone: member.phone,
    client_email: member.email,
    requested_date: date,
    requested_time: time,
    scheduled_date: date,
    scheduled_time: time,
    service_address: member.service_address,
    address_line1: member.address_line1,
    address_line2: member.address_line2,
    city: member.city,
    state: member.state,
    zip: member.zip,
    service_county: member.service_county,
    demographic_category: member.demographic_category || "prefer_not_to_say",
    fee_plan: member.tier_name,
    fee_cents: member.price_cents,
    status: "scheduled",
    eligibility_confirmed: true,
    eligibility_basis: member.eligibility_basis || eligibilityAttestation,
    booking_on_behalf: false,
    payment_method: "membership",
    notes: "Scheduled from the membership.",
    membership_id: member.id,
    dispatched_from: `${site.dispatchShop}, ${site.dispatchAddress}`,
    barber_name: site.barber,
    is_veteran: member.is_veteran,
    has_disability: member.has_disability,
  });
  if (!saved.ok) return { ok: false, message: saved.error };
  const google = await syncVisit(noticeFromBooking({
    id: saved.id,
    client_name: member.full_name,
    client_phone: member.phone,
    client_email: member.email,
    requested_date: date,
    requested_time: time,
    scheduled_date: date,
    scheduled_time: time,
    service_address: member.service_address,
    fee_plan: member.tier_name,
    status: "scheduled",
    payment_method: "membership",
    membership_id: member.id,
  }));
  await saveGoogleEvent(current.supabase!, saved.id, google);
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/memberships");
  revalidatePath(`/admin/memberships/${member.id}`);
  const linkedNote = saved.dropped.includes("membership_id")
    ? "Visit saved. Apply the membership migration so it stays on this plan."
    : "Visit added to the calendar.";
  return { ok: true, message: `${linkedNote}${googleAdminNote(google)}` };
}

async function holdRefusal(
  current: AdminSession,
  input: {
    date: string;
    time: string;
    end?: string;
    exceptId?: string;
    member?: { status: string; tierName: string; used: number; allowed: number } | null;
  },
) {
  const schedule = await scheduleSnapshot(current);
  return scheduleRefusal({
    date: input.date,
    time: input.time,
    end: input.end,
    today: newYorkToday(),
    blocks: schedule.blocks,
    holds: schedule.holds,
    exceptId: input.exceptId,
    member: input.member,
  });
}

async function membershipAllowance(current: AdminSession, bookingId: string, date: string) {
  const stamps = await visitStamps(current);
  const visit = stamps.find((item) => item.id === bookingId);
  if (!visit || (visit.paymentMethod !== "membership" && !visit.membershipId)) return null;
  if (visit.date.slice(0, 7) === date.slice(0, 7)) return null;
  const members = current.preview || !current.supabase ? sampleMemberships() : await liveMembers(current);
  const member = members.find((item) => item.id === visit.membershipId) || members.find((item) => item.email.trim().toLowerCase() === visit.email.trim().toLowerCase());
  if (!member) return null;
  const linked = visitsForMember({ id: member.id, email: member.email }, stamps).filter((item) => item.id !== bookingId);
  const { used, allowed } = carryoverUsage(linked, date, visitsAllowed(member.tier_id, null, member.visits_per_month));
  return scheduleRefusal({
    date,
    time: "12:00",
    today: "2000-01-01",
    blocks: [],
    holds: [],
    member: {
      status: member.status,
      tierName: member.tier_name,
      used,
      allowed,
    },
  });
}

async function scheduleSnapshot(current: AdminSession): Promise<{ holds: TimeHold[]; blocks: ScheduleBlock[] }> {
  if (current.preview || !current.supabase) {
    const holds = [
      ...sampleBookings().flatMap((row) => {
        if (!onCalendar(row.status)) return [];
        const moment = visitMoment(row);
        return moment.date && moment.start ? [{ id: row.id, date: moment.date, start: moment.start, end: moment.end }] : [];
      }),
      ...sampleRequests().flatMap((row) =>
        row.slots.map((slot) => ({
          id: slot.id,
          date: slot.slot_date,
          start: slot.start_time.slice(0, 5),
          end: slot.end_time.slice(0, 5),
        })),
      ),
    ];
    return {
      holds,
      blocks: sampleBlocks().map((block) => ({ startsOn: block.starts_on, endsOn: block.ends_on, kind: block.kind })),
    };
  }
  const desk = await loadDesk(current.supabase);
  return { holds: desk.holds, blocks: desk.blocks };
}

async function visitStamps(current: AdminSession): Promise<VisitStamp[]> {
  if (current.preview || !current.supabase) {
    return sampleBookings().map((row) => {
      const moment = visitMoment(row);
      return {
        id: row.id,
        membershipId: row.membership_id,
        email: row.client_email || "",
        paymentMethod: row.payment_method,
        status: row.status,
        date: moment.date,
        time: moment.start,
      };
    });
  }
  const desk = await loadDesk(current.supabase);
  return desk.visits;
}

type MemberFile = ReturnType<typeof sampleMemberships>[number];

async function membershipRow(current: AdminSession, id: string): Promise<MemberFile | null> {
  if (current.preview || !current.supabase) return sampleMemberships().find((row) => row.id === id) ?? null;
  const { data } = await current.supabase.from("membership_signups").select("*").eq("id", id).maybeSingle();
  return (data as MemberFile | null) ?? null;
}

async function liveMembers(current: AdminSession) {
  const { data } = await current.supabase!.from("membership_signups").select("*").limit(300);
  return (data ?? []) as MemberFile[];
}

export async function savePlan(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 40).toLowerCase().replace(/[^a-z0-9-]/g, "");
  const dollars = Number(text(formData, "price", 12));
  if (!id || id.length < 2) return { ok: false, message: "Use a short id such as the-lineup." };
  if (!Number.isFinite(dollars) || dollars < 0) return { ok: false, message: "Enter a price in dollars." };
  const row = {
    id,
    name: text(formData, "name", 80),
    price_cents: Math.round(dollars * 100),
    cadence: text(formData, "cadence", 40) || "monthly",
    cuts: text(formData, "cuts", 160),
    summary: text(formData, "summary", 500),
    features: text(formData, "features").split("\n").map((line) => line.trim()).filter(Boolean),
    active: checked(formData, "active"),
    sort_order: Number(text(formData, "sort_order", 6)) || 0,
    featured: checked(formData, "featured"),
    stripe_price_id: text(formData, "stripe_price_id", 80),
    updated_at: new Date().toISOString(),
  };
  if (!row.name) return { ok: false, message: "Name the plan." };
  if (current.preview) return { ok: true, message: "Saved" };
  const { error } = await current.supabase!.from("membership_plans").upsert(row);
  if (error) return { ok: false, message: error.message };
  refreshSite();
  revalidatePath("/admin/content/plans");
  revalidatePath("/admin/prices");
  return { ok: true, message: "Saved" };
}

export async function deletePlan(formData: FormData): Promise<AdminResult> {
  const current = await session();
  if (current.preview) return { ok: true, message: "Removed" };
  const { error } = await current.supabase!.from("membership_plans").delete().eq("id", text(formData, "id", 40));
  if (error) return { ok: false, message: error.message };
  refreshSite();
  return { ok: true, message: "Removed" };
}

export async function saveHouseCallFee(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const raw = text(formData, "house_call_fee", 12);
  const cents = raw ? Math.round(Number(raw) * 100) : null;
  if (raw && !Number.isFinite(cents)) return { ok: false, message: "Enter the home-visit fee in dollars." };
  if (current.preview) return { ok: true, message: "Saved" };
  const { error } = await current.supabase!.from("site_settings").upsert({
    id: 1,
    house_call_fee_cents: cents,
    stripe_house_call_price_id: text(formData, "stripe_house_call_price_id", 80),
    updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, message: error.message };
  refreshSite();
  return { ok: true, message: "Saved" };
}

export async function saveEvent(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  const row = {
    title: text(formData, "title", 160),
    event_date: text(formData, "event_date", 80),
    location: text(formData, "location", 200),
    description: text(formData, "description"),
    instagram_url: text(formData, "instagram_url", 300),
    image_url: text(formData, "image_url", 500),
    kind: text(formData, "kind", 20) === "upcoming" ? "upcoming" : "past",
    published: checked(formData, "published"),
    sort_order: Number(text(formData, "sort_order", 6)) || 0,
    updated_at: new Date().toISOString(),
  };
  if (row.title.length < 2) return { ok: false, message: "Add a title." };
  if (current.preview) return { ok: true, message: "Saved" };
  const query = id
    ? current.supabase!.from("site_events").update(row).eq("id", id)
    : current.supabase!.from("site_events").insert(row);
  const { error } = await query;
  if (error) return { ok: false, message: error.message };
  refreshSite();
  revalidatePath("/admin/content/events");
  return { ok: true, message: "Saved" };
}

export async function deleteEvent(formData: FormData): Promise<AdminResult> {
  const current = await session();
  if (current.preview) return { ok: true, message: "Removed" };
  const { error } = await current.supabase!.from("site_events").delete().eq("id", text(formData, "id", 80));
  if (error) return { ok: false, message: error.message };
  refreshSite();
  return { ok: true, message: "Removed" };
}

export async function saveGalleryItem(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  const image = text(formData, "image_url", 500);
  if (!image) return { ok: false, message: "Add an image URL or upload a file." };
  const row = {
    image_url: image,
    alt: text(formData, "alt", 240),
    instagram_url: text(formData, "instagram_url", 300),
    width: Number(text(formData, "width", 6)) || 1200,
    height: Number(text(formData, "height", 6)) || 1500,
    published: checked(formData, "published"),
    sort_order: Number(text(formData, "sort_order", 6)) || 0,
    updated_at: new Date().toISOString(),
  };
  if (current.preview) return { ok: true, message: "Saved" };
  const query = id
    ? current.supabase!.from("gallery_items").update(row).eq("id", id)
    : current.supabase!.from("gallery_items").insert(row);
  const { error } = await query;
  if (error) return { ok: false, message: error.message };
  refreshSite();
  revalidatePath("/admin/content/gallery");
  return { ok: true, message: "Saved" };
}

export async function deleteGalleryItem(formData: FormData): Promise<AdminResult> {
  const current = await session();
  if (current.preview) return { ok: true, message: "Removed" };
  const { error } = await current.supabase!.from("gallery_items").delete().eq("id", text(formData, "id", 80));
  if (error) return { ok: false, message: error.message };
  refreshSite();
  return { ok: true, message: "Removed" };
}

export async function saveCopy(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const key = text(formData, "key", 80);
  if (!key) return { ok: false, message: "Missing copy key." };
  if (current.preview) return { ok: true, message: "Saved" };
  const { error } = await current.supabase!.from("site_copy").upsert({
    key,
    label: text(formData, "label", 120) || key,
    value: text(formData, "value"),
    updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, message: error.message };
  refreshSite();
  return { ok: true, message: "Saved" };
}

export async function saveSettings(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const fee = text(formData, "house_call_fee", 12);
  const cents = fee ? Math.round(Number(fee) * 100) : null;
  if (fee && !Number.isFinite(cents)) return { ok: false, message: "Enter the home-visit fee in dollars." };
  if (current.preview) return { ok: true, message: "Saved" };
  const { error } = await current.supabase!.from("site_settings").upsert({
    id: 1,
    phone: text(formData, "phone", 40),
    email: text(formData, "email", 160),
    instagram_url: text(formData, "instagram_url", 300),
    instagram_handle: text(formData, "instagram_handle", 80),
    in_shop_url: text(formData, "in_shop_url", 300),
    in_shop_label: text(formData, "in_shop_label", 120),
    house_call_fee_cents: cents,
    stripe_house_call_price_id: text(formData, "stripe_house_call_price_id", 80),
    updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, message: error.message };
  refreshSite();
  revalidatePath("/admin/content/settings");
  return { ok: true, message: "Saved" };
}

export async function setPasswordFromReset(formData: FormData): Promise<AdminResult> {
  const password = text(formData, "password", 80);
  const confirm = text(formData, "confirm", 80);
  if (password.length < 8) return { ok: false, message: "Use at least 8 characters." };
  if (password !== confirm) return { ok: false, message: "Those passwords do not match." };
  const supabase = await createSupabaseServer();
  if (!supabase) return { ok: false, message: "Supabase auth is not configured." };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Open the reset link from your email, then choose a password." };
  const { error } = await supabase.auth.updateUser({
    password,
    data: { must_change_password: false },
  });
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: "Password updated. You can sign in." };
}

export async function changePassword(formData: FormData): Promise<AdminResult> {
  const password = text(formData, "password", 80);
  const confirm = text(formData, "confirm", 80);
  if (password.length < 8) return { ok: false, message: "Use at least 8 characters." };
  if (password !== confirm) return { ok: false, message: "Those passwords do not match." };
  const current = await session();
  if (current.preview) return { ok: true, message: "Password updated" };
  const { error } = await current.supabase!.auth.updateUser({
    password,
    data: { must_change_password: false },
  });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin");
  revalidatePath("/admin/account");
  return { ok: true, message: "Password updated" };
}

export async function removeSampleRecords() {
  const current = await session();
  if (current.preview) return;
  const message = await clearSampleRecords(current.supabase!);
  if (message) {
    console.error("sample remove", message);
    return;
  }
  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/memberships");
  revalidatePath("/admin/requests");
  revalidatePath("/admin/calendar");
  refreshSite();
}

export async function signOut() {
  const current = await requireAdmin();
  if (!current.preview && current.supabase) await current.supabase.auth.signOut();
  redirect(adminPath("/login"));
}
