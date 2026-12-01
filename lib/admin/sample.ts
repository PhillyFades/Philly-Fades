import { gallery } from "@/content/gallery";
import { pastEvents } from "@/content/events";
import { memberships } from "@/content/pricing";
import { eligibilityAttestation, site } from "@/content/site";
import { copyFallbacks } from "@/lib/cms";
import { newYorkToday } from "@/lib/admin/dates";
import { missingColumnName } from "@/lib/rows";
import { revalidatePath, updateTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";

const dispatch = `${site.dispatchShop}, ${site.dispatchAddress}`;
const basis = eligibilityAttestation;

export const SAMPLE_BOOKING_IDS = [
  "b1000000-0000-4000-8000-000000000001",
  "b1000000-0000-4000-8000-000000000002",
  "b1000000-0000-4000-8000-000000000003",
  "b1000000-0000-4000-8000-000000000004",
  "b1000000-0000-4000-8000-000000000005",
  "b1000000-0000-4000-8000-000000000006",
  "b1000000-0000-4000-8000-000000000007",
] as const;

export const SAMPLE_MEMBERSHIP_IDS = [
  "m1000000-0000-4000-8000-000000000001",
  "m1000000-0000-4000-8000-000000000002",
  "m1000000-0000-4000-8000-000000000003",
] as const;

export const SAMPLE_REQUEST_IDS = [
  "e1000000-0000-4000-8000-000000000001",
  "e1000000-0000-4000-8000-000000000002",
  "e1000000-0000-4000-8000-000000000003",
] as const;

export const SAMPLE_SLOT_IDS = [
  "s1000000-0000-4000-8000-000000000001",
  "s1000000-0000-4000-8000-000000000002",
] as const;

export const SAMPLE_BLOCK_ID = "a1000000-0000-4000-8000-000000000001";
const SAMPLE_FLAG = "admin.samples";

function shift(days: number, today = newYorkToday()) {
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function stamped(days: number) {
  return `${shift(days)}T17:00:00.000Z`;
}

function address(line1: string, city: string, zip: string, line2?: string) {
  const street = line2 ? `${line1}, ${line2}` : line1;
  return {
    service_address: `${street}, ${city}, PA ${zip}`,
    address_line1: line1,
    address_line2: line2 ?? null,
    city,
    state: "PA",
    zip,
  };
}

export function sampleBookings() {
  const home = address("410 Sample Street", "Philadelphia", "19121", "Apt 2");
  const west = address("88 Sample Avenue", "Philadelphia", "19130");
  const memberHome = address("50 Sample Road", "Wynnewood", "19096");
  const chester = address("7 Sample Lane", "West Chester", "19380");
  const south = address("15 Sample Place", "Philadelphia", "19145");
  const done = address("3 Sample Way", "Ardmore", "19003");
  return [
    {
      id: SAMPLE_BOOKING_IDS[0],
      created_at: stamped(0),
      client_name: "Sample new request",
      client_phone: "215-555-0101",
      client_email: "new.request@example.com",
      requested_date: shift(3),
      requested_time: "15:00",
      ...home,
      service_county: "Philadelphia",
      demographic_category: "senior_homebound",
      fee_plan: "The Rotation · $275/mo",
      fee_cents: 27500,
      status: "new",
      eligibility_confirmed: true,
      eligibility_basis: basis,
      booking_on_behalf: true,
      referrer_name: "Sample coordinator",
      referrer_organization: "Sample senior building",
      referrer_role: "case_manager",
      referrer_contact: "coordinator@example.com",
      payment_method: "invoice",
      notes: "Sample record. Call from the lobby. Safe to delete.",
      internal_notes: "Sample. Bring the spare cape.",
      dispatched_from: dispatch,
      barber_name: site.barber,
      scheduled_date: null,
      scheduled_time: null,
      is_veteran: false,
      has_disability: "prefer_not_to_say",
    },
    {
      id: SAMPLE_BOOKING_IDS[1],
      created_at: stamped(-1),
      client_name: "Sample payment pending",
      client_phone: "215-555-0102",
      client_email: "pending.visit@example.com",
      requested_date: shift(5),
      requested_time: "14:00",
      ...west,
      service_county: "Philadelphia",
      demographic_category: "general",
      fee_plan: "Single house call",
      fee_cents: null,
      status: "pending_payment",
      eligibility_confirmed: true,
      eligibility_basis: basis,
      booking_on_behalf: false,
      referrer_name: null,
      referrer_organization: null,
      referrer_role: null,
      referrer_contact: null,
      payment_method: "pending_card",
      notes: "Sample record. Safe to delete.",
      internal_notes: "",
      dispatched_from: dispatch,
      barber_name: site.barber,
      scheduled_date: null,
      scheduled_time: null,
      is_veteran: null,
      has_disability: null,
    },
    {
      id: SAMPLE_BOOKING_IDS[2],
      created_at: stamped(-2),
      client_name: "Sample active member",
      client_phone: "610-555-0112",
      client_email: "active.member@example.com",
      requested_date: shift(2),
      requested_time: "13:00",
      ...memberHome,
      service_county: "Montgomery",
      demographic_category: "general",
      fee_plan: "The Lineup · $150/mo",
      fee_cents: 15000,
      status: "confirmed",
      eligibility_confirmed: true,
      eligibility_basis: basis,
      booking_on_behalf: false,
      referrer_name: null,
      referrer_organization: null,
      referrer_role: null,
      referrer_contact: null,
      payment_method: "membership",
      notes: "Sample record. This visit is on The Lineup.",
      internal_notes: "Sample. Counts as the monthly visit.",
      membership_id: SAMPLE_MEMBERSHIP_IDS[1],
      dispatched_from: dispatch,
      barber_name: site.barber,
      scheduled_date: shift(2),
      scheduled_time: "13:00",
      is_veteran: true,
      has_disability: "no",
    },
    {
      id: SAMPLE_BOOKING_IDS[3],
      created_at: stamped(-3),
      client_name: "Sample pending member",
      client_phone: "215-555-0111",
      client_email: "pending.member@example.com",
      requested_date: shift(1),
      requested_time: "10:00",
      ...home,
      service_county: "Philadelphia",
      demographic_category: "senior_homebound",
      fee_plan: "The Rotation · $275/mo",
      fee_cents: 27500,
      status: "scheduled",
      eligibility_confirmed: true,
      eligibility_basis: basis,
      booking_on_behalf: false,
      referrer_name: null,
      referrer_organization: null,
      referrer_role: null,
      referrer_contact: null,
      payment_method: "membership",
      notes: "Sample record. First visit for the pending membership.",
      internal_notes: "Sample. On the calendar for The Rotation.",
      membership_id: SAMPLE_MEMBERSHIP_IDS[0],
      dispatched_from: dispatch,
      barber_name: site.barber,
      scheduled_date: shift(1),
      scheduled_time: "10:00",
      is_veteran: false,
      has_disability: "no",
    },
    {
      id: SAMPLE_BOOKING_IDS[4],
      created_at: stamped(-4),
      client_name: "Sample dispatched visit",
      client_phone: "610-555-0105",
      client_email: "dispatched.visit@example.com",
      requested_date: shift(4),
      requested_time: "09:30",
      ...chester,
      service_county: "Chester",
      demographic_category: "general",
      fee_plan: "Single house call",
      fee_cents: null,
      status: "dispatched",
      eligibility_confirmed: true,
      eligibility_basis: basis,
      booking_on_behalf: false,
      referrer_name: null,
      referrer_organization: null,
      referrer_role: null,
      referrer_contact: null,
      payment_method: "invoice",
      notes: "Sample record. Safe to delete.",
      internal_notes: "Sample. Leaving from the shop.",
      dispatched_from: dispatch,
      barber_name: site.barber,
      scheduled_date: shift(4),
      scheduled_time: "09:30",
      is_veteran: null,
      has_disability: "prefer_not_to_say",
    },
    {
      id: SAMPLE_BOOKING_IDS[5],
      created_at: stamped(-5),
      client_name: "Sample completed visit",
      client_phone: "215-555-0106",
      client_email: "completed.visit@example.com",
      requested_date: shift(-3),
      requested_time: "15:00",
      ...done,
      service_county: "Montgomery",
      demographic_category: "youth",
      fee_plan: "The Lineup · $150/mo",
      fee_cents: 15000,
      status: "completed",
      eligibility_confirmed: true,
      eligibility_basis: basis,
      booking_on_behalf: true,
      referrer_name: "Sample parent",
      referrer_organization: null,
      referrer_role: "family_caregiver",
      referrer_contact: "parent@example.com",
      payment_method: "sponsor",
      notes: "Sample record. Visit already happened.",
      internal_notes: "Sample. Closed out.",
      dispatched_from: dispatch,
      barber_name: site.barber,
      scheduled_date: shift(-3),
      scheduled_time: "15:00",
      is_veteran: false,
      has_disability: "no",
    },
    {
      id: SAMPLE_BOOKING_IDS[6],
      created_at: stamped(-6),
      client_name: "Sample cancelled visit",
      client_phone: null,
      client_email: "cancelled.visit@example.com",
      requested_date: shift(-1),
      requested_time: "16:00",
      ...south,
      service_county: "Philadelphia",
      demographic_category: "unhoused",
      fee_plan: "Single house call",
      fee_cents: null,
      status: "cancelled",
      eligibility_confirmed: true,
      eligibility_basis: basis,
      booking_on_behalf: false,
      referrer_name: null,
      referrer_organization: null,
      referrer_role: null,
      referrer_contact: null,
      payment_method: "voucher",
      notes: "Sample record. Caller cancelled.",
      internal_notes: "Sample. Off the route.",
      dispatched_from: dispatch,
      barber_name: site.barber,
      scheduled_date: null,
      scheduled_time: null,
      is_veteran: null,
      has_disability: null,
    },
  ].map((row) => ({ membership_id: null as string | null, ...row }));
}

export function sampleMemberships() {
  return [
    {
      id: SAMPLE_MEMBERSHIP_IDS[0],
      created_at: stamped(0),
      full_name: "Sample pending member",
      email: "pending.member@example.com",
      phone: "215-555-0111",
      service_address: "410 Sample Street, Apt 2, Philadelphia, PA 19121",
      address_line1: "410 Sample Street",
      address_line2: "Apt 2",
      city: "Philadelphia",
      state: "PA",
      zip: "19121",
      service_county: "Philadelphia",
      tier_id: "the-rotation",
      tier_name: "The Rotation",
      price_cents: 27500,
      demographic_category: "senior_homebound",
      status: "pending",
      visits_per_month: 2,
      household_notes: "Sample record. In the home. Safe to delete.",
      admin_notes: "Sample. The first visit is on the calendar.",
      eligibility_confirmed: true,
      eligibility_basis: basis,
      service_location: "home",
      is_veteran: false,
      has_disability: "no",
    },
    {
      id: SAMPLE_MEMBERSHIP_IDS[1],
      created_at: stamped(-2),
      full_name: "Sample active member",
      email: "active.member@example.com",
      phone: "610-555-0112",
      service_address: "50 Sample Road, Wynnewood, PA 19096",
      address_line1: "50 Sample Road",
      address_line2: null,
      city: "Wynnewood",
      state: "PA",
      zip: "19096",
      service_county: "Montgomery",
      tier_id: "the-lineup",
      tier_name: "The Lineup",
      price_cents: 15000,
      demographic_category: "general",
      status: "active",
      visits_per_month: 1,
      household_notes: "Sample record. The December visit is on the calendar.",
      admin_notes: "Sample. Active plan. One visit this month.",
      eligibility_confirmed: true,
      eligibility_basis: basis,
      service_location: "home",
      is_veteran: true,
      has_disability: null,
    },
    {
      id: SAMPLE_MEMBERSHIP_IDS[2],
      created_at: stamped(-4),
      full_name: "Sample paused member",
      email: "paused.member@example.com",
      phone: "484-555-0113",
      service_address: "9 Sample Lane, West Chester, PA 19380",
      address_line1: "9 Sample Lane",
      address_line2: null,
      city: "West Chester",
      state: "PA",
      zip: "19380",
      service_county: "Chester",
      tier_id: "the-residence",
      tier_name: "The Residence",
      price_cents: 45000,
      demographic_category: "prefer_not_to_say",
      status: "paused",
      visits_per_month: 4,
      household_notes: "Sample record. Pause until January.",
      admin_notes: "Sample. Paused at their request. No visit until it is active.",
      eligibility_confirmed: true,
      eligibility_basis: basis,
      service_location: "home",
      is_veteran: null,
      has_disability: "prefer_not_to_say",
    },
  ];
}

export function sampleRequests() {
  return [
    {
      id: SAMPLE_REQUEST_IDS[0],
      created_at: stamped(0),
      contact_name: "Sample organizer",
      organization: "Sample community day",
      email: "events@example.com",
      phone: "215-555-0121",
      package_id: "community-popup",
      package_name: "Community pop-up",
      starting_price_cents: null,
      event_date: shift(3),
      event_location: "3701 Brown St, Philadelphia, PA 19130",
      address_line1: "3701 Brown St",
      address_line2: null,
      city: "Philadelphia",
      state: "PA",
      zip: "19130",
      location_type: "community_site",
      guest_count: 24,
      notes: "Sample record. One 4-hour slot to start.",
      compliance_acknowledged: true,
      eligibility_confirmed: false,
      status: "scheduled",
      quote_cents: 80000,
      admin_notes: "Sample. Quote sent. Hold the morning.",
      slots: [{ id: SAMPLE_SLOT_IDS[0], slot_date: shift(3), start_time: "10:00", end_time: "14:00" }],
    },
    {
      id: SAMPLE_REQUEST_IDS[1],
      created_at: stamped(-2),
      contact_name: "Sample school contact",
      organization: "Sample youth night",
      email: "school@example.com",
      phone: "215-555-0122",
      package_id: "school-youth",
      package_name: "School or youth program",
      starting_price_cents: null,
      event_date: shift(8),
      event_location: "Sample rec center, Philadelphia, PA",
      address_line1: "500 Sample Boulevard",
      address_line2: null,
      city: "Philadelphia",
      state: "PA",
      zip: "19121",
      location_type: "institution",
      guest_count: 12,
      notes: "Sample record. After school. No slot held yet.",
      compliance_acknowledged: true,
      eligibility_confirmed: false,
      status: "reviewing",
      quote_cents: null,
      admin_notes: "Sample. Waiting on the room.",
      slots: [],
    },
    {
      id: SAMPLE_REQUEST_IDS[2],
      created_at: stamped(-1),
      contact_name: "Sample office contact",
      organization: "Sample workplace visit",
      email: "office@example.com",
      phone: "215-555-0123",
      package_id: "corporate",
      package_name: "Corporate or workplace",
      starting_price_cents: null,
      event_date: shift(6),
      event_location: "Sample warehouse, Chester, PA",
      address_line1: "40 Sample Drive",
      address_line2: null,
      city: "Chester",
      state: "PA",
      zip: "19013",
      location_type: "institution",
      guest_count: 18,
      notes: "Sample record. Staff day.",
      compliance_acknowledged: true,
      eligibility_confirmed: false,
      status: "confirmed",
      quote_cents: 120000,
      admin_notes: "Sample. Date held.",
      slots: [{ id: SAMPLE_SLOT_IDS[1], slot_date: shift(6), start_time: "12:00", end_time: "16:00" }],
    },
  ];
}

export function sampleBlocks() {
  return [
    {
      id: SAMPLE_BLOCK_ID,
      starts_on: shift(7),
      ends_on: shift(7),
      kind: "blackout" as const,
      note: "Sample blackout. The calendar and the booking form both close this day.",
    },
  ];
}

function samplePlans() {
  return memberships.map((tier, index) => ({
    id: tier.id,
    name: tier.name,
    price_cents: tier.priceMonthlyCents,
    cadence: "monthly",
    cuts: tier.cuts,
    summary: tier.summary,
    features: [...tier.perks],
    active: true,
    sort_order: index,
    featured: Boolean(tier.featured),
    stripe_price_id: "",
  }));
}

function sampleSiteEvents() {
  return pastEvents.map((item, index) => ({
    id: `e2000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    title: item.title,
    event_date: item.when,
    location: index === 1 ? "Triangle Village, 3701 Brown St, Philadelphia" : "",
    description: item.detail,
    instagram_url: item.url,
    image_url: "",
    kind: "past",
    published: true,
    sort_order: index,
  }));
}

function sampleGalleryRows() {
  return gallery.map((photo, index) => ({
    id: `a2000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    image_url: photo.src,
    alt: photo.alt,
    instagram_url: "",
    width: photo.width,
    height: photo.height,
    published: true,
    sort_order: index,
  }));
}

function sampleSettings() {
  return {
    id: 1,
    phone: "",
    email: "",
    instagram_url: site.instagramUrl,
    instagram_handle: site.instagramHandle,
    in_shop_url: site.inShopUrl,
    in_shop_label: site.inShopLabel,
    house_call_fee_cents: null,
    stripe_house_call_price_id: "",
  };
}

async function insertFlexible(supabase: SupabaseClient, table: string, rows: Record<string, unknown>[], onConflict = "id") {
  for (const row of rows) {
    const current = { ...row };
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const { error } = await supabase.from(table).upsert(current, { onConflict, ignoreDuplicates: true });
      if (!error) break;
      const column = missingColumnName(error.message);
      if (column && column in current) {
        delete current[column];
        continue;
      }
      console.error(`sample ${table}`, error.message);
      break;
    }
  }
}

async function isEmpty(supabase: SupabaseClient, table: string) {
  const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true });
  if (error) return null;
  return (count ?? 0) === 0;
}

let seeding: Promise<void> | null = null;

export function ensureSampleDesk(supabase: SupabaseClient) {
  seeding ??= seedDesk(supabase).finally(() => {
    seeding = null;
  });
  return seeding;
}

async function seedDesk(supabase: SupabaseClient) {
  const { data: flag, error: flagError } = await supabase.from("site_copy").select("value").eq("key", SAMPLE_FLAG).maybeSingle();
  if (!flagError && (flag?.value === "loaded" || flag?.value === "cleared")) return;

  const bookingsEmpty = await isEmpty(supabase, "bookings");
  if (bookingsEmpty !== true) return;
  await insertFlexible(supabase, "bookings", sampleBookings());

  if (await isEmpty(supabase, "membership_signups")) await insertFlexible(supabase, "membership_signups", sampleMemberships());

  if (await isEmpty(supabase, "event_inquiries")) {
    const requests = sampleRequests();
    await insertFlexible(
      supabase,
      "event_inquiries",
      requests.map(({ slots: _slots, ...row }) => row),
    );
    await insertFlexible(
      supabase,
      "request_slots",
      requests.flatMap((row) => row.slots.map((slot) => ({ ...slot, inquiry_id: row.id }))),
    );
  }

  const refreshPublic =
    (await isEmpty(supabase, "availability_blocks")) ||
    (await isEmpty(supabase, "membership_plans")) ||
    (await isEmpty(supabase, "site_events")) ||
    (await isEmpty(supabase, "gallery_items")) ||
    (await isEmpty(supabase, "site_settings")) ||
    (await isEmpty(supabase, "site_copy"));
  if (await isEmpty(supabase, "availability_blocks")) await insertFlexible(supabase, "availability_blocks", sampleBlocks());
  if (await isEmpty(supabase, "membership_plans")) await insertFlexible(supabase, "membership_plans", samplePlans());
  if (await isEmpty(supabase, "site_events")) await insertFlexible(supabase, "site_events", sampleSiteEvents());
  if (await isEmpty(supabase, "gallery_items")) await insertFlexible(supabase, "gallery_items", sampleGalleryRows());
  if (await isEmpty(supabase, "site_settings")) await insertFlexible(supabase, "site_settings", [sampleSettings()]);
  if (await isEmpty(supabase, "site_copy")) {
    await insertFlexible(
      supabase,
      "site_copy",
      Object.entries(copyFallbacks).map(([key, value]) => ({ key, label: key, value })),
      "key",
    );
  }
  if (refreshPublic) {
    updateTag("cms");
    revalidatePath("/", "layout");
  }

  const { data: seeded } = await supabase.from("bookings").select("id").eq("id", SAMPLE_BOOKING_IDS[0]).maybeSingle();
  if (!seeded) return;
  const { error } = await supabase.from("site_copy").upsert({ key: SAMPLE_FLAG, label: "Sample records", value: "loaded" });
  if (error) console.error("sample flag", error.message);
}

export async function clearSampleRecords(supabase: SupabaseClient) {
  const bookings = await supabase.from("bookings").delete().in("id", [...SAMPLE_BOOKING_IDS]);
  if (bookings.error) return bookings.error.message;
  const rest = await Promise.all([
    supabase.from("membership_signups").delete().in("id", [...SAMPLE_MEMBERSHIP_IDS]),
    supabase.from("event_inquiries").delete().in("id", [...SAMPLE_REQUEST_IDS]),
    supabase.from("availability_blocks").delete().eq("id", SAMPLE_BLOCK_ID),
  ]);
  for (const result of rest) {
    if (result.error) console.error("sample remove", result.error.message);
  }
  const { error } = await supabase.from("site_copy").upsert({ key: SAMPLE_FLAG, label: "Sample records", value: "cleared" });
  if (error) console.error("sample flag", error.message);
  return null;
}

export function isSampleId(id: string) {
  return (
    SAMPLE_BOOKING_IDS.includes(id as (typeof SAMPLE_BOOKING_IDS)[number]) ||
    SAMPLE_MEMBERSHIP_IDS.includes(id as (typeof SAMPLE_MEMBERSHIP_IDS)[number]) ||
    SAMPLE_REQUEST_IDS.includes(id as (typeof SAMPLE_REQUEST_IDS)[number])
  );
}
