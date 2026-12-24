import type { SupabaseClient, User } from "@supabase/supabase-js";
import { addressTypes, qualifyingReasons } from "@/content/compliance";
import { site, siteUrl } from "@/content/site";
import { getSupabaseAdmin } from "@/lib/supabase";
import { sendClientEmail } from "@/lib/google";
import { sendSms } from "@/lib/sms";

// Client accounts are Supabase Auth users marked client: true in user_metadata.
// Their profile lives in user_metadata too, so no table is needed. The admin is
// gated by admin_users, so a client login never opens the admin.

export type ClientAccount = {
  id: string;
  email: string;
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zip: string;
  reason: string;
  addressType: string;
  isVeteran: string;
  hasDisability: string;
  attestedAt: string;
  setUp: boolean;
  invitedAt: string;
  lastSignIn: string;
};

export function accountFromUser(user: User): ClientAccount {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const read = (key: string) => (typeof meta[key] === "string" ? (meta[key] as string) : "");
  return {
    id: user.id,
    email: user.email ?? "",
    name: read("full_name"),
    phone: read("phone"),
    addressLine1: read("address_line1"),
    addressLine2: read("address_line2"),
    city: read("city"),
    state: read("state"),
    zip: read("zip"),
    reason: read("qualifying_reason"),
    addressType: read("service_address_type"),
    isVeteran: read("is_veteran"),
    hasDisability: read("has_disability"),
    attestedAt: read("attested_at"),
    setUp: meta.password_set === true,
    invitedAt: read("invited_at"),
    lastSignIn: user.last_sign_in_at ?? "",
  };
}

// Saved profile values for the home visit form; a stale reason or address type is left for the client to pick again.
export function bookingDefaults(account: ClientAccount) {
  return {
    name: account.name,
    phone: account.phone,
    email: account.email,
    reason: qualifyingReasons.some((item) => item.id === account.reason) ? account.reason : "",
    addressType: addressTypes.some((item) => item.id === account.addressType) ? account.addressType : "",
    line1: account.addressLine1,
    line2: account.addressLine2,
    city: account.city,
    state: account.state,
    zip: account.zip,
  };
}

export function accountAddress(account: ClientAccount) {
  if (!account.addressLine1) return "";
  const street = [account.addressLine1, account.addressLine2].filter(Boolean).join(", ");
  return `${street}, ${account.city}, ${account.state} ${account.zip}`;
}

// shortcut: reads the first 1,000 sign-ins only, page through listUsers once there are more.
export async function listClientAccounts(): Promise<ClientAccount[]> {
  const service = getSupabaseAdmin();
  if (!service) return [];
  const { data, error } = await service.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) {
    console.error("client accounts", error.message);
    return [];
  }
  return data.users.filter((user) => user.user_metadata?.client === true).map(accountFromUser);
}

/** A one-time sign-in link to the account form. Sent by email and text when those are connected. */
export async function sendAccountLink(
  service: SupabaseClient,
  input: { email: string; name?: string; phone?: string },
  kind: "invite" | "reset",
) {
  const link =
    kind === "invite"
      ? await service.auth.admin.generateLink({
          type: "magiclink",
          email: input.email,
          // Only applied when this creates the user.
          options: { data: { client: true, full_name: input.name || "", phone: input.phone || "", invited_at: new Date().toISOString() } },
        })
      : await service.auth.admin.generateLink({ type: "recovery", email: input.email });
  const token = link.data?.properties?.hashed_token;
  if (link.error || !token) {
    if (link.error) console.error("account link", link.error.message);
    return { url: "", emailed: false, texted: false };
  }
  // Password resets from the public page are for client accounts only.
  if (kind === "reset" && link.data.user?.user_metadata?.client !== true) return { url: "", emailed: false, texted: false };
  if (kind === "invite" && link.data.user && link.data.user.user_metadata?.client !== true) {
    await service.auth.admin.updateUserById(link.data.user.id, {
      user_metadata: { ...link.data.user.user_metadata, client: true, invited_at: new Date().toISOString() },
    });
  }
  const url = `${siteUrl()}/account/welcome?token=${encodeURIComponent(token)}&type=${kind === "invite" ? "magiclink" : "recovery"}`;
  const greeting = input.name ? `Hi ${input.name.split(" ")[0]},` : "Hi,";
  const body =
    kind === "invite"
      ? `${greeting}\n\nMike set up an account for you with ${site.name}. Open this link to choose a password and fill in your details:\n\n${url}\n\nThe link works once and expires soon. If it stops working, reply or call ${site.phone} and Mike will send a new one.\n\n${site.name}`
      : `${greeting}\n\nOpen this link to choose a new password for your ${site.name} account:\n\n${url}\n\nThe link works once and expires soon. If you did not ask for this, you can ignore it.\n\n${site.name}`;
  const emailed = await sendClientEmail(input.email, kind === "invite" ? `Your ${site.name} account` : `Reset your ${site.name} password`, body);
  const texted = input.phone
    ? await sendSms(input.phone, `${site.name}: ${kind === "invite" ? "Mike set up your account." : "Reset your password here."} Open this link to choose a password and finish your details: ${url} Reply STOP to opt out.`)
    : false;
  return { url, emailed, texted };
}

/** For case-insensitive exact matches with ilike: escapes its % and _ wildcards. */
export function exactly(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}
