import { cookies } from "next/headers";
import { siteUrl } from "@/content/site";
import { requireAdmin } from "@/lib/admin/guard";
import { adminPath } from "@/lib/admin/path";
import { googleAuthUrl, googleClient } from "@/lib/google";
import { GOOGLE_STATE_COOKIE, adminCookieOptions } from "@/lib/admin/cookies";

// "Connect Google" on admin Account: sends the desk owner to Google's consent screen.
export async function GET() {
  const session = await requireAdmin();
  const client = googleClient();
  const back = `${siteUrl()}${adminPath("/account")}`;
  if (session.preview || !client) return Response.redirect(`${back}?google=not-configured`, 303);
  const state = crypto.randomUUID();
  (await cookies()).set(GOOGLE_STATE_COOKIE, state, adminCookieOptions(600));
  return Response.redirect(googleAuthUrl(client.clientId, `${siteUrl()}${adminPath("/google/callback")}`, state), 303);
}
