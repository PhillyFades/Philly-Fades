import assert from "node:assert/strict";
import test from "node:test";
import {
  clientLetter,
  deskLetter,
  eventBody,
  eventTimes,
  googlePublicSentence,
  mailKind,
  noticeFromBooking,
  exchangeGoogleCode,
  googleAuthUrl,
  readGoogleEnv,
  safeGoogleUrl,
  syncVisit,
} from "./google";

const notice = noticeFromBooking({
  id: "booking-1",
  client_name: "Jordan\nLee",
  client_email: "jordan@example.com",
  client_phone: "215-555-0100",
  requested_date: "2026-12-02",
  requested_time: "10:00",
  service_address: "100 Main St, Philadelphia, PA 19121",
  fee_plan: "The Rotation",
  status: "requested",
  payment_method: "membership",
  membership_id: "member-1",
  google_event_id: null,
});

test("a visit occupies one hour on the New York calendar", () => {
  assert.deepEqual(eventTimes("2026-12-02", "10:00"), {
    start: { dateTime: "2026-12-02T10:00:00", timeZone: "America/New_York" },
    end: { dateTime: "2026-12-02T11:00:00", timeZone: "America/New_York" },
  });
  const body = eventBody(notice);
  assert.equal(body?.summary, "Membership visit · Jordan Lee");
  assert.equal(body?.extendedProperties.private.bookingId, "booking-1");
  assert.equal(body?.description.includes("disability"), false);
});

test("mail follows a new request, a move, a confirmation, and a cancellation", () => {
  assert.equal(mailKind(null, notice), "requested");
  assert.equal(mailKind({ status: "requested", date: "2026-12-02", time: "10:00" }, { ...notice, date: "2026-12-03" }), "rescheduled");
  assert.equal(mailKind({ status: "requested", date: "2026-12-02", time: "10:00" }, { ...notice, status: "confirmed" }), "confirmed");
  assert.equal(mailKind({ status: "confirmed", date: "2026-12-02", time: "10:00" }, { ...notice, status: "cancelled" }), "cancelled");
  assert.equal(mailKind({ status: "confirmed", date: "2026-12-02", time: "10:00" }, notice), null);
  assert.match(clientLetter(notice, "requested"), /confirms the time/);
  assert.match(clientLetter(notice, "confirmed"), /closed, sanitized kit/);
  assert.equal(clientLetter(notice, "cancelled").includes("sanitized kit"), false);
  assert.equal(clientLetter(notice, "requested").includes("Jordan\nLee"), false);
  assert.match(deskLetter(notice, "requested"), /215-555-0100/);
});

test("only a Google https link is shown on the visit", () => {
  assert.equal(safeGoogleUrl("https://www.google.com/calendar/event?eid=abc"), "https://www.google.com/calendar/event?eid=abc");
  assert.equal(safeGoogleUrl("http://www.google.com/calendar"), null);
  assert.equal(safeGoogleUrl("https://example.com/calendar"), null);
});

test("a missing Google account leaves the visit on the desk", async () => {
  const result = await syncVisit(notice, null, { env: {} });
  assert.equal(result.configured, false);
  assert.equal(result.calendar, "skipped");
  assert.equal(googlePublicSentence(result), "");
  assert.equal(readGoogleEnv({}), null);
});

test("a new visit is created on Google Calendar and mailed from Gmail", async () => {
  const calls: { url: string; method: string; body: string }[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    const body = String(init?.body ?? "");
    calls.push({ url, method: init?.method || "GET", body });
    if (url.includes("oauth2.googleapis.com")) {
      return Response.json({ access_token: "token", expires_in: 3600 });
    }
    if (url.includes("calendar") && init?.method === "POST") {
      return Response.json({ id: "evt-1", htmlLink: "https://www.google.com/calendar/event?eid=evt-1" });
    }
    if (url.includes("gmail")) return Response.json({ id: "msg-1" });
    return new Response("", { status: 404 });
  };
  const result = await syncVisit(notice, null, {
    env: {
      GOOGLE_CLIENT_ID: "id",
      GOOGLE_CLIENT_SECRET: "secret",
      GOOGLE_REFRESH_TOKEN: "refresh",
      DESK_NOTIFY_EMAIL: "desk@example.com",
    },
    fetchImpl,
  });
  assert.equal(result.calendar, "created");
  assert.equal(result.mailed, true);
  assert.equal(result.eventId, "evt-1");
  assert.match(googlePublicSentence(result), /Google calendar/);
  const calendar = calls.find((call) => call.url.includes("/events") && call.method === "POST");
  const payload = JSON.parse(calendar?.body || "{}") as { end: { dateTime: string } };
  assert.equal(payload.end.dateTime, "2026-12-02T11:00:00");
  assert.equal(calls.filter((call) => call.url.includes("gmail")).length, 2);
  const raw = JSON.parse(calls.find((call) => call.url.includes("gmail"))?.body || "{}").raw as string;
  const decoded = Buffer.from(raw, "base64url").toString("utf8");
  assert.match(decoded, /To: jordan@example.com/);
  assert.equal(decoded.includes("Internal notes"), false);
});

test("cancelling a visit deletes the Google event", async () => {
  const methods: string[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    methods.push(`${init?.method} ${url}`);
    if (url.includes("oauth2")) return Response.json({ access_token: "token", expires_in: 60 });
    if (init?.method === "DELETE") return new Response(null, { status: 204 });
    if (url.includes("gmail")) return Response.json({ id: "msg" });
    return new Response("", { status: 404 });
  };
  const result = await syncVisit({ ...notice, status: "cancelled", eventId: "evt-1" }, {
    status: "requested",
    date: notice.date,
    time: notice.time,
  }, {
    env: { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret", GOOGLE_REFRESH_TOKEN: "refresh" },
    fetchImpl,
  });
  assert.equal(result.calendar, "deleted");
  assert.equal(result.eventId, null);
  assert.equal(methods.some((line) => line.startsWith("DELETE ")), true);
});

test("the env token wins, and the token saved from admin Account fills in when it is missing", () => {
  const client = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" };
  assert.equal(readGoogleEnv(client), null);
  assert.equal(readGoogleEnv(client, "stored")?.refreshToken, "stored");
  assert.equal(readGoogleEnv({ ...client, GOOGLE_REFRESH_TOKEN: "env" }, "stored")?.refreshToken, "env");
  assert.equal(readGoogleEnv({ GOOGLE_CLIENT_ID: "id" }, "stored"), null);
});

test("Connect Google asks for offline access and both scopes", () => {
  const url = new URL(googleAuthUrl("id", "https://example.com/admin/google/callback", "abc"));
  assert.equal(url.searchParams.get("access_type"), "offline");
  assert.equal(url.searchParams.get("prompt"), "consent");
  assert.equal(url.searchParams.get("state"), "abc");
  assert.match(url.searchParams.get("scope") || "", /calendar\.events.*gmail\.send/);
});

test("the code exchange keeps the refresh token and email, and refuses a partial grant", async () => {
  const idToken = ["x", Buffer.from(JSON.stringify({ email: "desk@example.com" })).toString("base64url"), "y"].join(".");
  const reply = (body: object, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;
  const client = { clientId: "id", clientSecret: "secret" };
  const full = "openid email https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/gmail.send";
  assert.deepEqual(await exchangeGoogleCode(client, "code", "uri", reply({ refresh_token: "r1", id_token: idToken, scope: full })), { ok: true, refreshToken: "r1", email: "desk@example.com" });
  const partial = await exchangeGoogleCode(client, "code", "uri", reply({ refresh_token: "r1", scope: "openid https://www.googleapis.com/auth/calendar.events" }));
  assert.equal(partial.ok, false);
  const denied = await exchangeGoogleCode(client, "code", "uri", reply({ error_description: "Bad code" }, 400));
  assert.deepEqual(denied, { ok: false, error: "Bad code" });
});
