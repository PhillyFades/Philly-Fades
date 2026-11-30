import { NextResponse, type NextRequest } from "next/server";
import { adminCookieOptions, CHALLENGE_COOKIE } from "@/lib/admin/cookies";
import { signedInAdmin } from "@/lib/admin/guard";
import { finishRegistration, relyingParty } from "@/lib/admin/webauthn";

export async function POST(request: NextRequest) {
  const admin = await signedInAdmin();
  if (!admin) return NextResponse.json({ ok: false }, { status: 401 });
  const body = await request.json().catch(() => null);
  const ok = await finishRegistration(
    admin.id,
    request.cookies.get(CHALLENGE_COOKIE)?.value || "",
    body,
    relyingParty(request),
    request.headers.get("user-agent") || "",
  );
  const response = NextResponse.json({ ok }, { status: ok ? 200 : 400 });
  response.cookies.set(CHALLENGE_COOKIE, "", adminCookieOptions(0));
  return response;
}
