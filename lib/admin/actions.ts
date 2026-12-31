"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { eligibilityAttestation, site, siteUrl } from "@/content/site";
import { createEventPaymentLink, portalForCustomer, startMembershipCheckout, stripeClient } from "@/lib/billing";
import { eventServiceLines } from "@/lib/event-pricing";
import { findBarber, findCrowdMix, findServiceChoice } from "@/content/event-services";
import { findMembership, formatDollars } from "@/content/pricing";
import { newYorkToday, plusFourHours } from "@/lib/admin/dates";
import { requireAdmin, type AdminSession } from "@/lib/admin/guard";
import { adminPath } from "@/lib/admin/path";
import { clientKey, deleteBlocker } from "@/lib/admin/clients";
import { loadClient } from "@/lib/admin/data";
import { clearSampleRecords, sampleBlocks, sampleBookings, sampleMemberships, sampleRequests } from "@/lib/admin/sample";
import { addressColumns, formatAddress } from "@/lib/address";
import { digits, emailOk, readAddress } from "@/lib/validators";
import { getPublicCatalog } from "@/lib/cms";
import { exactly, sendAccountLink } from "@/lib/accounts";
import { getSupabaseAdmin } from "@/lib/supabase";
import { addressTypes, demographicForReason, dispatchRecord, qualifyingReasons, type AddressType, type QualifyingReason } from "@/content/compliance";
import { insertRow, saveGoogleEvent, updateRow } from "@/lib/connect";
import { sendSms, toE164 } from "@/lib/sms";
import { offerRequestToStaff, staffSkills } from "@/lib/staff";
import { contactKeys, parseContacts, promoEmail, promoSms } from "@/lib/contacts";
import { loadEngage } from "@/lib/admin/data";
import { eventInvoiceEmail } from "@/lib/invoice-email";
import { googleAdminNote, noticeFromBooking, removeCalendarEvent, sendClientEmail, syncVisit } from "@/lib/google";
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

export type AdminResult = { ok: boolean; message: string; href?: string; link?: string };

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

// Delete is for test, duplicate or spam records. Real visits should be cancelled so the history stays.
export async function deleteBooking(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  if (current.preview) return { ok: false, message: "Preview does not delete visits." };
  const { data: row, error } = await current.supabase!.from("bookings").select("id, payment_status, google_event_id").eq("id", id).maybeSingle();
  if (error) return { ok: false, message: error.message };
  if (!row) return { ok: false, message: "That visit is not on file." };
  const blocked = deleteBlocker([row], []);
  if (blocked) return { ok: false, message: blocked };
  const removed = await removeCalendarEvent(row.google_event_id);
  const { error: deleteError } = await current.supabase!.from("bookings").delete().eq("id", id);
  if (deleteError) return { ok: false, message: deleteError.message };
  revalidatePath("/admin", "layout");
  return {
    ok: true,
    message: removed ? "Visit deleted." : "Visit deleted. Google Calendar did not answer, so remove it there by hand.",
    href: adminPath("/bookings"),
  };
}

export async function deleteClient(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const key = text(formData, "key", 400);
  if (current.preview) return { ok: false, message: "Preview does not delete clients." };
  const record = await loadClient(key);
  if (!record) return { ok: false, message: "That client is not on file." };
  const blocked = deleteBlocker(record.visits, record.plans);
  if (blocked) return { ok: false, message: blocked };
  const calendar = await Promise.all(record.visits.map((row) => removeCalendarEvent(row.google_event_id)));
  const visitIds = record.visits.map((row) => row.id);
  const planIds = record.plans.map((row) => row.id);
  if (visitIds.length) {
    const { error } = await current.supabase!.from("bookings").delete().in("id", visitIds);
    if (error) return { ok: false, message: error.message };
  }
  if (planIds.length) {
    const { error } = await current.supabase!.from("membership_signups").delete().in("id", planIds);
    if (error) return { ok: false, message: `Visits deleted, but the care plan was not: ${error.message}` };
  }
  let login = "";
  if (record.account) {
    const service = getSupabaseAdmin();
    const { error } = service ? await service.auth.admin.deleteUser(record.account.id) : { error: { message: "no service key" } };
    login = error ? " Their sign-in account was not removed; try again." : " Their sign-in account was removed too.";
  }
  revalidatePath("/admin", "layout");
  return {
    ok: true,
    message: `Client deleted: ${visitIds.length} visit${visitIds.length === 1 ? "" : "s"}, ${planIds.length} care plan${planIds.length === 1 ? "" : "s"}.${login}${calendar.every(Boolean) ? "" : " Some visits may still be on Google Calendar."}`,
    href: adminPath("/clients"),
  };
}

// A client is not a table: their name, phone and email live on every visit and care plan, and on their sign-in account.
export async function saveClient(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const key = text(formData, "key", 400);
  const name = text(formData, "client_name", 120);
  const phone = text(formData, "client_phone", 40);
  const email = text(formData, "client_email", 200).toLowerCase();
  if (name.length < 2) return { ok: false, message: "Add the client's name." };
  if (email && !emailOk(email)) return { ok: false, message: "That email does not look right." };
  if (phone && digits(phone).length < 7) return { ok: false, message: "That phone number is too short." };
  if (!email && !phone) return { ok: false, message: "Keep a phone or an email so you can reach them." };
  if (current.preview) return { ok: true, message: "Preview does not save clients." };
  const record = await loadClient(key);
  if (!record) return { ok: false, message: "That client is not on file." };
  if (record.plans.length && !email) return { ok: false, message: "A care plan needs an email for billing." };
  if (record.account && !email) return { ok: false, message: "Their account signs in with an email, so keep one." };
  // The sign-in account goes first: if its email is taken, nothing else changes and the client stays in one piece.
  if (record.account) {
    const service = getSupabaseAdmin();
    const found = service ? await service.auth.admin.getUserById(record.account.id) : null;
    const user = found?.data.user;
    if (!service || !user) return { ok: false, message: "Their sign-in account could not be reached, so nothing was changed. Try again." };
    const { error } = await service.auth.admin.updateUserById(user.id, {
      ...(email !== record.account.email.toLowerCase() ? { email, email_confirm: true } : {}),
      user_metadata: { ...user.user_metadata, full_name: name, phone },
    });
    if (error) return { ok: false, message: error.code === "email_exists" ? "Another sign-in already uses that email." : `Nothing was changed: ${error.message}` };
  }
  const visitIds = record.visits.map((row) => row.id);
  const planIds = record.plans.map((row) => row.id);
  if (visitIds.length) {
    const { error } = await current.supabase!.from("bookings").update({ client_name: name, client_phone: phone || null, client_email: email || null }).in("id", visitIds);
    if (error) return { ok: false, message: error.message };
  }
  if (planIds.length) {
    const { error } = await current.supabase!.from("membership_signups").update({ full_name: name, phone, email }).in("id", planIds);
    if (error) return { ok: false, message: `Visits saved, but the care plan was not: ${error.message}` };
  }
  revalidatePath("/admin", "layout");
  const moved = clientKey({ email, phone, name });
  return {
    ok: true,
    message: "Client saved.",
    // The profile URL is built from the email or phone, so send the browser to the new one when it changed.
    ...(formData.get("profile") && moved !== key ? { href: adminPath(`/clients/${moved}`) } : {}),
  };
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
  const saved = await updateRow(current.supabase!, "bookings", id, patch);
  // The visit stays "charging" until this write lands, so say so rather than hide it.
  if (!saved.ok) result = { ok: false, message: `${result.message} The result could not be saved on the visit, so it still shows as charging. Check Stripe before charging again.` };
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

// A broker or planner calls with an event; Mike enters it here, then sends a payment link.
export async function createEventRequest(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const broker = text(formData, "broker_name", 120);
  const client = text(formData, "organization", 160);
  const email = text(formData, "email", 160);
  const phone = text(formData, "phone", 40);
  const date = text(formData, "event_date", 10);
  const start = text(formData, "start_time", 5);
  const end = text(formData, "end_time", 5);
  const location = text(formData, "event_location", 300);
  const guests = Number(text(formData, "guest_count", 6));
  const choice = findServiceChoice(text(formData, "services", 20));
  const barber = choice?.barber ? findBarber(text(formData, "barber_id", 40)) : null;
  const crowd = choice?.nails ? findCrowdMix(text(formData, "crowd", 20)) : null;
  const massage = checked(formData, "massage");
  const quote = text(formData, "quote", 20);
  if (broker.length < 2) return { ok: false, message: "Add the broker's name." };
  if (client.length < 2) return { ok: false, message: "Add the client or event name." };
  if (!emailOk(email)) return { ok: false, message: "Add the broker's email. The payment receipt goes there." };
  if (digits(phone).length < 10) return { ok: false, message: "Add a 10-digit phone number." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, message: "Set the event date." };
  if (location.length < 3) return { ok: false, message: "Add where the event is." };
  if (!Number.isInteger(guests) || guests < 1 || guests > 500) return { ok: false, message: "Enter the rough attendance, 1 to 500." };
  if (!choice) return { ok: false, message: "Choose barber, nails, or both." };
  if (choice.barber && !barber) return { ok: false, message: "Choose the barber." };
  if (choice.nails && !crowd) return { ok: false, message: "Choose the crowd mix so the nail techs can be counted." };
  const services = eventServiceLines({
    services: choice.id,
    barberId: barber?.id ?? "",
    startTime: start,
    endTime: end,
    crowd: crowd?.id ?? "",
    massage,
    massageTable: massage && checked(formData, "massage_table"),
    guestCount: guests,
  });
  if (!services) return { ok: false, message: "Set a start and end time on the same day." };
  const quoteCents = quote ? Math.round(Number(quote) * 100) : null;
  if (quote && (!Number.isFinite(quoteCents) || (quoteCents ?? 0) < 100)) return { ok: false, message: "Enter the quote in dollars." };
  if (current.preview) return { ok: true, message: "Preview does not save events." };
  const saved = await insertRow(current.supabase!, "event_inquiries", {
    contact_name: broker,
    organization: client,
    email,
    phone,
    package_id: "community-event",
    package_name: "Event booked by a broker",
    starting_price_cents: services.cents || null,
    quote_cents: quoteCents,
    event_date: date,
    event_location: location,
    location_type: "community_site",
    guest_count: guests,
    notes: [`Broker: ${broker}`, services.text, text(formData, "notes", 2000)].filter(Boolean).join("\n\n"),
    compliance_acknowledged: true,
    eligibility_confirmed: false,
    status: quoteCents ? "confirmed" : "reviewing",
  });
  if (!saved.ok) return { ok: false, message: saved.error };
  const supabase = current.supabase!;
  after(() => offerRequestToStaff(supabase, saved.id, { auto: true }).then((result) => console.info("Auto staff offer", saved.id, result.message)));
  revalidatePath("/admin/requests");
  revalidatePath("/admin/calendar");
  return { ok: true, message: "Event saved.", href: adminPath(`/requests/${saved.id}`) };
}

export async function makeEventPaymentLink(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  if (current.preview) return { ok: false, message: "Preview cannot open Stripe." };
  const { data: row, error } = await current.supabase!
    .from("event_inquiries")
    .select("id, organization, contact_name, phone, event_date, quote_cents, payment_link_id, paid_at")
    .eq("id", id)
    .maybeSingle();
  if (error) return { ok: false, message: error.message.includes("payment_link") ? "Apply supabase/migrations/20261219000000_event_payment_links.sql first." : error.message };
  if (!row) return { ok: false, message: "That request is not on file." };
  if (row.paid_at) return { ok: false, message: "This event is already paid." };
  if (!row.quote_cents || row.quote_cents < 100) return { ok: false, message: "Set the quote first, then make the link." };
  const link = await createEventPaymentLink({
    inquiryId: row.id,
    amountCents: row.quote_cents,
    name: `${site.name} event: ${row.organization || row.contact_name}, ${row.event_date}`,
    previousLinkId: row.payment_link_id,
  }).catch((failure) => {
    console.error("Stripe payment link failed", failure instanceof Error ? failure.message : failure);
    return null;
  });
  if (!link) return { ok: false, message: "Stripe could not make a payment link. Check that Stripe is connected." };
  const stored = await updateRow(current.supabase!, "event_inquiries", row.id, { payment_link_id: link.id, payment_link_url: link.url, payment_link_cents: row.quote_cents });
  revalidatePath(`/admin/requests/${row.id}`);
  const texted = checked(formData, "text_link")
    && await sendSms(row.phone, `${site.name}: here is the ${formatDollars(row.quote_cents)} payment link for ${row.organization || "your event"} on ${row.event_date}: ${link.url} Questions: ${site.phone}. Reply STOP to opt out.`);
  return {
    ok: true,
    message: `${texted ? `Texted to ${row.phone}. You can also copy` : "Copy"} the ${formatDollars(row.quote_cents)} payment link below${texted ? "" : " and send it to the broker"}. It can be paid once${row.payment_link_id ? ", and the earlier link no longer works" : ""}.${stored.ok ? "" : " The link was not saved on the request, so copy it now."}`,
    link: link.url,
  };
}

export async function sendEventInvoice(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  if (current.preview) return { ok: false, message: "Preview cannot send email." };
  const { data: row, error } = await current.supabase!
    .from("event_inquiries")
    .select("id, contact_name, email, event_date, payment_link_url, payment_link_cents, paid_at")
    .eq("id", id)
    .maybeSingle();
  if (error) return { ok: false, message: error.message };
  if (!row) return { ok: false, message: "That request is not on file." };
  if (row.paid_at) return { ok: false, message: "This event is already paid." };
  if (!row.payment_link_url || !row.payment_link_cents) return { ok: false, message: "Make the payment link first, then send the invoice." };
  if (!row.email || !emailOk(row.email)) return { ok: false, message: "Add the client's email with Edit first." };
  const mail = eventInvoiceEmail({
    id: row.id,
    contactName: row.contact_name,
    amountCents: row.payment_link_cents,
    dueDate: row.event_date,
    payUrl: row.payment_link_url,
  });
  const sent = await sendClientEmail(row.email, mail.subject, mail.text, mail.html);
  return sent
    ? { ok: true, message: `Invoice for ${formatDollars(row.payment_link_cents)} emailed to ${row.email}.` }
    : { ok: false, message: "The invoice did not send. Connect Google on the Account page, then try again." };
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
  const saved = await insertRow(current.supabase!, "bookings", {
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
  return { ok: true, message: `Visit added to the calendar.${googleAdminNote(google)}` };
}

// Client details shared by the new booking and new care plan forms.
// Same field rules as the public intake (lib/validators.ts), so admin and public entries cannot drift apart.
function clientInput(formData: FormData) {
  const reason = text(formData, "qualifying_reason", 40) as QualifyingReason;
  const addressType = text(formData, "service_address_type", 40) as AddressType;
  const fieldErrors: Record<string, string> = {};
  const address = readAddress({
    addressLine1: formData.get("address_line1"),
    addressLine2: formData.get("address_line2"),
    city: formData.get("city"),
    state: formData.get("state"),
    zip: formData.get("zip"),
  }, fieldErrors);
  const value = {
    name: text(formData, "client_name", 120),
    phone: text(formData, "client_phone", 40),
    email: text(formData, "client_email", 200).toLowerCase(),
    reason,
    addressType,
    address,
    notes: text(formData, "notes"),
  };
  let error = "";
  if (value.name.length < 2) error = "Add the client's name.";
  else if (digits(value.phone).length < 10 && !emailOk(value.email)) error = "Add a 10-digit phone number or a valid email.";
  else if (value.phone && digits(value.phone).length < 10) error = "Enter a 10-digit phone number.";
  else if (value.email && !emailOk(value.email)) error = "Check the email.";
  else if (Object.keys(fieldErrors).length) error = Object.values(fieldErrors)[0];
  else if (!qualifyingReasons.some((item) => item.id === reason)) error = "Choose why they need a home visit.";
  else if (!addressTypes.some((item) => item.id === addressType)) error = "Choose the kind of address.";
  return { value, error };
}

export async function createBooking(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const { value: client, error } = clientInput(formData);
  if (error) return { ok: false, message: error };
  const date = text(formData, "visit_date", 10);
  const time = text(formData, "visit_time", 8).slice(0, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { ok: false, message: "Set the date and the time." };
  const payment = text(formData, "payment_method", 20);
  if (!["pending_card", "invoice", "voucher"].includes(payment)) return { ok: false, message: "Choose how they pay." };
  const refusal = await holdRefusal(current, { date, time });
  if (refusal) return { ok: false, message: refusal };
  if (current.preview) return { ok: true, message: "That time is open. Preview does not save visits." };
  const fee = (await getPublicCatalog()).feeChoices.find((item) => item.id === "single_house_call");
  const row = {
    client_name: client.name,
    client_phone: client.phone || null,
    client_email: client.email || null,
    requested_date: date,
    requested_time: time,
    scheduled_date: date,
    scheduled_time: time,
    service_address: formatAddress(client.address),
    ...addressColumns(client.address),
    demographic_category: demographicForReason(client.reason),
    fee_plan: fee?.label ?? "Single home visit",
    fee_cents: fee?.cents ?? null,
    status: "scheduled",
    eligibility_confirmed: true,
    eligibility_basis: eligibilityAttestation,
    booking_on_behalf: false,
    payment_method: payment,
    notes: ["Added by Mike from the admin.", client.notes].filter(Boolean).join("\n\n"),
    dispatched_from: `${site.dispatchShop}, ${site.dispatchAddress}`,
    barber_name: site.barber,
    ...dispatchRecord(client.reason, client.addressType),
  };
  const saved = await insertRow(current.supabase!, "bookings", row);
  if (!saved.ok) return { ok: false, message: saved.error };
  const google = await syncVisit(noticeFromBooking({ ...row, id: saved.id, membership_id: null }));
  await saveGoogleEvent(current.supabase!, saved.id, google);
  revalidatePath("/admin");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/clients");
  return { ok: true, message: `Visit added to the calendar.${googleAdminNote(google)}`, href: adminPath(`/bookings/${saved.id}`) };
}

export async function createMembership(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const { value: client, error } = clientInput(formData);
  if (error) return { ok: false, message: error };
  if (!client.email) return { ok: false, message: "Add an email. Stripe needs it for the monthly receipts." };
  const plan = (await getPublicCatalog()).plans.find((item) => item.id === text(formData, "tier_id", 80));
  if (!plan) return { ok: false, message: "Choose a care plan." };
  // Stripe bills from content/pricing.ts, so a plan edited on the Content page cannot be checked out yet.
  if (findMembership(plan.id)?.priceMonthlyCents !== plan.priceCents) {
    return { ok: false, message: "Stripe cannot bill this plan at its listed price yet. Choose another plan, or ask for the Stripe price to be updated." };
  }
  if (current.preview) return { ok: true, message: "Preview does not save care plans." };
  const { data: existing } = await current.supabase!
    .from("membership_signups")
    .select("id")
    .ilike("email", exactly(client.email))
    .neq("status", "cancelled")
    .limit(1);
  if (existing?.length) return { ok: false, message: "This email already has a care plan. Open it from Care plans." };
  const saved = await insertRow(current.supabase!, "membership_signups", {
    full_name: client.name,
    email: client.email,
    phone: client.phone,
    service_address: formatAddress(client.address),
    ...addressColumns(client.address),
    tier_id: plan.id,
    tier_name: plan.name,
    price_cents: plan.priceCents,
    household_notes: ["Added by Mike from the admin.", client.notes].filter(Boolean).join("\n\n"),
    status: "pending_payment",
    eligibility_confirmed: true,
    eligibility_basis: eligibilityAttestation,
    demographic_category: demographicForReason(client.reason),
    service_location: "home",
    qualifying_reason: client.reason,
    service_address_type: client.addressType,
    visits_per_month: visitsAllowed(plan.id, plan.cuts),
  });
  if (!saved.ok) return { ok: false, message: saved.error };
  revalidatePath("/admin/memberships");
  revalidatePath("/admin/clients");
  const sent = await paymentLink(saved.id, { name: client.name, email: client.email, phone: client.phone, planId: plan.id, priceCents: plan.priceCents });
  return { ...sent, ok: true, message: `Care plan saved. ${sent.message}`, href: sent.link ? undefined : adminPath(`/memberships/${saved.id}`) };
}

export async function sendPaymentLink(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const member = await membershipRow(current, text(formData, "id", 80));
  if (!member) return { ok: false, message: "That membership is not on file." };
  if (!["pending_payment", "pending", "requested"].includes(member.status)) return { ok: false, message: "This care plan is not waiting on a payment." };
  if (current.preview) return { ok: false, message: "Preview cannot open Stripe." };
  return paymentLink(member.id, { name: member.full_name, email: member.email, phone: member.phone, planId: member.tier_id, priceCents: member.price_cents });
}

export async function inviteClient(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const email = text(formData, "client_email", 200).toLowerCase();
  const name = text(formData, "client_name", 200);
  const phone = text(formData, "client_phone", 40);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "Add the client's email. The account signs in with it." };
  if (current.preview) return { ok: true, message: "Preview does not send invites." };
  const service = getSupabaseAdmin();
  if (!service) return { ok: false, message: "Accounts need SUPABASE_SERVICE_ROLE_KEY on the server." };
  const { data: admin } = await service.from("admin_users").select("user_id").ilike("email", exactly(email)).maybeSingle();
  if (admin) return { ok: false, message: "That email signs in to the admin, so it cannot be a client account." };
  const sent = await sendAccountLink(service, { email, name, phone }, "invite");
  if (!sent.url) return { ok: false, message: "Supabase could not make the invite link. Try again in a minute." };
  revalidatePath("/admin/clients");
  const how = [sent.emailed ? "emailed" : "", sent.texted ? "texted" : ""].filter(Boolean).join(" and ");
  return {
    ok: true,
    message: how ? `Invite ${how}. You can also copy the link below.` : "Copy the link below and send it to the client. Email and text are not connected.",
    link: sent.url,
  };
}

// The client accepts the monthly terms on Stripe's page (shown above the Subscribe button), so the admin never charges a card.
async function paymentLink(membershipId: string, member: { name: string; email: string; phone: string; planId: string; priceCents: number }) {
  const url = await startMembershipCheckout({
    membershipId,
    planId: member.planId,
    email: member.email,
    name: member.name,
    amountCents: member.priceCents,
    consent: true,
  }).catch((error) => {
    console.error("Stripe checkout failed", error instanceof Error ? error.message : error);
    return null;
  });
  if (!url) return { ok: false, message: "Stripe could not make a payment link. Check that Stripe is connected and the plan price matches." };
  const texted = await sendSms(member.phone, `${site.name}: here is the link to start your care plan. Review the monthly terms and pay here: ${url} The link works for 24 hours. Questions: ${site.phone}. Reply STOP to opt out.`);
  return {
    ok: true,
    message: `${texted ? "Payment link texted to the client." : "Copy the payment link below and send it to the client."} It works for 24 hours, and any earlier link for this plan stops working.`,
    link: url,
  };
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

const skillIds = new Set<string>(staffSkills.map((skill) => skill.id));

function skillsFrom(formData: FormData) {
  return formData.getAll("skills").map(String).filter((skill) => skillIds.has(skill));
}

export async function saveStaff(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  const name = text(formData, "name", 120);
  const phone = text(formData, "phone", 40);
  const email = text(formData, "email", 160);
  const skills = skillsFrom(formData);
  if (name.length < 2) return { ok: false, message: "Add their name." };
  if (!toE164(phone)) return { ok: false, message: "Add a 10-digit cell number. Event offers go out by text." };
  if (email && !emailOk(email)) return { ok: false, message: "Check the email, or leave it blank." };
  if (!skills.length) return { ok: false, message: "Choose at least one skill." };
  if (current.preview) return { ok: true, message: "Preview does not save staff." };
  const row = { name, phone, email: email || null, skills, auto_offers: checked(formData, "auto_offers"), active: checked(formData, "active"), notes: text(formData, "notes", 1000) || null };
  const saved = id ? await updateRow(current.supabase!, "staff", id, row) : await insertRow(current.supabase!, "staff", row);
  if (!saved.ok) return { ok: false, message: saved.error.includes("staff") ? "Apply supabase/migrations/20261219010000_staff_and_engage.sql first." : saved.error };
  revalidatePath("/admin/staff");
  return { ok: true, message: "Saved" };
}

export async function deleteStaff(formData: FormData): Promise<AdminResult> {
  const current = await session();
  if (current.preview) return { ok: true, message: "Removed" };
  const { error } = await current.supabase!.from("staff").delete().eq("id", text(formData, "id", 80));
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/staff");
  return { ok: true, message: "Removed" };
}

export async function offerToStaff(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  const skills = skillsFrom(formData);
  if (!skills.length) return { ok: false, message: "Choose at least one skill." };
  if (current.preview) return { ok: false, message: "Preview does not send texts." };
  const result = await offerRequestToStaff(current.supabase!, id, { skills });
  revalidatePath(`/admin/requests/${id}`);
  return { ok: result.ok && result.sent.length > 0, message: result.message };
}

export async function importContacts(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const file = formData.get("file");
  const upload = file instanceof File && file.size ? file : null;
  if (upload && upload.size > 5_000_000) return { ok: false, message: "That file is over 5 MB. Export fewer contacts at a time." };
  const parsed = parseContacts([upload ? await upload.text() : "", text(formData, "pasted", 500_000)].join("\n"));
  if (!parsed.length) return { ok: false, message: "No contacts with a phone or email found. Use a .vcf or a .csv with a header row." };
  if (current.preview) return { ok: true, message: `Preview read ${parsed.length} contacts and did not save them.` };
  const existing = await current.supabase!.from("contacts").select("phone, email").limit(20000);
  if (existing.error) return { ok: false, message: "Apply supabase/migrations/20261219010000_staff_and_engage.sql first." };
  const known = new Set((existing.data ?? []).flatMap(contactKeys));
  const fresh = parsed.filter((row) => !contactKeys(row).some((key) => known.has(key)));
  for (let i = 0; i < fresh.length; i += 500) {
    const { error } = await current.supabase!.from("contacts").insert(fresh.slice(i, i + 500));
    if (error) return { ok: false, message: `Saved ${i} contacts, then: ${error.message}` };
  }
  revalidatePath("/admin/engage");
  return { ok: true, message: `Added ${fresh.length} contacts${parsed.length > fresh.length ? `. ${parsed.length - fresh.length} were already on file` : ""}.` };
}

export async function optOutContact(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const value = text(formData, "contact", 160);
  const phone = toE164(value) ?? "";
  const email = emailOk(value) ? value.toLowerCase() : "";
  if (!phone && !email) return { ok: false, message: "Enter their cell number or email." };
  if (current.preview) return { ok: true, message: "Opted out" };
  const match = current.supabase!.from("contacts").update({ opted_out: true });
  const { data, error } = await (phone ? match.eq("phone", phone) : match.eq("email", email)).select("id");
  if (error) return { ok: false, message: error.message };
  if (!data?.length) {
    const saved = await insertRow(current.supabase!, "contacts", { name: "", phone, email, opted_out: true });
    if (!saved.ok) return { ok: false, message: saved.error };
  }
  revalidatePath("/admin/engage");
  return { ok: true, message: `${value} will not get promos.` };
}

// Undo an opt-out added by mistake. Twilio still blocks anyone who replied STOP until they text START.
export async function optInContact(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const id = text(formData, "id", 80);
  if (!id) return { ok: false, message: "Pick someone to opt back in." };
  if (current.preview) return { ok: true, message: "Opted back in" };
  const { error } = await current.supabase!.from("contacts").update({ opted_out: false }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/engage");
  return { ok: true, message: "They will get promos again." };
}

export async function sendCampaign(formData: FormData): Promise<AdminResult> {
  const current = await session();
  const channel = text(formData, "channel", 10);
  const subject = text(formData, "subject", 150);
  const message = text(formData, "message", 2000);
  const testTo = text(formData, "test_to", 160);
  const sms = channel === "sms" || channel === "both";
  const email = channel === "email" || channel === "both";
  if (!sms && !email) return { ok: false, message: "Choose text, email or both." };
  if (message.length < 5) return { ok: false, message: "Write the message." };
  if (sms && message.length > 300) return { ok: false, message: "Keep texts under 300 characters so they arrive in one piece. Send long newsletters by email only." };
  if (email && subject.length < 3) return { ok: false, message: "Add an email subject." };
  if (current.preview) return { ok: false, message: "Preview does not send." };
  if (testTo) {
    const sent = emailOk(testTo) ? email && (await sendClientEmail(testTo, subject, promoEmail(message))) : sms && (await sendSms(testTo, promoSms(message)));
    return sent ? { ok: true, message: `Test sent to ${testTo}.` } : { ok: false, message: "The test did not send. Use a phone for texts or an email for emails, and check that Twilio or Google is connected." };
  }
  const loaded = await loadEngage();
  const people = text(formData, "audience", 10) === "due" ? loaded.due : loaded;
  const jobs = [
    ...(sms ? people.texts.map((row) => () => sendSms(row.phone, promoSms(message))) : []),
    ...(email ? people.emails.map((row) => () => sendClientEmail(row.email, subject, promoEmail(message))) : []),
  ];
  if (!jobs.length) return { ok: false, message: "Nobody in that group can get this. Pick another group or way to send." };
  let sent = 0;
  // Ten at a time keeps Twilio and Gmail from rate limiting the send.
  for (let i = 0; i < jobs.length; i += 10) {
    const results = await Promise.all(jobs.slice(i, i + 10).map((job) => job()));
    sent += results.filter(Boolean).length;
  }
  const logged = await insertRow(current.supabase!, "campaigns", { channel, subject: email ? subject : null, body: message, sent_count: sent, failed_count: jobs.length - sent });
  if (!logged.ok) console.error("campaign log", logged.error);
  revalidatePath("/admin/engage");
  return {
    ok: sent > 0,
    message: `Sent ${sent} of ${jobs.length}.${sent < jobs.length ? " The rest failed. Check that Twilio and Google are connected." : ""}`,
  };
}
