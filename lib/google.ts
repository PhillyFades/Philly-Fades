import { site } from "../content/site";
import { sanitationNote } from "../content/compliance";
import { sendVisitSms } from "./sms";
import { formatWhen } from "./admin/dates";
import { addMinutes, entryKind, onCalendar, visitMoment, HOUSE_CALL_MINUTES } from "./schedule";
import { getSupabaseAdmin } from "./supabase";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const SCOPES = "openid email https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/gmail.send";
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
  /** Tests pass a stored token here instead of reading the database. */
  storedToken?: string | null;
};

export type GoogleConnection = { email: string | null; connected_at: string; last_error: string | null; last_error_at: string | null };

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

let tokenCache: { token: string; expires: number; refreshToken: string } | null = null;

function value(env: Record<string, string | undefined>, ...keys: string[]) {
  for (const key of keys) {
    const found = env[key]?.trim();
    if (found) return found;
  }
  return "";
}

export function googleClient(env: Record<string, string | undefined> = process.env) {
  const clientId = value(env, "GOOGLE_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_ID");
  const clientSecret = value(env, "GOOGLE_CLIENT_SECRET", "GOOGLE_OAUTH_CLIENT_SECRET");
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

// The env token wins when it is set; otherwise the one saved by "Connect Google" on admin Account.
export function readGoogleEnv(env: Record<string, string | undefined> = process.env, storedToken: string | null = null): GoogleEnv | null {
  const { clientId = "", clientSecret = "" } = googleClient(env) ?? {};
  const refreshToken = value(env, "GOOGLE_REFRESH_TOKEN", "GOOGLE_OAUTH_REFRESH_TOKEN") || storedToken || "";
  if (!clientId || !clientSecret || !refreshToken) return null;
  return {
    clientId,
    clientSecret,
    refreshToken,
    calendarId: value(env, "GOOGLE_CALENDAR_ID") || "primary",
    deskEmail: value(env, "DESK_NOTIFY_EMAIL") || DESK_EMAIL,
  };
}

export async function readGoogleConnection(): Promise<(GoogleConnection & { refresh_token: string }) | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const { data, error } = await supabase.from("google_connection").select("email, refresh_token, connected_at, last_error, last_error_at").eq("id", 1).maybeSingle();
  if (error) console.error("Google connection read failed", error.message);
  return data ?? null;
}

async function loadGoogleAccount(deps: SyncDeps) {
  const env = deps.env || process.env;
  if (!googleClient(env)) return null;
  const stored = "storedToken" in deps ? deps.storedToken ?? null : (await readGoogleConnection())?.refresh_token ?? null;
  return readGoogleEnv(env, stored);
}

async function noteGoogleError(message: string | null) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;
  await supabase.from("google_connection").update({ last_error: message, last_error_at: message ? new Date().toISOString() : null }).eq("id", 1);
}

export async function googleDeskLabel() {
  if (await loadGoogleAccount({})) {
    return "Google Calendar and Gmail are connected. A home visit or care plan visit goes on that calendar, and the client is emailed when the time is requested, confirmed, moved, or cancelled.";
  }
  return "Google Calendar and Gmail are not connected, so visits stay on this desk and clients get no email. Connect Google on the Account page.";
}

export function googleAuthUrl(clientId: string, redirectUri: string, state: string) {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPES,
    access_type: "offline",
    // Always ask, so Google sends a refresh token even on a reconnect.
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${AUTH_URL}?${params}`;
}

/** Trades the one-time code for a refresh token and the account's email. */
export async function exchangeGoogleCode(
  client: { clientId: string; clientSecret: string },
  code: string,
  redirectUri: string,
  fetchImpl: typeof fetch = fetch,
) {
  const response = await fetchImpl(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: client.clientId, client_secret: client.clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }),
    signal: AbortSignal.timeout(8000),
  });
  const payload = (await response.json().catch(() => ({}))) as { refresh_token?: string; id_token?: string; scope?: string; error_description?: string };
  if (!response.ok || !payload.refresh_token) {
    return { ok: false as const, error: payload.error_description || "Google did not return a refresh token." };
  }
  const granted = (payload.scope || "").split(" ");
  if (!granted.some((scope) => scope.endsWith("/calendar.events")) || !granted.some((scope) => scope.endsWith("/gmail.send"))) {
    return { ok: false as const, error: "Allow both Calendar and Gmail on the Google screen, then connect again." };
  }
  // The id_token came straight from Google over TLS, so its claims can be read without checking the signature.
  let email: string | null = null;
  try {
    email = JSON.parse(Buffer.from((payload.id_token || "").split(".")[1] || "", "base64url").toString()).email ?? null;
  } catch {
    email = null;
  }
  return { ok: true as const, refreshToken: payload.refresh_token, email };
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

// Base64 parts keep HTML lines under the 998-character mail limit, and base64 can never contain the boundary.
function part(type: "plain" | "html", content: string) {
  const encoded = Buffer.from(content).toString("base64").replace(/.{76}/g, "$&\r\n");
  return [`Content-Type: text/${type}; charset=utf-8`, "Content-Transfer-Encoding: base64", "", encoded];
}

export function rawMessage(to: string, subjectLine: string, body: string, html?: string) {
  const boundary = "pf-alt-boundary";
  const message = [
    `To: ${headerSafe(to)}`,
    `Subject: ${headerSafe(subjectLine)}`,
    "MIME-Version: 1.0",
    ...(html
      ? [`Content-Type: multipart/alternative; boundary="${boundary}"`, "", `--${boundary}`, ...part("plain", body), `--${boundary}`, ...part("html", html), `--${boundary}--`]
      : ["Content-Type: text/plain; charset=utf-8", "", body]),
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
  if (allowCache && tokenCache && tokenCache.refreshToken === account.refreshToken && tokenCache.expires > Date.now()) return tokenCache.token;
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
  if (allowCache) tokenCache = { token, refreshToken: account.refreshToken, expires: Date.now() + Math.max((payload.expires_in || 300) - 60, 30) * 1000 };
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

async function sendMail(token: string, to: string, subjectLine: string, body: string, fetchImpl: typeof fetch, html?: string) {
  if (!emailOk(to)) return false;
  const response = await fetchImpl("https://www.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: rawMessage(to, subjectLine, body, html) }),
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
  const account = await loadGoogleAccount(deps);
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
    if (!deps.fetchImpl) await noteGoogleError(null);
    return { configured: true, calendar: saved.calendar, mailed, eventId: saved.eventId, eventUrl: saved.eventUrl };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Google visit sync failed", message);
    if (!deps.fetchImpl) await noteGoogleError(message);
    return { configured: true, calendar: "failed", mailed: false, eventId: notice.eventId, eventUrl: null };
  }
}


/** Takes a visit off the desk Google Calendar without texting or emailing anyone. True when it is gone or was never there. */
export async function removeCalendarEvent(eventId: string | null | undefined, deps: SyncDeps = {}) {
  if (!eventId) return true;
  const account = await loadGoogleAccount(deps);
  if (!account) return true;
  const fetchImpl = deps.fetchImpl || fetch;
  try {
    const token = await accessToken(account, fetchImpl, !deps.fetchImpl);
    const response = await fetchImpl(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(account.calendarId)}/events/${encodeURIComponent(eventId)}`,
      { method: "DELETE", headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) },
    );
    return response.ok || response.status === 404 || response.status === 410;
  } catch (error) {
    console.error("Google event removal failed", error instanceof Error ? error.message : error);
    return false;
  }
}

/** A plain email to one client through the desk Gmail. False when Google is not connected. */
export async function sendClientEmail(to: string, subjectLine: string, body: string, html?: string) {
  const account = await loadGoogleAccount({});
  if (!account) return false;
  try {
    return await sendMail(await accessToken(account, fetch, true), to, subjectLine, body, fetch, html);
  } catch (error) {
    console.error("Client email failed", error instanceof Error ? error.message : error);
    return false;
  }
}
