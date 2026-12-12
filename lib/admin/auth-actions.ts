"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AdminResult } from "@/lib/admin/actions";
import { adminCookieOptions, DEVICE_COOKIE, PROMPT_COOKIE } from "@/lib/admin/cookies";
import { deviceLabel, deviceSecret, readDevice, signDevice } from "@/lib/admin/device-cookie";
import { requireAdmin } from "@/lib/admin/guard";
import { adminPath, isUnderAdmin, toPublicAdminPath } from "@/lib/admin/path";
import { clientAddress, INVALID_MESSAGE, LOCKED_MESSAGE, logAttempt, loginGate, normalizeEmail } from "@/lib/admin/rate-limit";
import { matchingTrustedDevice, rememberDevice } from "@/lib/admin/security";
import { getSupabaseAdmin } from "@/lib/supabase";
import { cookieWriteError, createSupabaseServer } from "@/lib/supabase/server";

export type LoginState = { message: string } | null;

const SENT = "If that email can sign in, a link is on its way.";
const NOT_ALLOWED = "This account is signed in, but it is not on the admin list yet.";

function destination(value: string) {
  if (value && isUnderAdmin(value)) return toPublicAdminPath(value);
  return adminPath();
}

async function requestOrigin() {
  const headerList = await headers();
  const host = (headerList.get("x-forwarded-host") || headerList.get("host") || "").split(",")[0].trim();
  const proto = (headerList.get("x-forwarded-proto") || "https").split(",")[0].trim();
  if (!host) return null;
  return `${proto}://${host}`;
}

async function context() {
  const headerList = await headers();
  return {
    ip: await clientAddress(headerList),
    userAgent: (headerList.get("user-agent") || "").slice(0, 200),
  };
}

export async function loginAction(_state: LoginState, formData: FormData): Promise<LoginState> {
  const intent = String(formData.get("intent") || "password");
  const email = normalizeEmail(String(formData.get("email") || ""));
  const { ip } = await context();
  const gate = await loginGate(email || "", ip);
  if (!gate.ok) {
    if (gate.message === LOCKED_MESSAGE) await logAttempt({ email: email || "", ip, success: false, reason: "locked" });
    return { message: gate.message };
  }
  if (!email) {
    console.error("admin sign-in blocked", "invalid email");
    return { message: intent === "password" ? INVALID_MESSAGE : "Enter your email first." };
  }
  if (intent === "magic") return sendLink(email, "magic");
  if (intent === "forgot") return sendLink(email, "forgot");
  return signIn(email, String(formData.get("password") || ""), formData.get("remember") === "on", destination(String(formData.get("next") || "")), ip);
}

async function sendLink(email: string, kind: "magic" | "forgot"): Promise<LoginState> {
  const supabase = await createSupabaseServer();
  const origin = await requestOrigin();
  if (!supabase || !origin) {
    console.error("admin email link", !supabase ? "missing auth config" : "missing host");
    return { message: "Supabase auth is not configured." };
  }
  const next = kind === "forgot" ? adminPath("/reset-password") : adminPath();
  const redirectTo = `${origin}${adminPath("/auth/callback")}?next=${encodeURIComponent(next)}`;
  const result =
    kind === "forgot"
      ? await supabase.auth.resetPasswordForEmail(email, { redirectTo })
      : await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
        });
  if (result.error) console.error("admin email link", kind, result.error.message);
  return { message: SENT };
}

const COOKIE_MESSAGE = "The password was accepted, but this server did not keep the sign-in cookie.";

async function signIn(email: string, password: string, remember: boolean, next: string, ip: string): Promise<LoginState> {
  if (password.length < 8) {
    console.error("admin sign-in blocked", "invalid password");
    await logAttempt({ email, ip, success: false, reason: "invalid" });
    return { message: INVALID_MESSAGE };
  }
  const supabase = await createSupabaseServer({ reportCookieErrors: true });
  if (!supabase) {
    console.error("admin sign-in blocked", "missing auth config");
    return { message: "Supabase auth is not configured." };
  }
  const signed = await supabase.auth.signInWithPassword({ email, password });
  if (signed.error || !signed.data.user) {
    console.error("admin sign-in blocked", "invalid password", signed.error?.message || "no user");
    await logAttempt({ email, ip, success: false, reason: "invalid" });
    return { message: INVALID_MESSAGE };
  }
  const user = signed.data.user;
  const allowed = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
  if (allowed.error) {
    console.error("admin sign-in blocked", "admin list", allowed.error.message);
    await supabase.auth.signOut();
    return { message: "Apply the admin migration, then sign in again." };
  }
  if (!allowed.data) {
    console.error("admin sign-in blocked", "not on admin list");
    await supabase.auth.signOut();
    return { message: NOT_ALLOWED };
  }
  const jar = await cookies();
  const stored = jar.getAll().some((cookie) => cookie.name.includes("auth-token"));
  if (cookieWriteError(supabase) || !stored) {
    console.error("admin sign-in blocked", "session cookie", cookieWriteError(supabase) || "no auth cookie");
    await supabase.auth.signOut();
    return { message: COOKIE_MESSAGE };
  }
  await logAttempt({ email, ip, success: true, reason: "password" });
  const { userAgent } = await context();
  const known = await matchingTrustedDevice(user.id, jar.get(DEVICE_COOKIE)?.value);
  if (remember && deviceSecret()) {
    const label = deviceLabel(userAgent);
    const created = await rememberDevice(user.id, userAgent, label);
    const signed = created ? signDevice(created.id, created.exp) : null;
    if (signed) jar.set(DEVICE_COOKIE, signed, adminCookieOptions(30 * 24 * 60 * 60));
  }
  if (!known) jar.set(PROMPT_COOKIE, "1", adminCookieOptions(24 * 60 * 60));
  else jar.set(PROMPT_COOKIE, "", adminCookieOptions(0));
  redirect(next);
}

export async function dismissPasskeyPrompt() {
  await requireAdmin();
  const jar = await cookies();
  jar.set(PROMPT_COOKIE, "", adminCookieOptions(0));
  revalidatePath("/admin");
  revalidatePath("/admin/account");
}

export async function revokePasskey(formData: FormData): Promise<AdminResult> {
  return revokeRow("admin_passkeys", formData);
}

export async function revokeDevice(formData: FormData): Promise<AdminResult> {
  return revokeRow("admin_trusted_devices", formData);
}

async function revokeRow(table: "admin_passkeys" | "admin_trusted_devices", formData: FormData): Promise<AdminResult> {
  const session = await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, message: "That record was not found." };
  if (session.preview) return { ok: true, message: "Removed" };
  if (!session.userId) return { ok: false, message: "Sign in again." };
  const service = getSupabaseAdmin();
  if (!service) return { ok: false, message: "The service role key is not set." };
  const query =
    table === "admin_trusted_devices"
      ? service.from(table).update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("user_id", session.userId)
      : service.from(table).delete().eq("id", id).eq("user_id", session.userId);
  const { error } = await query;
  if (error) return { ok: false, message: error.message };
  if (table === "admin_trusted_devices") {
    const jar = await cookies();
    if (readDevice(jar.get(DEVICE_COOKIE)?.value)?.id === id) jar.set(DEVICE_COOKIE, "", adminCookieOptions(0));
  }
  revalidatePath("/admin/account");
  return { ok: true, message: "Removed" };
}

export async function disconnectGoogle(): Promise<AdminResult> {
  const session = await requireAdmin();
  if (session.preview) return { ok: true, message: "Disconnected" };
  const service = getSupabaseAdmin();
  if (!service) return { ok: false, message: "The service role key is not set." };
  const { error } = await service.from("google_connection").delete().eq("id", 1);
  if (error) return { ok: false, message: error.message };
  revalidatePath(adminPath("/account"));
  return { ok: true, message: "Google is disconnected. Visits stay on this desk until it is connected again." };
}
