import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminCookieOptions, CHALLENGE_COOKIE, PROMPT_COOKIE } from "@/lib/admin/cookies";
import { clientAddress } from "@/lib/admin/rate-limit";
import { finishAuthentication, relyingParty } from "@/lib/admin/webauthn";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const result = await finishAuthentication(
    request.cookies.get(CHALLENGE_COOKIE)?.value || "",
    body,
    relyingParty(request),
    await clientAddress(request.headers),
  );
  if (!result) return NextResponse.json({ ok: false }, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ ok: false }, { status: 400 });

  let response = NextResponse.json({ ok: true });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        response = NextResponse.json({ ok: true });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });
  const verified = await supabase.auth.verifyOtp({ token_hash: result.tokenHash, type: "magiclink" });
  if (verified.error) {
    console.error("passkey session", verified.error.message);
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  response.cookies.set(PROMPT_COOKIE, "", adminCookieOptions(0));
  response.cookies.set(CHALLENGE_COOKIE, "", adminCookieOptions(0));
  return response;
}
