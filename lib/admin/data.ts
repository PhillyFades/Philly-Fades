import { createdInWeek, formatClock, formatRange, formatWhen, newYorkToday, relativeDay, weekBounds } from "@/lib/admin/dates";
import { entryKind, onCalendar, visitMoment } from "@/lib/schedule";
import { requireAdmin } from "@/lib/admin/guard";
import { adminPath } from "@/lib/admin/path";
import { requestText, visitReminder } from "@/lib/admin/reminder";
import { deskTodo, stillOpen, toConfirm } from "@/lib/admin/todo";
import {
  previewCopy,
  previewEvents,
  previewGallery,
  previewPlans,
  previewSettings,
} from "@/lib/admin/preview";
import { bookingKey, clientKey, clientRecords, dueForCut, memberKey, readClientKey } from "@/lib/admin/clients";
import { accountAddress, listClientAccounts, type ClientAccount } from "@/lib/accounts";
import { audience, type ContactRow } from "@/lib/contacts";
import type { StaffRow } from "@/lib/staff";
import { ensureSampleDesk, isSampleId, sampleBlocks, sampleBookings, sampleMemberships, sampleRequests } from "@/lib/admin/sample";

const setupMessage =
  "Admin tables are not available yet. Apply supabase/migrations/20261115220000_admin.sql in the Supabase SQL editor, then sign in again.";

export type BookingRow = ReturnType<typeof sampleBookings>[number] & {
  google_event_id?: string | null;
  google_event_url?: string | null;
  membership_id?: string | null;
  qualifying_reason?: string | null;
  service_address_type?: string | null;
  attested_at?: string | null;
  barber_license?: string | null;
  stripe_customer_id?: string | null;
  stripe_payment_method_id?: string | null;
  card_brand?: string | null;
  card_last4?: string | null;
  card_exp?: string | null;
  payment_status?: string | null;
  stripe_payment_intent_id?: string | null;
  amount_paid_cents?: number | null;
  paid_at?: string | null;
  payment_error?: string | null;
};
export type MembershipRow = ReturnType<typeof sampleMemberships>[number] & {
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
};
export type RequestRow = ReturnType<typeof sampleRequests>[number] & { offered_staff?: string[] | null };
export type BlockRow = ReturnType<typeof sampleBlocks>[number];
export type PlanRow = (typeof previewPlans)[number];
export type EventRow = (typeof previewEvents)[number];
export type GalleryRow = (typeof previewGallery)[number];
export type CopyRow = (typeof previewCopy)[number];
export type SettingsRow = typeof previewSettings;

type Loaded<T> = { rows: T; warning: string | null };

function warn(error: { message: string } | null) {
  if (!error) return null;
  return `${setupMessage} ${error.message}`;
}

async function db() {
  const session = await requireAdmin();
  if (!session.preview && session.supabase) await ensureSampleDesk(session.supabase);
  return session;
}

export async function loadDashboard(): Promise<{
  email: string;
  mustChangePassword: boolean;
  weekLabel: string;
  counts: { bookings: number; memberships: number; requests: number };
  missingIntake: number;
  todo: ReturnType<typeof deskTodo>;
  upcoming: { href: string; title: string; kind: string; day: string; when: string; status: string; address: string | null; phone: string | null; reminder: string | null; textLabel: string }[];
  sample: boolean;
  warning: string | null;
}> {
  const session = await db();
  const bounds = weekBounds();
  if (session.preview) {
    const bookings = sampleBookings().filter((row) => createdInWeek(row.created_at, bounds));
    const memberships = sampleMemberships().filter((row) => createdInWeek(row.created_at, bounds));
    const requests = sampleRequests().filter((row) => createdInWeek(row.created_at, bounds));
    return {
      email: session.email,
      mustChangePassword: session.mustChangePassword,
      weekLabel: formatRange(bounds.start, bounds.end),
      counts: { bookings: bookings.length, memberships: memberships.length, requests: requests.length },
      missingIntake: missingIntake(sampleBookings()),
      todo: deskTodo(sampleBookings(), sampleRequests(), bounds.today),
      upcoming: upcomingFrom(sampleBookings(), sampleRequests()),
      sample: false,
      warning: null,
    };
  }

  const [bookings, memberships, requests, slots] = await Promise.all([
    session.supabase!.from("bookings").select("*").order("created_at", { ascending: false }).limit(300),
    session.supabase!.from("membership_signups").select("id, created_at").order("created_at", { ascending: false }).limit(300),
    session.supabase!.from("event_inquiries").select("*").order("created_at", { ascending: false }).limit(300),
    session.supabase!.from("request_slots").select("*"),
  ]);
  const warning = warn(bookings.error || memberships.error || requests.error || slots.error);
  const bookingRows = (bookings.data ?? []) as BookingRow[];
  const requestRows = attachSlots((requests.data ?? []) as RequestRow[], (slots.data ?? []) as SlotRecord[]);
  return {
    email: session.email,
    mustChangePassword: session.mustChangePassword,
    weekLabel: formatRange(bounds.start, bounds.end),
    counts: {
      bookings: bookingRows.filter((row) => createdInWeek(row.created_at, bounds)).length,
      memberships: ((memberships.data ?? []) as { created_at: string }[]).filter((row) => createdInWeek(row.created_at, bounds)).length,
      requests: requestRows.filter((row) => createdInWeek(row.created_at, bounds)).length,
    },
    missingIntake: missingIntake(bookingRows),
    todo: deskTodo(bookingRows, requestRows, bounds.today),
    upcoming: upcomingFrom(bookingRows, requestRows),
    sample: bookingRows.some((row) => isSampleId(row.id)),
    warning,
  };
}

type SlotRecord = { id: string; inquiry_id: string; slot_date: string; start_time: string; end_time: string };

function attachSlots(rows: RequestRow[], slots: SlotRecord[]): RequestRow[] {
  return rows.map((row) => ({
    ...row,
    slots: slots
      .filter((slot) => slot.inquiry_id === row.id)
      .map((slot) => ({ id: slot.id, slot_date: slot.slot_date, start_time: slot.start_time, end_time: slot.end_time })),
  })) as RequestRow[];
}

// Open visits with no recorded qualifying reason (booked before the intake existed).
function missingIntake(rows: BookingRow[]) {
  return rows.filter(
    (row) => !["cancelled", "completed"].includes(row.status) && !(row as { qualifying_reason?: string | null }).qualifying_reason,
  ).length;
}

const booked = (status: string) => status === "confirmed" || status === "scheduled";

function upcomingFrom(bookings: BookingRow[], requests: RequestRow[]) {
  const today = newYorkToday();
  const visits = bookings
    .filter((row) => !["cancelled", "completed"].includes(row.status))
    .map((row) => ({
      href: adminPath(`/bookings/${row.id}`),
      title: row.client_name,
      when: row.scheduled_date || row.requested_date,
      time: row.scheduled_time || row.requested_time,
      status: row.status,
      address: row.service_address as string | null,
      phone: row.client_phone as string | null,
      kind: "Home visit",
      // The same confirmation text the visit page prefills.
      reminder: visitReminder(row.client_name, formatWhen(row.scheduled_date || row.requested_date, row.scheduled_time || row.requested_time), row.service_address || ""),
      textLabel: toConfirm.includes(row.status) ? "Text to confirm" : "Text a reminder",
    }))
    .filter((row) => row.when >= today);
  const slots = requests.flatMap((row) =>
    (row.slots ?? [])
      .filter((slot) => slot.slot_date >= today)
      .map((slot) => ({
        href: adminPath(`/requests/${row.id}`),
        title: row.organization || row.package_name,
        when: slot.slot_date,
        time: slot.start_time,
        status: row.status,
        address: row.event_location as string | null,
        phone: row.phone as string | null,
        kind: row.organization ? row.package_name : "Event",
        // The same text the request page prefills: a reminder once booked, a follow-up before.
        reminder: requestText(row.contact_name, formatWhen(slot.slot_date, slot.start_time), booked(row.status)),
        textLabel: booked(row.status) ? "Text a reminder" : "Text to follow up",
      })),
  );
  return [...visits, ...slots]
    .sort((a, b) => `${a.when}${a.time}`.localeCompare(`${b.when}${b.time}`))
    .map((row) => ({
      href: row.href,
      title: row.title,
      kind: row.kind,
      day: `${relativeDay(row.when, today)} · ${formatWhen(row.when)}`,
      when: formatClock(row.time) || "Time not set",
      status: row.status,
      address: row.address || null,
      phone: row.phone || null,
      reminder: row.reminder,
      textLabel: row.textLabel,
    }));
}

function matchesBooking(row: BookingRow, filters: { status?: string; from?: string; to?: string; q?: string }) {
  const status = filters.status || "";
  if (status === "new" && !toConfirm.includes(row.status)) return false;
  if (status === "open" && !stillOpen.includes(row.status)) return false;
  if (status && status !== "new" && status !== "open" && row.status !== status) return false;
  const day = row.scheduled_date || row.requested_date;
  if (filters.from && day < filters.from) return false;
  if (filters.to && day > filters.to) return false;
  // Same search as the Clients page: name, email or address text, or 3+ digits of the phone.
  const needle = (filters.q || "").trim().toLowerCase();
  const digits = needle.replace(/\D/g, "");
  if (
    needle &&
    ![row.client_name, row.client_email, row.service_address].some((value) => (value || "").toLowerCase().includes(needle)) &&
    !(digits.length >= 3 && (row.client_phone || "").replace(/\D/g, "").includes(digits))
  )
    return false;
  return true;
}

export async function loadBookings(filters: { status?: string; from?: string; to?: string; q?: string }): Promise<Loaded<BookingRow[]>> {
  const session = await db();
  if (session.preview) return { rows: sampleBookings().filter((row) => matchesBooking(row, filters)), warning: null };
  const result = await session.supabase!.from("bookings").select("*").order("created_at", { ascending: false });
  const rows = ((result.data ?? []) as BookingRow[]).filter((row) => matchesBooking(row, filters));
  return { rows, warning: warn(result.error) };
}

export async function loadBooking(id: string): Promise<BookingRow | null> {
  const session = await db();
  if (session.preview) return sampleBookings().find((row) => row.id === id) ?? null;
  const { data } = await session.supabase!.from("bookings").select("*").eq("id", id).maybeSingle();
  return (data as BookingRow | null) ?? null;
}

export async function loadMemberships(): Promise<Loaded<MembershipRow[]>> {
  const session = await db();
  if (session.preview) return { rows: sampleMemberships(), warning: null };
  const result = await session.supabase!.from("membership_signups").select("*").order("created_at", { ascending: false });
  return { rows: (result.data ?? []) as MembershipRow[], warning: warn(result.error) };
}

export async function loadMembership(id: string): Promise<MembershipRow | null> {
  const session = await db();
  if (session.preview) return sampleMemberships().find((row) => row.id === id) ?? null;
  const result = await session.supabase!.from("membership_signups").select("*").eq("id", id).maybeSingle();
  return (result.data as MembershipRow | null) ?? null;
}

export async function loadRequests(): Promise<Loaded<RequestRow[]>> {
  const session = await db();
  if (session.preview) return { rows: sampleRequests(), warning: null };
  const [requests, slots] = await Promise.all([
    session.supabase!.from("event_inquiries").select("*").order("created_at", { ascending: false }),
    session.supabase!.from("request_slots").select("*").order("slot_date"),
  ]);
  return {
    rows: attachSlots((requests.data ?? []) as RequestRow[], (slots.data ?? []) as SlotRecord[]),
    warning: warn(requests.error || slots.error),
  };
}

export async function loadRequest(id: string): Promise<RequestRow | null> {
  const session = await db();
  if (session.preview) return sampleRequests().find((row) => row.id === id) ?? null;
  const [request, slots] = await Promise.all([
    session.supabase!.from("event_inquiries").select("*").eq("id", id).maybeSingle(),
    session.supabase!.from("request_slots").select("*").eq("inquiry_id", id).order("slot_date"),
  ]);
  if (!request.data) return null;
  return attachSlots([request.data as RequestRow], (slots.data ?? []) as SlotRecord[])[0];
}

export async function loadCalendar() {
  const [bookings, requests, blocks] = await Promise.all([loadBookings({}), loadRequests(), loadBlocks()]);
  const items = [
    ...bookings.rows
      .filter((row) => onCalendar(row.status))
      .flatMap((row) => {
        const moment = visitMoment(row);
        if (!moment.date || !moment.start) return [];
        return [{
          id: row.id,
          href: adminPath(`/bookings/${row.id}`),
          title: row.client_name,
          date: moment.date,
          start: moment.start,
          end: moment.end,
          kind: entryKind(row),
        }];
      }),
    ...requests.rows.flatMap((row) =>
      (row.slots ?? []).map((slot) => ({
        id: slot.id,
        href: adminPath(`/requests/${row.id}`),
        title: row.organization || row.package_name,
        date: slot.slot_date,
        start: slot.start_time.slice(0, 5),
        end: slot.end_time.slice(0, 5),
        kind: "event" as const,
      })),
    ),
  ];
  return { items, blocks: blocks.rows, warning: bookings.warning || requests.warning || blocks.warning };
}

export async function loadBlocks(): Promise<Loaded<BlockRow[]>> {
  const session = await db();
  if (session.preview) return { rows: sampleBlocks(), warning: null };
  const result = await session.supabase!.from("availability_blocks").select("*").order("starts_on");
  return { rows: (result.data ?? []) as BlockRow[], warning: warn(result.error) };
}

export async function loadPlans(): Promise<Loaded<PlanRow[]>> {
  const session = await db();
  if (session.preview) return { rows: previewPlans, warning: null };
  const result = await session.supabase!.from("membership_plans").select("*").order("sort_order");
  return { rows: (result.data ?? []) as PlanRow[], warning: warn(result.error) };
}

export async function loadSiteEvents(): Promise<Loaded<EventRow[]>> {
  const session = await db();
  if (session.preview) return { rows: previewEvents, warning: null };
  const result = await session.supabase!.from("site_events").select("*").order("sort_order");
  return { rows: (result.data ?? []) as EventRow[], warning: warn(result.error) };
}

export async function loadGallery(): Promise<Loaded<GalleryRow[]>> {
  const session = await db();
  if (session.preview) return { rows: previewGallery, warning: null };
  const result = await session.supabase!.from("gallery_items").select("*").order("sort_order");
  return { rows: (result.data ?? []) as GalleryRow[], warning: warn(result.error) };
}

export async function loadCopy(): Promise<Loaded<CopyRow[]>> {
  const session = await db();
  if (session.preview) return { rows: previewCopy, warning: null };
  const result = await session.supabase!.from("site_copy").select("*").order("key");
  // home.memberships.intro has no spot on the site since the redesign, so a card for it would edit nothing.
  const rows = ((result.data ?? []) as CopyRow[]).filter((row) => row.key !== "admin.samples" && row.key !== "home.memberships.intro");
  return { rows, warning: warn(result.error) };
}

export async function loadSettings(): Promise<{ row: SettingsRow; warning: string | null }> {
  const session = await db();
  if (session.preview) return { row: previewSettings, warning: null };
  const result = await session.supabase!.from("site_settings").select("*").eq("id", 1).maybeSingle();
  return { row: (result.data as SettingsRow | null) ?? previewSettings, warning: warn(result.error) };
}

export async function loadClient(key: string) {
  const session = await db();
  if (session.preview) {
    const sample = clientRecords(key, sampleBookings() as BookingRow[], sampleMemberships());
    return sample && { ...sample, account: null as ClientAccount | null };
  }
  const [bookings, members] = await Promise.all([
    session.supabase!.from("bookings").select("*").order("created_at", { ascending: false }).limit(2000),
    session.supabase!.from("membership_signups").select("*").order("created_at", { ascending: false }).limit(1000),
  ]);
  const records = clientRecords(key, (bookings.data ?? []) as BookingRow[], (members.data ?? []) as MembershipRow[]);
  const id = readClientKey(key);
  const account = id?.kind === "e" ? (await listClientAccounts()).find((item) => item.email.toLowerCase() === id.value) ?? null : null;
  if (!records && !account) return null;
  return { visits: [], plans: [], ...records, account };
}

export async function loadClients() {
  const session = await db();
  const [bookings, members] = session.preview
    ? [sampleBookings() as BookingRow[], sampleMemberships()]
    : await Promise.all([
        session.supabase!.from("bookings").select("*").order("created_at", { ascending: false }).limit(2000).then((r) => (r.data ?? []) as BookingRow[]),
        session.supabase!.from("membership_signups").select("*").order("created_at", { ascending: false }).limit(1000).then((r) => (r.data ?? []) as MembershipRow[]),
      ]);
  const today = newYorkToday();
  const map = new Map<string, { key: string; name: string; phone: string; email: string; visits: number; plans: number; last: string; next: string; address: string }>();
  for (const row of bookings) {
    const key = bookingKey(row);
    const entry = map.get(key) ?? { key, name: row.client_name, phone: row.client_phone || "", email: row.client_email || "", visits: 0, plans: 0, last: "", next: "", address: row.service_address };
    entry.visits += 1;
    const date = row.scheduled_date || row.requested_date;
    // "Last" is the latest visit before today; "Next" is the soonest open one from today on.
    if (date < today) {
      if (row.status !== "cancelled" && date > entry.last) entry.last = date;
    } else if (!["cancelled", "completed"].includes(row.status) && (!entry.next || date < entry.next)) entry.next = date;
    map.set(key, entry);
  }
  for (const row of members) {
    const key = memberKey(row);
    const entry = map.get(key) ?? { key, name: row.full_name, phone: row.phone || "", email: row.email || "", visits: 0, plans: 0, last: "", next: "", address: row.service_address };
    entry.plans += 1;
    map.set(key, entry);
  }
  const accounts: ClientAccount[] = session.preview ? [] : await listClientAccounts();
  for (const account of accounts) {
    const key = clientKey({ email: account.email });
    if (!map.has(key)) map.set(key, { key, name: account.name, phone: account.phone, email: account.email, visits: 0, plans: 0, last: "", next: "", address: accountAddress(account) });
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const previewStaff: StaffRow[] = [
  { id: "00000000-0000-4000-8000-0000000000a1", name: "Adora", phone: "215-555-0131", email: null, skills: ["barber", "cosmetology"], auto_offers: true, active: true, notes: null },
  { id: "00000000-0000-4000-8000-0000000000a2", name: "Rubin", phone: "215-555-0132", email: null, skills: ["eyebrows"], auto_offers: true, active: true, notes: "Good with kids." },
  { id: "00000000-0000-4000-8000-0000000000a3", name: "Shach", phone: "215-555-0133", email: null, skills: ["nails"], auto_offers: false, active: true, notes: null },
];

export async function loadStaff(): Promise<Loaded<StaffRow[]>> {
  const session = await db();
  if (session.preview) return { rows: previewStaff, warning: null };
  const result = await session.supabase!.from("staff").select("*").order("name");
  return { rows: (result.data ?? []) as StaffRow[], warning: result.error ? `${staffSetup} ${result.error.message}` : null };
}

const staffSetup = "Apply supabase/migrations/20261219010000_staff_and_engage.sql in the Supabase SQL editor.";

export type CampaignRow = { id: string; channel: string; subject: string | null; body: string; sent_count: number; failed_count: number; created_at: string };

// Clients due for a cut (last visit 4+ weeks ago, nothing booked), minus anyone who opted out. Uploaded contacts are not clients, so only their opt-outs count.
function dueAudience(clients: Awaited<ReturnType<typeof loadClients>>, contacts: ContactRow[]) {
  const today = newYorkToday();
  return audience(clients.filter((row) => dueForCut(row, today)), contacts.filter((row) => row.opted_out));
}

export async function loadEngage() {
  const session = await db();
  const clients = await loadClients();
  if (session.preview) {
    const contacts: ContactRow[] = [
      { id: "c1", name: "Sample contact", phone: "+12155550140", email: "", opted_out: false },
      { id: "c2", name: "Sample opted out", phone: "+12155550141", email: "", opted_out: true },
    ];
    return { ...audience(clients, contacts), due: dueAudience(clients, contacts), contacts: contacts.length, optedOutRows: contacts.filter((row) => row.opted_out), campaigns: [{ id: "p1", channel: "sms", subject: null, body: "Holiday cuts this week: book a home visit and get 20% off.", sent_count: 8, failed_count: 0, created_at: "2026-12-20T15:00:00Z" }] as CampaignRow[], warning: null };
  }
  const [contacts, campaigns] = await Promise.all([
    session.supabase!.from("contacts").select("id, name, phone, email, opted_out").limit(10000),
    session.supabase!.from("campaigns").select("*").order("created_at", { ascending: false }).limit(20),
  ]);
  const error = contacts.error || campaigns.error;
  return {
    ...audience(clients, (contacts.data ?? []) as ContactRow[]),
    due: dueAudience(clients, (contacts.data ?? []) as ContactRow[]),
    contacts: contacts.data?.length ?? 0,
    optedOutRows: ((contacts.data ?? []) as ContactRow[]).filter((row) => row.opted_out),
    campaigns: (campaigns.data ?? []) as CampaignRow[],
    warning: error ? `${staffSetup} ${error.message}` : null,
  };
}
