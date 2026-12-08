"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { addressTypes, qualifyingReasons } from "@/content/compliance";
import { site, siteUrl } from "@/content/site";
import { stateCode } from "@/lib/address";
import { exactly, sendAccountLink } from "@/lib/accounts";
import { portalForCustomer, startMembershipCheckout } from "@/lib/billing";
import { clientAddress, loginGate, logAttempt, normalizeEmail } from "@/lib/admin/rate-limit";
import { createServiceRole } from "@/lib/admin/service";
import { createSupabaseServer } from "@/lib/supabase/server";

type FormState = { message: string } | null;

function text(formData: FormData, key: string, max = 200) {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

/** Opens the one-time link from the invite or reset message. A button press, so mail scanners cannot use it up. */
export async function acceptAccountLink(_state: FormState, formData: FormData): Promise<FormState> {
  const token = text(formData, "token", 200);
  const type = text(formData, "type", 20) === "recovery" ? "recovery" : "magiclink";
  const supabase = await createSupabaseServer();
  if (!supabase || !token) return { message: "This link is not complete. Ask Mike for a new one." };
  const { error } = await supabase.auth.verifyOtp({ token_hash: token, type });
  if (error) return { message: `This link has expired or was already used. Ask Mike for a new one at ${site.phone}, or use "Forgot password" on the sign-in page.` };
  redirect(type === "recovery" ? "/account/setup?password=new" : "/account/setup");
}

export async function saveAccount(_state: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createSupabaseServer();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) redirect("/account/login");
  const firstTime = user.user_metadata?.password_set !== true || formData.get("password_required") === "1";
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (firstTime || password) {
    if (password.length < 8) return { message: "Choose a password of at least 8 characters." };
    if (password !== confirm) return { message: "The two passwords do not match." };
  }
  const reason = text(formData, "qualifying_reason", 40);
  const addressType = text(formData, "service_address_type", 40);
  const profile = {
    full_name: text(formData, "full_name"),
    phone: text(formData, "phone", 40),
    address_line1: text(formData, "address_line1"),
    address_line2: text(formData, "address_line2"),
    city: text(formData, "city", 100),
    state: stateCode(text(formData, "state", 40)),
    zip: text(formData, "zip", 10),
    service_county: text(formData, "service_county", 40),
    qualifying_reason: reason,
    service_address_type: addressType,
    is_veteran: ["yes", "no"].includes(text(formData, "is_veteran", 10)) ? text(formData, "is_veteran", 10) : "",
    has_disability: ["yes", "no", "prefer_not_to_say"].includes(text(formData, "has_disability", 20)) ? text(formData, "has_disability", 20) : "",
  };
  if (!profile.full_name) return { message: "Add your name." };
  if (profile.phone.replace(/\D/g, "").length < 10) return { message: "Add a phone number Mike can reach you at." };
  if (!profile.address_line1 || !profile.city || !profile.state || !/^\d{5}(-\d{4})?$/.test(profile.zip)) return { message: "Add the full address where the visit happens, with a 5-digit ZIP." };
  if (!(site.counties as readonly string[]).includes(profile.service_county)) return { message: "Choose the county." };
  if (!qualifyingReasons.some((item) => item.id === reason)) return { message: "Choose why a home visit is needed." };
  if (!addressTypes.some((item) => item.id === addressType)) return { message: "Choose the kind of address." };
  if (formData.get("attest") !== "on") return { message: "Check the certification box to finish." };
  const { error } = await supabase.auth.updateUser({
    ...(password ? { password } : {}),
    data: { ...profile, client: true, password_set: true, attested_at: new Date().toISOString() },
  });
  if (error) return { message: error.message };
  redirect("/account");
}

export async function signInClient(_state: FormState, formData: FormData): Promise<FormState> {
  const email = normalizeEmail(text(formData, "email"));
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { message: "Enter your email and password." };
  const ip = await clientAddress(await headers());
  const gate = await loginGate(email, ip);
  if (!gate.ok) return { message: gate.message };
  const supabase = await createSupabaseServer();
  if (!supabase) return { message: "Sign-in is not set up yet." };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  const ok = !error && data.user?.user_metadata?.client === true;
  await logAttempt({ email, ip, success: ok, reason: "client_password" });
  if (!ok) {
    if (!error) await supabase.auth.signOut();
    return { message: "That email and password do not match an account." };
  }
  redirect("/account");
}

export async function requestPasswordReset(_state: FormState, formData: FormData): Promise<FormState> {
  const done = { message: "If that email has an account, a link to choose a new password is on its way." };
  const email = normalizeEmail(text(formData, "email"));
  if (!email) return { message: "Enter the email on your account." };
  const ip = await clientAddress(await headers());
  const gate = await loginGate(email, ip);
  if (!gate.ok) return { message: gate.message };
  // Each request counts toward the lockout, so the page cannot be used to flood someone's inbox.
  await logAttempt({ email, ip, success: false, reason: "client_reset" });
  const service = createServiceRole();
  if (service) await sendAccountLink(service, { email }, "reset");
  return done;
}

export async function signOutClient() {
  const supabase = await createSupabaseServer();
  if (supabase) await supabase.auth.signOut();
  redirect("/account/login");
}

async function signedInClient() {
  const supabase = await createSupabaseServer();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user?.email) redirect("/account/login");
  return user;
}

async function ownPlan(email: string, id: string) {
  const service = createServiceRole();
  if (!service) return null;
  const { data } = await service.from("membership_signups").select("*").eq("id", id).ilike("email", exactly(email)).maybeSingle();
  return data as { id: string; tier_id: string; full_name: string; email: string; price_cents: number; stripe_customer_id: string | null; status: string } | null;
}

export async function openAccountBilling(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await signedInClient();
  const plan = await ownPlan(user.email!, text(formData, "id", 80));
  if (!plan?.stripe_customer_id) return { message: "Billing is not set up for this plan yet." };
  const portal = await portalForCustomer(plan.stripe_customer_id, `${siteUrl()}/account`);
  if (!portal.url) return { message: portal.message || "The billing page did not open." };
  redirect(portal.url);
}

export async function payForPlan(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await signedInClient();
  const plan = await ownPlan(user.email!, text(formData, "id", 80));
  if (!plan || !["pending_payment", "pending", "requested"].includes(plan.status)) return { message: "This plan is not waiting on a payment." };
  // The monthly terms show on Stripe's page above the Subscribe button, and the client agrees there.
  const url = await startMembershipCheckout({
    membershipId: plan.id,
    planId: plan.tier_id,
    email: plan.email,
    name: plan.full_name,
    amountCents: plan.price_cents,
    consent: true,
  }).catch(() => null);
  if (!url) return { message: `Payment could not open. Call ${site.phone} and Mike will help.` };
  redirect(url);
}
