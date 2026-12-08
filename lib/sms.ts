import { site } from "../content/site";
import { formatWhen } from "./admin/dates";

// Visit text messages through Twilio. Mirrors the client emails in lib/google.ts.
// Env: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and either TWILIO_FROM_NUMBER
// (E.164, e.g. +12155550100) or TWILIO_MESSAGING_SERVICE_SID.

export type SmsKind = "requested" | "scheduled" | "confirmed" | "rescheduled" | "cancelled";

type TwilioEnv = { sid: string; token: string; from: string; service: string };

export function readTwilioEnv(env: Record<string, string | undefined> = process.env): TwilioEnv | null {
  const sid = env.TWILIO_ACCOUNT_SID?.trim() || "";
  const token = env.TWILIO_AUTH_TOKEN?.trim() || "";
  const from = env.TWILIO_FROM_NUMBER?.trim() || "";
  const service = env.TWILIO_MESSAGING_SERVICE_SID?.trim() || "";
  if (!sid || !token || (!from && !service)) return null;
  return { sid, token, from, service };
}

/** US numbers only. Returns +1XXXXXXXXXX or null. */
export function toE164(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

const SETUP =
  "Your barber arrives with a closed, sanitized kit and needs a clean workspace (and a standard outlet, if available).";

export function smsText(notice: { date: string; time: string }, kind: SmsKind) {
  const when = formatWhen(notice.date, notice.time);
  const lead = {
    requested: `we received your home visit request for ${when}. Mike will review the intake and confirm the time and total.`,
    scheduled: `your home visit is scheduled for ${when}.`,
    confirmed: `your home visit is confirmed for ${when}.`,
    rescheduled: `your home visit has moved to ${when}.`,
    cancelled: `your home visit on ${when} is cancelled.`,
  }[kind];
  const setup = kind === "cancelled" ? "" : ` ${SETUP}`;
  return `${site.name}: ${lead}${setup} Questions: ${site.phone}. Reply STOP to opt out.`;
}

export async function sendVisitSms(
  notice: { phone: string; date: string; time: string },
  kind: SmsKind,
  deps: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch } = {},
) {
  return sendSms(notice.phone, smsText(notice, kind), deps);
}

export async function sendSms(
  phone: string,
  text: string,
  deps: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch } = {},
) {
  const account = readTwilioEnv(deps.env || process.env);
  const to = toE164(phone || "");
  if (!account || !to) return false;
  const body = new URLSearchParams({ To: to, Body: text });
  if (account.service) body.set("MessagingServiceSid", account.service);
  else body.set("From", account.from);
  try {
    const response = await (deps.fetchImpl || fetch)(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(account.sid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          authorization: `Basic ${Buffer.from(`${account.sid}:${account.token}`).toString("base64")}`,
          "content-type": "application/x-www-form-urlencoded",
        },
        body,
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { message?: string };
      console.error("Twilio SMS failed", response.status, payload.message || "");
      return false;
    }
    return true;
  } catch (error) {
    console.error("Twilio SMS failed", error instanceof Error ? error.message : error);
    return false;
  }
}
