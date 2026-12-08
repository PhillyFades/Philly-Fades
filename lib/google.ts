import { site } from "../content/site";
import { sanitationNote } from "../content/compliance";
import { sendVisitSms } from "./sms";
import { formatWhen } from "./admin/dates";
import { addMinutes, entryKind, onCalendar, visitMoment, HOUSE_CALL_MINUTES } from "./schedule";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const DESK_EMAIL = "michaelwwebb2292@gmail.com";

export type VisitNotice = {
  id: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  address: string;
  plan: string;
  status: string;
  membership: boolean;
  eventId: string | null;
};

export type MailKind = "requested" | "scheduled" | "confirmed" | "rescheduled" | "cancelled";

export type SyncResult = {
  configured: boolean;
  calendar: "created" | "updated" | "deleted" | "skipped" | "failed";
  mailed: boolean;
  eventId: string | null;
  eventUrl: string | null;
};

type GoogleEnv = {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  calendarId: string;
  deskEmail: string;
};

type SyncDeps = {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
};

type BookingSource = {
  id: string;
  client_name: string;
  client_email?: string | null;
  client_phone?: string | null;
  requested_date: string;
  requested_time?: string | null;
  scheduled_date?: string | null;
  scheduled_time?: string | null;
  service_address: string;
  fee_plan: string;
  status: string;
  payment_method?: string | null;
  membership_id?: string | null;
  google_event_id?: string | null;
};

let tokenCache: { token: string; expires: number } | null = null;

function value(env: Record<string, string | undefined>, ...keys: string[]) {
  for (const key of keys) {
    const found = env[key]?.trim();
    if (found) return found;
  }
  return "";
}

export function readGoogleEnv(env: Record<string, string | undefined> = process.env): GoogleEnv | null {
  const clientId = value(env, "GOOGLE_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_ID");
  const clientSecret = value(env, "GOOGLE_CLIENT_SECRET", "GOOGLE_OAUTH_CLIENT_SECRET");
  const refreshToken = value(env, "GOOGLE_REFRESH_TOKEN", "GOOGLE_OAUTH_REFRESH_TOKEN");
  if (!clientId || !clientSecret || !refreshToken) return null;
  return {
    clientId,
    clientSecret,
    refreshToken,
    calendarId: value(env, "GOOGLE_CALENDAR_ID") || "primary",
    deskEmail: value(env, "DESK_NOTIFY_EMAIL") || DESK_EMAIL,
  };
}

export function googleDeskLabel(env: Record<string, string | undefined> = process.env) {
  if (readGoogleEnv(env)) {
    return "Google Calendar and Gmail are attached. A home visit or membership visit is placed on that calendar, and the client is emailed when the time is requested, confirmed, moved, or cancelled.";
  }
  return "Google Calendar and Gmail are not visible to this deployment. Visits stay on this desk until GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN are set.";
}

export function noticeFromBooking(row: BookingSource): VisitNotice {
  const when = visitMoment(row);
  return {
    id: row.id,
    name: row.client_name,
    email: row.client_email || "",
    phone: row.client_phone || "",
    date: when.date,
    time: when.start,
    address: row.service_address,
    plan: row.fee_plan,
    status: row.status,
    membership: entryKind(row) === "membership",
    eventId: row.google_event_id || null,
  };
}

export function mailKind(
  previous: { status: string; date: string; time: string } | null,
  next: VisitNotice,
): MailKind | null {
  if (!onCalendar(next.status) && next.status === "cancelled") {
    if (!previous || previous.status !== "cancelled") return "cancelled";
    return null;
  }
  if (!previous) return next.status === "scheduled" || next.status === "confirmed" ? "scheduled" : "requested";
  if (previous.date !== next.date || previous.time !== next.time) return "rescheduled";
  if (previous.status !== next.status && (next.status === "confirmed" || next.status === "scheduled")) return "confirmed";
  return null;
}

function headerSafe(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim().slice(0, 200);
}

function emailOk(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function clock(time: string) {
  if (!time) return "";
  const endSafe = time === "24:00" ? "23:59" : time;
  return `${endSafe}:00`;
}

export function eventTimes(date: string, time: string) {
  const end = addMinutes(time, HOUSE_CALL_MINUTES);
  if (!date || !time || !end) return null;
  return {
    start: { dateTime: `${date}T${clock(time)}`, timeZone: "America/New_York" },
    end: { dateTime: `${date}T${clock(end)}`, timeZone: "America/New_York" },
  };
}

export function eventBody(notice: VisitNotice) {
  const times = eventTimes(notice.date, notice.time);
  if (!times) return null;
  const kind = notice.membership ? "Membership visit" : "Home visit";
  const lines = [kind, notice.plan, notice.phone, notice.email, `Status: ${notice.status}`].filter(Boolean);
  return {
    summary: `${kind} · ${headerSafe(notice.name)}`,
    location: headerSafe(notice.address),
    description: lines.join("\n"),
    start: times.start,
    end: times.end,
    extendedProperties: { private: { bookingId: notice.id } },
  };
}

function whenLabel(notice: VisitNotice) {
  return formatWhen(notice.date, notice.time);
}

export function clientLetter(notice: VisitNotice, kind: MailKind) {
  const when = whenLabel(notice);
  const lead = {
    requested: `We received your home visit request for ${when}. Mike reviews the eligibility intake and confirms the time and total before anyone is charged.`,
    scheduled: `Your home visit is scheduled for ${when}.`,
    confirmed: `Your home visit is confirmed for ${when}.`,
    rescheduled: `Your home visit has moved to ${when}.`,
    cancelled: `Your home visit on ${when} is cancelled.`,
  }[kind];
  const setup = kind === "cancelled" ? [] : ["Before the visit", sanitationNote, ""];
  return [
    headerSafe(notice.name) ? `${headerSafe(notice.name)},` : "Hello,",
    "",
    lead,
    "",
    notice.plan,
    notice.address,
    "",
    ...setup,
    site.cancellation,
    "",
    `Questions: ${site.phone} · ${site.email}`,
    `${site.name}, dispatched from ${site.dispatchShop}, ${site.dispatchAddress}`,
  ].join("\n");
}

export function deskLetter(notice: VisitNotice, kind: MailKind) {
  return [
    `${kind} · ${headerSafe(notice.name)}`,
    whenLabel(notice),
    notice.plan,
    notice.address,
    [notice.phone, notice.email].filter(Boolean).join(" · "),
    `Status: ${notice.status}`,
  ].filter(Boolean).join("\n");
}

function subject(notice: VisitNotice, kind: MailKind) {
  const titles = {
    requested: "Visit requested",
    scheduled: "Visit scheduled",
    confirmed: "Visit confirmed",
    rescheduled: "Visit moved",
    cancelled: "Visit cancelled",
  };
  return `${titles[kind]} · ${headerSafe(notice.name)} · ${whenLabel(notice)}`;
}

function rawMessage(to: string, subjectLine: string, body: string) {
  const message = [
    `To: ${headerSafe(to)}`,
    `Subject: ${headerSafe(subjectLine)}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    body,
  ].join("\r\n");
  return Buffer.from(message).toString("base64url");
}

export function safeGoogleUrl(url?: string | null) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    if (parsed.hostname !== "google.com" && !parsed.hostname.endsWith(".google.com")) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function googlePublicSentence(result: SyncResult) {
  if (result.mailed && (result.calendar === "created" || result.calendar === "updated")) {
    return "A confirmation is in your email, and the visit is on the Google calendar.";
  }
  if (result.mailed && result.calendar === "deleted") return "A cancellation note is in your email, and the visit is off the Google calendar.";
  if (result.mailed) return "A note is in your email.";
  if (result.calendar === "created" || result.calendar === "updated") return "The visit is on the Google calendar.";
  return "";
}

export function googleAdminNote(result: SyncResult) {
  if (!result.configured || result.calendar === "skipped") return "";
  if (result.calendar === "failed") return " The desk saved it. Google Calendar did not update.";
  if (result.calendar === "deleted") return " Removed from Google Calendar.";
  const mail = result.mailed ? " Email sent." : "";
  return ` Google Calendar updated.${mail}`;
}

async function readJson(response: Response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as { access_token?: string; expires_in?: number; id?: string; htmlLink?: string; error?: { message?: string } };
  } catch {
    return {};
  }
}

async function accessToken(account: GoogleEnv, fetchImpl: typeof fetch, allowCache: boolean) {
  if (allowCache && tokenCache && tokenCache.expires > Date.now()) return tokenCache.token;
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: account.clientId,
    client_secret: account.clientSecret,
    refresh_token: account.refreshToken,
  });
  const response = await fetchImpl(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(8000),
  });
  const payload = await readJson(response);
  if (!response.ok || !payload.access_token) {
    throw new Error(payload.error?.message || "Google did not return an access token.");
  }
  const token = payload.access_token;
  if (allowCache) tokenCache = { token, expires: Date.now() + Math.max((payload.expires_in || 300) - 60, 30) * 1000 };
  return token;
}

async function calendarCall(account: GoogleEnv, token: string, notice: VisitNotice, fetchImpl: typeof fetch) {
  const calendarId = encodeURIComponent(account.calendarId);
  const base = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`;
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  if (notice.status === "cancelled") {
    if (!notice.eventId) return { calendar: "skipped" as const, eventId: null, eventUrl: null };
    const response = await fetchImpl(`${base}/${encodeURIComponent(notice.eventId)}`, {
      method: "DELETE",
      headers,
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok && response.status !== 404) {
      const payload = await readJson(response);
      throw new Error(payload.error?.message || "Google Calendar did not remove the visit.");
    }
    return { calendar: "deleted" as const, eventId: null, eventUrl: null };
  }
  const body = eventBody(notice);
  if (!body) return { calendar: "skipped" as const, eventId: notice.eventId, eventUrl: null };
  const updating = Boolean(notice.eventId);
  const response = await fetchImpl(updating ? `${base}/${encodeURIComponent(notice.eventId || "")}` : base, {
    method: updating ? "PATCH" : "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  const payload = await readJson(response);
  if (!response.ok || !payload.id) throw new Error(payload.error?.message || "Google Calendar did not save the visit.");
  return { calendar: updating ? ("updated" as const) : ("created" as const), eventId: payload.id, eventUrl: safeGoogleUrl(payload.htmlLink) };
}

async function sendMail(token: string, to: string, subjectLine: string, body: string, fetchImpl: typeof fetch) {
  if (!emailOk(to)) return false;
  const response = await fetchImpl("https://www.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: rawMessage(to, subjectLine, body) }),
    signal: AbortSignal.timeout(8000),
  });
  return response.ok;
}

export async function syncVisit(
  notice: VisitNotice,
  previous: { status: string; date: string; time: string } | null = null,
  deps: SyncDeps = {},
): Promise<SyncResult> {
  const unchanged = Boolean(
    previous && previous.status === notice.status && previous.date === notice.date && previous.time === notice.time,
  );
  const kind = unchanged ? null : mailKind(previous, notice);
  // Texts go out whether or not Google is attached.
  if (kind && notice.phone) await sendVisitSms(notice, kind, deps);
  const account = readGoogleEnv(deps.env || process.env);
  const empty: SyncResult = { configured: false, calendar: "skipped", mailed: false, eventId: notice.eventId, eventUrl: null };
  if (!account) return empty;
  const fetchImpl = deps.fetchImpl || fetch;
  if (unchanged) {
    return { configured: true, calendar: "skipped", mailed: false, eventId: notice.eventId, eventUrl: null };
  }
  try {
    const token = await accessToken(account, fetchImpl, !deps.fetchImpl);
    const saved = await calendarCall(account, token, notice, fetchImpl);
    let mailed = false;
    if (kind) {
      const title = subject(notice, kind);
      const clientSent = await sendMail(token, notice.email, title, clientLetter(notice, kind), fetchImpl);
      const deskSent = notice.email.toLowerCase() === account.deskEmail.toLowerCase()
        ? clientSent
        : await sendMail(token, account.deskEmail, title, deskLetter(notice, kind), fetchImpl);
      mailed = clientSent || deskSent;
    }
    return { configured: true, calendar: saved.calendar, mailed, eventId: saved.eventId, eventUrl: saved.eventUrl };
  } catch (error) {
    console.error("Google visit sync failed", error instanceof Error ? error.message : error);
    return { configured: true, calendar: "failed", mailed: false, eventId: notice.eventId, eventUrl: null };
  }
}


/** A plain email to one client through the desk Gmail. False when Google is not connected. */
export async function sendClientEmail(to: string, subjectLine: string, body: string) {
  const account = readGoogleEnv();
  if (!account) return false;
  try {
    return await sendMail(await accessToken(account, fetch, true), to, subjectLine, body, fetch);
  } catch (error) {
    console.error("Client email failed", error instanceof Error ? error.message : error);
    return false;
  }
}
