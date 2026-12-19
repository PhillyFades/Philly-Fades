"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { eventKindIds } from "@/content/event-services";
import { offerRequestToStaff } from "@/lib/staff";
import { addressColumns, formatAddress } from "@/lib/address";
import { findRequestKind } from "@/content/requests";
import { findFeePlan, findMembership } from "@/content/pricing";
import { eventServiceLines } from "@/lib/event-pricing";
import { getPublicCatalog } from "@/lib/cms";
import { deleteRow, insertRow as insertTableRow, prepareMembershipVisit, saveGoogleEvent } from "@/lib/connect";
import { googlePublicSentence, noticeFromBooking, syncVisit } from "@/lib/google";
import { loadDesk } from "@/lib/holds";
import { newYorkToday } from "@/lib/admin/dates";
import { scheduleRefusal } from "@/lib/schedule";
import { site } from "@/content/site";
import { attestationText as eligibilityAttestation, demographicForReason, dispatchRecord } from "@/content/compliance";
import { TERMS_VERSION } from "@/lib/billing";
import { startCheckout } from "@/lib/payments";
import { startCardSetup } from "@/lib/visit-billing";
import { getSupabaseAdmin } from "@/lib/supabase";
import { NOT_CONFIGURED_MESSAGE, type ActionResult, type FieldErrors } from "@/lib/types";
import {
  validateBooking,
  validateEvent,
  validateMembership,
  validateReferral,
  validateVendor,
} from "@/lib/validators";

const DISPATCH_FROM = `${site.dispatchShop}, ${site.dispatchAddress}`;

function personNoteLines(isVeteran: boolean | null, hasDisability: "yes" | "no" | "prefer_not_to_say" | null) {
  const lines: string[] = [];
  if (isVeteran === true) lines.push("Are you a veteran? Yes");
  if (isVeteran === false) lines.push("Are you a veteran? No");
  if (hasDisability === "yes") lines.push("Do you have a disability? Yes");
  if (hasDisability === "no") lines.push("Do you have a disability? No");
  if (hasDisability === "prefer_not_to_say") lines.push("Do you have a disability? Prefer not to say");
  return lines;
}

function withPersonNotes(
  notes: string,
  isVeteran: boolean | null,
  hasDisability: "yes" | "no" | "prefer_not_to_say" | null,
) {
  const combined = [...personNoteLines(isVeteran, hasDisability), notes].filter(Boolean).join("\n\n");
  return combined || null;
}

function received(): ActionResult {
  return { ok: true, id: "received", checkoutUrl: null };
}

async function publishVisit(row: Parameters<typeof noticeFromBooking>[0], detail: string) {
  const google = await syncVisit(noticeFromBooking(row));
  const supabase = getSupabaseAdmin();
  if (supabase) await saveGoogleEvent(supabase, row.id, google);
  const sentence = googlePublicSentence(google);
  return sentence ? `${detail} ${sentence}` : detail;
}

async function membershipCheckout(input: {
  membershipId: string | null;
  planId: string;
  email: string;
  name: string;
  amountCents: number;
  consent: boolean;
  detail: string;
}) {
  if (!input.membershipId || !input.consent) return { detail: input.detail, checkoutUrl: null as string | null };
  const checkout = await startCheckout({
    kind: "membership",
    referenceId: input.membershipId,
    amountCents: input.amountCents,
    description: input.name,
    customerEmail: input.email,
    customerName: input.name,
    planId: input.planId,
    consent: true,
  });
  if (checkout.mode === "stripe") {
    return {
      detail: `${input.detail} The next screen is Stripe, where the monthly plan is billed.`,
      checkoutUrl: checkout.url,
    };
  }
  return { detail: `${input.detail} Card billing is not connected, so you have not been charged.`, checkoutUrl: null };
}

function refreshDesk() {
  revalidatePath("/admin");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/memberships");
}

async function insertRow(
  table: "bookings" | "membership_signups" | "event_inquiries" | "community_referrals" | "vendor_intakes",
  row: Record<string, unknown>,
): Promise<ActionResult> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { ok: false, code: "not_configured", error: NOT_CONFIGURED_MESSAGE };

  const saved = await insertTableRow(supabase, table, row);
  if (!saved.ok) {
    return {
      ok: false,
      code: "insert_failed",
      error: `We could not save this request. Try again in a minute, or call ${site.phone}.`,
    };
  }
  return { ok: true, id: saved.id, checkoutUrl: null };
}

function refusalFields(field: "" | "date" | "time" | "email", message: string, booking: boolean): FieldErrors {
  if (field === "time") return booking ? { requestedTime: message } : { firstVisitTime: message };
  if (field === "email") return booking ? { clientEmail: message } : { email: message };
  if (field === "date") return booking ? { requestedDate: message } : { firstVisitDate: message };
  return {};
}

async function refuseOpenSlot(date: string, time: string, blocks: { startsOn: string; endsOn: string; kind: "blackout" | "available" }[]) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const desk = await loadDesk(supabase);
  if (!desk.readable) return null;
  const message = scheduleRefusal({
    date,
    time,
    today: newYorkToday(),
    blocks: desk.blocks.length ? desk.blocks : blocks,
    holds: desk.holds,
  });
  return message;
}

export async function submitBooking(raw: unknown): Promise<ActionResult> {
  const catalog = await getPublicCatalog();
  const parsed = validateBooking(raw, {
    feeIds: catalog.feeChoices.map((item) => item.id),
    blocks: catalog.blocks,
  });
  if (!parsed.ok) {
    return {
      ok: false,
      code: "validation",
      error: "Check the highlighted fields.",
      fieldErrors: parsed.fieldErrors,
    };
  }
  if (parsed.value.companyWebsite) return received();

  const choice = catalog.feeChoices.find((item) => item.id === parsed.value.feePlan);
  const plan = choice ?? findFeePlan(parsed.value.feePlan);
  const membershipPlan = catalog.plans.find((item) => item.id === parsed.value.feePlan) ?? null;
  const selfPayMembership = Boolean(membershipPlan) && !parsed.value.bookingOnBehalf;
  let paymentMethod: "pending_card" | "invoice" | "voucher" | "membership" = parsed.value.paymentMethod;
  let status = paymentMethod === "pending_card" ? "pending_payment" : "requested";
  let membershipId: string | null = null;
  let detail = "It is saved as a request with payment still pending. Mike confirms the time before anyone is charged.";
  let prepared: Awaited<ReturnType<typeof prepareMembershipVisit>> | null = null;

  if (selfPayMembership && membershipPlan) {
    prepared = await prepareMembershipVisit({
      email: parsed.value.clientEmail,
      tier: {
        id: membershipPlan.id,
        name: membershipPlan.name,
        cuts: membershipPlan.cuts,
        priceCents: membershipPlan.priceCents,
      },
      today: newYorkToday(),
      date: parsed.value.requestedDate,
      time: parsed.value.requestedTime,
      blocks: catalog.blocks,
    });
    if (!prepared.ok) {
      return {
        ok: false,
        code: prepared.code,
        error: prepared.error,
        fieldErrors: refusalFields(prepared.field, prepared.error, true),
      };
    }
    paymentMethod = "membership";
    status = "requested";
    membershipId = prepared.membershipId;
    detail = prepared.detail;
  } else {
    const message = await refuseOpenSlot(parsed.value.requestedDate, parsed.value.requestedTime, catalog.blocks);
    if (message) {
      return {
        ok: false,
        code: "validation",
        error: message,
        fieldErrors: refusalFields(/time|overlap/i.test(message) ? "time" : "date", message, true),
      };
    }
  }

  const bookingRow = {
    client_name: parsed.value.clientName,
    client_phone: parsed.value.clientPhone || null,
    client_email: parsed.value.clientEmail || null,
    requested_date: parsed.value.requestedDate,
    requested_time: parsed.value.requestedTime,
    service_address: formatAddress(parsed.value),
    demographic_category: parsed.value.demographicCategory,
    fee_plan: plan?.label ?? parsed.value.feePlan,
    fee_cents: plan?.cents ?? null,
    status,
    eligibility_confirmed: true,
    eligibility_basis: eligibilityAttestation,
    booking_on_behalf: parsed.value.bookingOnBehalf,
    referrer_name: parsed.value.bookingOnBehalf ? parsed.value.referrerName : null,
    referrer_organization: parsed.value.bookingOnBehalf ? parsed.value.referrerOrganization || null : null,
    referrer_role: parsed.value.bookingOnBehalf ? parsed.value.referrerRole : null,
    referrer_contact: parsed.value.bookingOnBehalf ? parsed.value.referrerContact : null,
    payment_method: paymentMethod,
    notes: withPersonNotes(parsed.value.notes, parsed.value.isVeteran, parsed.value.hasDisability),
    dispatched_from: DISPATCH_FROM,
    barber_name: site.barber,
    ...dispatchRecord(parsed.value.qualifyingReason, parsed.value.serviceAddressType),
  };
  const supabase = getSupabaseAdmin();
  let createdMembershipId: string | null = null;
  if (prepared?.ok && prepared.action === "create" && membershipPlan && supabase) {
    const membership = await insertRow("membership_signups", {
      full_name: parsed.value.clientName,
      email: parsed.value.clientEmail,
      phone: parsed.value.clientPhone,
      service_address: formatAddress(parsed.value),
      tier_id: membershipPlan.id,
      tier_name: membershipPlan.name,
      price_cents: membershipPlan.priceCents,
      household_notes: ["Opened from a home-visit request.", parsed.value.notes].filter(Boolean).join("\n\n"),
      status: "pending_payment",
      eligibility_confirmed: true,
      eligibility_basis: eligibilityAttestation,
      demographic_category: parsed.value.demographicCategory,
      service_location: "home",
      qualifying_reason: parsed.value.qualifyingReason,
      service_address_type: parsed.value.serviceAddressType,
      visits_per_month: prepared.allowed,
      ...addressColumns(parsed.value),
      is_veteran: parsed.value.isVeteran,
      has_disability: parsed.value.hasDisability,
      ...(parsed.value.billingConsent ? { billing_consent_at: new Date().toISOString(), billing_terms_version: TERMS_VERSION } : {}),
    });
    if (!membership.ok) return membership;
    createdMembershipId = membership.id;
    membershipId = membership.id;
  }

  const stored = await insertRow("bookings", {
    ...bookingRow,
    ...(membershipId ? { membership_id: membershipId } : {}),
    ...addressColumns(parsed.value),
    is_veteran: parsed.value.isVeteran,
    has_disability: parsed.value.hasDisability,
  });
  if (!stored.ok) {
    if (createdMembershipId && supabase) await deleteRow(supabase, "membership_signups", createdMembershipId);
    return stored;
  }
  detail = await publishVisit({ ...bookingRow, id: stored.id, membership_id: membershipId }, detail);
  refreshDesk();

  if (prepared?.action === "create" && membershipPlan && parsed.value.billingConsent) {
    const billed = await membershipCheckout({
      membershipId,
      planId: membershipPlan.id,
      email: parsed.value.clientEmail,
      name: parsed.value.clientName,
      amountCents: membershipPlan.priceCents,
      consent: true,
      detail,
    });
    return { ...stored, detail: billed.detail, checkoutUrl: billed.checkoutUrl };
  }

  if (paymentMethod !== "pending_card") return { ...stored, detail };

  // Save a card now (nothing charged); the desk charges the confirmed total after the visit.
  try {
    const setup = await startCardSetup({
      id: stored.id,
      client_name: parsed.value.clientName,
      client_email: parsed.value.clientEmail,
      client_phone: parsed.value.clientPhone,
    });
    if (setup.customerId && supabase) await supabase.from("bookings").update({ stripe_customer_id: setup.customerId }).eq("id", stored.id);
    if (setup.url) return { ...stored, checkoutUrl: setup.url, detail: `${detail} The next screen is Stripe, where you save a card. It is not charged until after the visit.` };
  } catch (error) {
    console.error("Card setup failed", error instanceof Error ? error.message : error);
  }
  return { ...stored, detail };
}

export async function submitMembership(raw: unknown): Promise<ActionResult> {
  const catalog = await getPublicCatalog();
  const parsed = validateMembership(raw, { tierIds: catalog.plans.map((plan) => plan.id), blocks: catalog.blocks });
  if (!parsed.ok) {
    return {
      ok: false,
      code: "validation",
      error: "Check the highlighted fields.",
      fieldErrors: parsed.fieldErrors,
    };
  }
  if (parsed.value.companyWebsite) return received();

  const published = catalog.plans.find((plan) => plan.id === parsed.value.tierId);
  const fallbackTier = findMembership(parsed.value.tierId);
  const tier = published
    ? { id: published.id, name: published.name, priceMonthlyCents: published.priceCents, cuts: published.cuts }
    : fallbackTier
      ? { ...fallbackTier, cuts: fallbackTier.cuts }
      : null;
  if (!tier) {
    return { ok: false, code: "validation", error: "Choose a membership.", fieldErrors: { tierId: "Choose a membership." } };
  }

  const prepared = await prepareMembershipVisit({
    email: parsed.value.email,
    tier: { id: tier.id, name: tier.name, cuts: tier.cuts, priceCents: tier.priceMonthlyCents },
    today: newYorkToday(),
    date: parsed.value.firstVisitDate,
    time: parsed.value.firstVisitTime,
    blocks: catalog.blocks,
  });
  if (!prepared.ok) {
    return {
      ok: false,
      code: prepared.code,
      error: prepared.error,
      fieldErrors: refusalFields(prepared.field, prepared.error, false),
    };
  }

  const locationLine = "Service location: In my home";
  const householdNotes = [
    locationLine,
    ...personNoteLines(parsed.value.isVeteran, parsed.value.hasDisability),
    parsed.value.householdNotes,
  ]
    .filter(Boolean)
    .join("\n\n");
  const shared = {
    full_name: parsed.value.fullName,
    email: parsed.value.email,
    phone: parsed.value.phone,
    service_address: formatAddress(parsed.value),
    tier_id: tier.id,
    tier_name: tier.name,
    price_cents: tier.priceMonthlyCents,
    household_notes: householdNotes,
    status: "pending_payment",
    eligibility_confirmed: true,
    eligibility_basis: eligibilityAttestation,
    billing_consent_at: new Date().toISOString(),
    billing_terms_version: TERMS_VERSION,
    qualifying_reason: parsed.value.qualifyingReason,
    service_address_type: parsed.value.serviceAddressType,
  };
  const supabase = getSupabaseAdmin();
  let membershipId = prepared.membershipId;
  let createdMembershipId: string | null = null;
  if (prepared.action !== "use") {
    const saved = await insertRow("membership_signups", {
      ...shared,
      demographic_category: demographicForReason(parsed.value.qualifyingReason),
      service_location: "home",
      visits_per_month: prepared.allowed,
      ...addressColumns(parsed.value),
      is_veteran: parsed.value.isVeteran,
      has_disability: parsed.value.hasDisability,
    });
    const stored = saved.ok
      ? saved
      : await insertRow("membership_signups", {
          ...shared,
          demographic_category: "prefer_not_to_say",
          service_location: "home",
          visits_per_month: prepared.allowed,
        });
    if (!stored.ok) return stored;
    membershipId = stored.id;
    createdMembershipId = stored.id;
  }

  const visit = await insertRow("bookings", {
    client_name: parsed.value.fullName,
    client_phone: parsed.value.phone,
    client_email: parsed.value.email,
    requested_date: parsed.value.firstVisitDate,
    requested_time: parsed.value.firstVisitTime,
    service_address: formatAddress(parsed.value),
    demographic_category: demographicForReason(parsed.value.qualifyingReason),
    fee_plan: tier.name,
    fee_cents: tier.priceMonthlyCents,
    status: "requested",
    eligibility_confirmed: true,
    eligibility_basis: eligibilityAttestation,
    booking_on_behalf: false,
    payment_method: "membership",
    notes: withPersonNotes("First visit for the care plan.", parsed.value.isVeteran, parsed.value.hasDisability),
    dispatched_from: DISPATCH_FROM,
    barber_name: site.barber,
    ...dispatchRecord(parsed.value.qualifyingReason, parsed.value.serviceAddressType),
    ...(membershipId ? { membership_id: membershipId } : {}),
    ...addressColumns(parsed.value),
    is_veteran: parsed.value.isVeteran,
    has_disability: parsed.value.hasDisability,
  });
  if (!visit.ok) {
    if (createdMembershipId && supabase) await deleteRow(supabase, "membership_signups", createdMembershipId);
    return visit;
  }

  let detail = prepared.detail;
  detail = await publishVisit({
    id: visit.id,
    client_name: parsed.value.fullName,
    client_phone: parsed.value.phone,
    client_email: parsed.value.email,
    requested_date: parsed.value.firstVisitDate,
    requested_time: parsed.value.firstVisitTime,
    service_address: formatAddress(parsed.value),
    fee_plan: tier.name,
    status: "requested",
    payment_method: "membership",
    membership_id: membershipId,
  }, detail);
  refreshDesk();
  if (prepared.action === "use") return { ok: true, id: visit.id, checkoutUrl: null, detail };

  const billed = await membershipCheckout({
    membershipId,
    planId: tier.id,
    email: parsed.value.email,
    name: parsed.value.fullName,
    amountCents: tier.priceMonthlyCents,
    consent: parsed.value.billingConsent,
    detail,
  });
  return { ok: true, id: visit.id, checkoutUrl: billed.checkoutUrl, detail: billed.detail };
}

export async function submitEvent(raw: unknown): Promise<ActionResult> {
  const eventCatalog = await getPublicCatalog();
  const parsed = validateEvent(raw, { blocks: eventCatalog.blocks });
  if (!parsed.ok) {
    return {
      ok: false,
      code: "validation",
      error: "Check the highlighted fields.",
      fieldErrors: parsed.fieldErrors,
    };
  }
  if (parsed.value.companyWebsite) return received();

  const kind = findRequestKind(parsed.value.eventType);
  if (!kind) {
    return { ok: false, code: "validation", error: "Choose what you are looking for.", fieldErrors: { requestType: "Choose what you are looking for." } };
  }
  const detail = kind.details.find((item) => item.id === parsed.value.detail);

  const arrangement = parsed.value.slotArrangement === "concurrent" ? "at the same time" : "back-to-back";
  const services = eventServiceLines(parsed.value);
  const notes = [
    detail ? `Detail: ${detail.label}` : "",
    services ? services.text : `Slots requested: ${parsed.value.slotCount}`,
    services ? "" : `Slot arrangement: ${arrangement}`,
    parsed.value.notes,
  ]
    .filter(Boolean)
    .join("\n\n");

  const eventRow = {
    contact_name: parsed.value.contactName,
    organization: parsed.value.organization,
    email: parsed.value.email,
    phone: parsed.value.phone,
    package_id: kind.id,
    package_name: kind.label,
    starting_price_cents: services?.cents || null,
    event_date: parsed.value.eventDate,
    event_location: formatAddress(parsed.value),
    location_type: parsed.value.locationType,
    guest_count: parsed.value.guestCount,
    notes,
    compliance_acknowledged: true,
    eligibility_confirmed: false,
    status: "requested",
  };
  const first = await insertRow("event_inquiries", { ...eventRow, ...addressColumns(parsed.value) });
  const saved = first.ok ? first : await insertRow("event_inquiries", eventRow);
  if (saved.ok && eventKindIds.has(kind.id)) after(() => autoOffer(saved.id));
  return saved;
}

// Texts a new event to staff who turned on automatic offers. Never blocks or fails the form.
async function autoOffer(id: string) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;
  const result = await offerRequestToStaff(supabase, id, { auto: true }).catch((error) => ({ message: error instanceof Error ? error.message : String(error) }));
  console.info("Auto staff offer", id, result.message);
}

export async function submitReferral(raw: unknown): Promise<ActionResult> {
  const referralCatalog = await getPublicCatalog();
  const parsed = validateReferral(raw, { blocks: referralCatalog.blocks });
  if (!parsed.ok) {
    return {
      ok: false,
      code: "validation",
      error: "Check the highlighted fields.",
      fieldErrors: parsed.fieldErrors,
    };
  }
  if (parsed.value.companyWebsite) return received();

  const referralRow = {
    program: parsed.value.program,
    request_type: parsed.value.requestType,
    contact_name: parsed.value.contactName,
    organization: parsed.value.organization || null,
    email: parsed.value.email || null,
    phone: parsed.value.phone || null,
    site_name: parsed.value.siteName || null,
    site_address: formatAddress(parsed.value),
    preferred_date: parsed.value.preferredDate || null,
    headcount: parsed.value.headcount || null,
    message: parsed.value.message,
    status: "requested",
  };
  const saved = await insertRow("community_referrals", { ...referralRow, ...addressColumns(parsed.value) });
  return saved.ok ? saved : insertRow("community_referrals", referralRow);
}

export async function submitVendor(raw: unknown): Promise<ActionResult> {
  const parsed = validateVendor(raw);
  if (!parsed.ok) {
    return {
      ok: false,
      code: "validation",
      error: "Check the highlighted fields.",
      fieldErrors: parsed.fieldErrors,
    };
  }
  if (parsed.value.companyWebsite) return received();

  return insertRow("vendor_intakes", {
    organization: parsed.value.organization,
    contact_name: parsed.value.contactName,
    title: parsed.value.title,
    email: parsed.value.email,
    phone: parsed.value.phone,
    organization_type: parsed.value.organizationType,
    counties: parsed.value.counties,
    populations: parsed.value.populations || null,
    needs_coi: parsed.value.needsCoi,
    needs_w9: parsed.value.needsW9,
    message: parsed.value.message,
    status: "received",
  });
}
