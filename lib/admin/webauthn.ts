import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { isoBase64URL, isoUint8Array } from "@simplewebauthn/server/helpers";
import { deviceLabel } from "@/lib/admin/device-cookie";
import { LOCKED_MESSAGE, logAttempt, loginGate } from "@/lib/admin/rate-limit";
import { createServiceRole } from "@/lib/admin/service";
import { site } from "@/content/site";

const RP_NAME = site.name;
const CHALLENGE_MS = 5 * 60 * 1000;
const MAX_PASSKEYS = 10;

export type RelyingParty = { rpID: string; origin: string };

type PasskeyRow = {
  id: string;
  user_id: string;
  credential_id: string;
  public_key: string;
  counter: number | string;
  transports: string[] | null;
  device_name: string;
};

export function relyingParty(request: Request): RelyingParty {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = (forwardedHost || request.headers.get("host") || url.host).split(",")[0].trim();
  const hostname = host.replace(/:\d+$/, "");
  const proto = (request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")).split(",")[0].trim();
  return { rpID: hostname, origin: `${proto}://${host}` };
}

function partyOk(party: RelyingParty) {
  return Boolean(party.rpID) && party.rpID !== "0.0.0.0" && !party.rpID.includes("/") && Boolean(party.origin);
}

async function saveChallenge(kind: "registration" | "authentication", challenge: string, userId: string | null) {
  const service = createServiceRole();
  if (!service) {
    console.error("webauthn challenge", "missing service role");
    return null;
  }
  const now = new Date().toISOString();
  await service.from("admin_webauthn_challenges").delete().lt("expires_at", now);
  const expires = new Date(Date.now() + CHALLENGE_MS).toISOString();
  const inserted = await service
    .from("admin_webauthn_challenges")
    .insert({ user_id: userId, challenge, kind, expires_at: expires })
    .select("id")
    .single();
  if (inserted.error || !inserted.data) {
    console.error("webauthn challenge", inserted.error?.message);
    return null;
  }
  return inserted.data.id as string;
}

async function takeChallenge(id: string, kind: "registration" | "authentication") {
  const service = createServiceRole();
  if (!service || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const found = await service.from("admin_webauthn_challenges").select("id, user_id, challenge, kind, expires_at").eq("id", id).maybeSingle();
  await service.from("admin_webauthn_challenges").delete().eq("id", id);
  const row = found.data;
  if (found.error || !row || row.kind !== kind || Date.parse(row.expires_at) < Date.now()) {
    if (found.error) console.error("webauthn challenge", found.error.message);
    return null;
  }
  return row as { id: string; user_id: string | null; challenge: string; kind: string };
}

export async function beginRegistration(userId: string, email: string, party: RelyingParty) {
  const service = createServiceRole();
  if (!service || !partyOk(party)) return null;
  const existing = await service.from("admin_passkeys").select("credential_id, transports").eq("user_id", userId);
  if (existing.error) {
    console.error("passkey list", existing.error.message);
    return null;
  }
  const rows = existing.data ?? [];
  if (rows.length >= MAX_PASSKEYS) return { limited: true as const };
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: party.rpID,
    userName: email,
    userID: isoUint8Array.fromUTF8String(userId),
    userDisplayName: email,
    attestationType: "none",
    excludeCredentials: rows.map((row) => ({
      id: row.credential_id as string,
      transports: (row.transports as string[] | null) ?? undefined,
    })),
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "preferred",
    },
  });
  const challengeId = await saveChallenge("registration", options.challenge, userId);
  if (!challengeId) return null;
  return { options, challengeId };
}

export async function finishRegistration(userId: string, challengeId: string, body: unknown, party: RelyingParty, userAgent: string) {
  if (!partyOk(party) || !isCredential(body)) return false;
  const challenge = await takeChallenge(challengeId, "registration");
  if (!challenge || challenge.user_id !== userId) return false;
  let verified;
  try {
    verified = await verifyRegistrationResponse({
      response: body as RegistrationResponseJSON,
      expectedChallenge: challenge.challenge,
      expectedOrigin: party.origin,
      expectedRPID: party.rpID,
      requireUserVerification: false,
    });
  } catch (error) {
    console.error("passkey registration", error instanceof Error ? error.message : "failed");
    return false;
  }
  if (!verified.verified) return false;
  const credential = verified.registrationInfo.credential;
  const service = createServiceRole();
  if (!service) return false;
  const saved = await service.from("admin_passkeys").insert({
    user_id: userId,
    credential_id: credential.id,
    public_key: isoBase64URL.fromBuffer(credential.publicKey),
    counter: credential.counter,
    transports: credential.transports ?? [],
    device_name: deviceLabel(userAgent),
  });
  if (saved.error) {
    console.error("passkey save", saved.error.message);
    return false;
  }
  return true;
}

export async function beginAuthentication(party: RelyingParty, ip: string) {
  if (!partyOk(party)) {
    console.error("passkey start", "relying party");
    return null;
  }
  const gate = await loginGate("", ip);
  if (!gate.ok) return gate.message === LOCKED_MESSAGE ? { locked: true as const } : { blocked: gate.message };
  const options = await generateAuthenticationOptions({
    rpID: party.rpID,
    userVerification: "preferred",
  });
  const challengeId = await saveChallenge("authentication", options.challenge, null);
  if (!challengeId) {
    console.error("passkey start", "challenge was not stored");
    return null;
  }
  return { options, challengeId };
}

export async function finishAuthentication(challengeId: string, body: unknown, party: RelyingParty, ip: string) {
  if (!partyOk(party) || !isCredential(body)) {
    console.error("passkey verify", "request");
    await logAttempt({ email: "", ip, success: false, reason: "passkey" });
    return null;
  }
  const gate = await loginGate("", ip);
  if (!gate.ok) {
    if (gate.message === LOCKED_MESSAGE) await logAttempt({ email: "", ip, success: false, reason: "locked" });
    return null;
  }
  const challenge = await takeChallenge(challengeId, "authentication");
  if (!challenge) {
    console.error("passkey verify", "challenge");
    await logAttempt({ email: "", ip, success: false, reason: "passkey" });
    return null;
  }
  const service = createServiceRole();
  if (!service) {
    console.error("passkey verify", "missing service role");
    return null;
  }
  const found = await service.from("admin_passkeys").select("*").eq("credential_id", body.id).maybeSingle();
  const passkey = found.data as PasskeyRow | null;
  if (found.error || !passkey) {
    console.error("passkey verify", found.error?.message || "unknown credential");
    await logAttempt({ email: "", ip, success: false, reason: "passkey" });
    return null;
  }
  let verified;
  try {
    verified = await verifyAuthenticationResponse({
      response: body as AuthenticationResponseJSON,
      expectedChallenge: challenge.challenge,
      expectedOrigin: party.origin,
      expectedRPID: party.rpID,
      requireUserVerification: false,
      credential: {
        id: passkey.credential_id,
        publicKey: isoBase64URL.toBuffer(passkey.public_key),
        counter: Number(passkey.counter) || 0,
        transports: passkey.transports ?? undefined,
      },
    });
  } catch (error) {
    console.error("passkey verify", error instanceof Error ? error.message : "failed");
    await logAttempt({ email: "", ip, success: false, reason: "passkey" });
    return null;
  }
  if (!verified.verified) {
    console.error("passkey verify", "not verified");
    await logAttempt({ email: "", ip, success: false, reason: "passkey" });
    return null;
  }
  await service.from("admin_passkeys").update({
    counter: verified.authenticationInfo.newCounter,
    last_used_at: new Date().toISOString(),
  }).eq("id", passkey.id);

  const allowed = await service.from("admin_users").select("user_id").eq("user_id", passkey.user_id).maybeSingle();
  const account = await service.auth.admin.getUserById(passkey.user_id);
  const email = account.data.user?.email || "";
  if (allowed.error || !allowed.data || account.error || !email) {
    console.error("passkey verify", allowed.error?.message || account.error?.message || "no admin email");
    await logAttempt({ email, ip, success: false, reason: "passkey" });
    return null;
  }
  const link = await service.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link.data?.properties?.hashed_token;
  if (link.error || !tokenHash) {
    console.error("passkey session link", link.error?.message);
    await logAttempt({ email, ip, success: false, reason: "passkey" });
    return null;
  }
  await logAttempt({ email, ip, success: true, reason: "passkey" });
  return { tokenHash, email };
}

function isCredential(value: unknown): value is { id: string } {
  if (!value || typeof value !== "object") return false;
  const id = (value as { id?: unknown }).id;
  return typeof id === "string" && id.length > 0 && id.length < 512;
}
