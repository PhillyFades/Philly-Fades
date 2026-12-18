import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { siteUrl } from "@/content/site";
import { requireAdmin } from "@/lib/admin/guard";
import { adminPath } from "@/lib/admin/path";
import { exchangeGoogleCode, googleClient } from "@/lib/google";
import { getSupabaseAdmin } from "@/lib/supabase";
import { GOOGLE_STATE_COOKIE, adminCookieOptions } from "@/lib/admin/cookies";

// Google sends the desk owner back here with a one-time code, which becomes the stored refresh token.
export async function GET(request: Request) {
  await requireAdmin();
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  const expected = jar.get(GOOGLE_STATE_COOKIE)?.value;
  jar.set(GOOGLE_STATE_COOKIE, "", adminCookieOptions(0));
  const back = (result: string) => Response.redirect(`${siteUrl()}${adminPath("/account")}?google=${result}`, 303);

  if (params.get("error")) return back("cancelled");
  const code = params.get("code");
  if (!code || !expected || params.get("state") !== expected) return back("expired");
  const client = googleClient();
  const supabase = getSupabaseAdmin();
  if (!client || !supabase) return back("not-configured");

  const exchanged = await exchangeGoogleCode(client, code, `${siteUrl()}${adminPath("/google/callback")}`);
  if (!exchanged.ok) {
    console.error("Connect Google failed", exchanged.error);
    return back("failed");
  }
  const { error } = await supabase.from("google_connection").upsert({
    id: 1,
    email: exchanged.email,
    refresh_token: exchanged.refreshToken,
    connected_at: new Date().toISOString(),
    last_error: null,
    last_error_at: null,
  });
  if (error) {
    console.error("Connect Google save failed", error.message);
    return back("failed");
  }
  revalidatePath(adminPath("/account"));
  return back("connected");
}
