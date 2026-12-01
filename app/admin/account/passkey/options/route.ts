import { NextResponse, type NextRequest } from "next/server";
import { adminCookieOptions, CHALLENGE_COOKIE } from "@/lib/admin/cookies";
import { signedInAdmin } from "@/lib/admin/guard";
import { beginRegistration, relyingParty } from "@/lib/admin/webauthn";

export async function POST(request: NextRequest) {
  const admin = await signedInAdmin();
  if (!admin) return NextResponse.json({ ok: false }, { status: 401 });
  const started = await beginRegistration(admin.id, admin.email, relyingParty(request));
  if (!started) return NextResponse.json({ ok: false }, { status: 400 });
  if ("limited" in started) {
    return NextResponse.json({ ok: false, message: "This account already has 10 passkeys." }, { status: 400 });
  }
  const response = NextResponse.json(started.options);
  response.cookies.set(CHALLENGE_COOKIE, started.challengeId, adminCookieOptions(5 * 60));
  return response;
}
