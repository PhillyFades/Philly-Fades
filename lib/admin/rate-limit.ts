import { isLocked, type AttemptStamp } from "@/lib/admin/lockout";
import { createServiceRole } from "@/lib/admin/service";

export const LOCKED_MESSAGE = "Too many attempts. Try again later.";
export const INVALID_MESSAGE = "Invalid email or password.";
export const UNAVAILABLE_MESSAGE = "Sign-in is not available right now.";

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
  if (!service) return { ok: false as const, message: UNAVAILABLE_MESSAGE };
  const [byEmail, byIp] = await Promise.all([failureStamps("email", email), failureStamps("ip", ip)]);
  if (byEmail.error || byIp.error) {
    console.error("admin lockout", byEmail.error || byIp.error);
    return { ok: false as const, message: UNAVAILABLE_MESSAGE };
  }
  if (isLocked(byEmail.rows) || isLocked(byIp.rows)) return { ok: false as const, message: LOCKED_MESSAGE };
  return { ok: true as const };
}

export async function logAttempt(entry: { email: string; ip: string; success: boolean; reason: string }) {
  const service = createServiceRole();
  if (!service) return;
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
