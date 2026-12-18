import { adminBasePath } from "@/lib/admin/path";

export const DEVICE_COOKIE = "bbx_device";
export const PROMPT_COOKIE = "bbx_passkey_prompt";
export const CHALLENGE_COOKIE = "bbx_webauthn";
export const GOOGLE_STATE_COOKIE = "bbx_google_state";

export function adminCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: adminBasePath(),
    maxAge,
  };
}
