import { isLocked, type AttemptStamp } from "@/lib/admin/lockout";
import { createServiceRole } from "@/lib/admin/service";

export const LOCKED_MESSAGE = "Too many attempts. Try again later.";
export const INVALID_MESSAGE = "Invalid email or password.";
export const CONFIG_MESSAGE = "Sign-in is not configured on this server yet.";
export const RECORDS_MESSAGE = "Sign-in records are not ready. Apply the latest admin migration, then try again.";
export const CHECK_MESSAGE = "Sign-in could not be checked. Try again in a minute.";

export function normalizeEmail(value: string) {
  const email = value.trim().toLowerCase().slice(0, 160);
  if (!/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(email)) return null;
  return email;
}

export async function clientAddress(headerList: Headers) {
  const forwarded = headerList.get("x-forwarded-for");
  const ip = (forwarded?.split(",")[0] || headerList.get("x-real-ip") || "unknown").trim();
  return ip.slice(0, 64) || "unknown";
}

function recordsProblem(detail: string) {
  return /does not exist|schema cache|could not find the table|permission denied/i.test(detail);
}

async function failureStamps(column: "email" | "ip", value: string) {
  const service = createServiceRole();
  if (!service) return { error: "missing service role" as const, rows: [] as AttemptStamp[] };
  if (!value) return { error: null, rows: [] as AttemptStamp[] };
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const result = await service
    .from("admin_login_attempts")
    .select("created_at")
    .eq("success", false)
    .eq(column, value)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(40);
  if (result.error) return { error: result.error.message, rows: [] as AttemptStamp[] };
  return { error: null, rows: (result.data ?? []) as AttemptStamp[] };
}

export async function loginGate(email: string, ip: string) {
  const service = createServiceRole();
  if (!service) {
    console.error("admin sign-in blocked", "missing service role");
    return { ok: false as const, message: CONFIG_MESSAGE };
  }
  const [byEmail, byIp] = await Promise.all([failureStamps("email", email), failureStamps("ip", ip)]);
  const detail = byEmail.error || byIp.error;
  if (detail) {
    console.error("admin sign-in blocked", "lockout check", detail);
    return { ok: false as const, message: recordsProblem(detail) ? RECORDS_MESSAGE : CHECK_MESSAGE };
  }
  if (isLocked(byEmail.rows) || isLocked(byIp.rows)) {
    console.error("admin sign-in blocked", "locked");
    return { ok: false as const, message: LOCKED_MESSAGE };
  }
  return { ok: true as const };
}

export async function logAttempt(entry: { email: string; ip: string; success: boolean; reason: string }) {
  const service = createServiceRole();
  if (!service) {
    console.error("admin attempt log", "missing service role");
    return;
  }
  const inserted = await service.from("admin_login_attempts").insert({
    email: entry.email.slice(0, 160),
    ip: entry.ip.slice(0, 64),
    success: entry.success,
    reason: entry.reason.slice(0, 40),
  });
  if (inserted.error) console.error("admin attempt log", inserted.error.message);
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  await service.from("admin_login_attempts").delete().lt("created_at", cutoff);
}
