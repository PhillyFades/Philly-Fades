import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminBasePath, adminPath, isInternalAdminPath, isPublicAdminPath, toInternalAdminPath } from "@/lib/admin/path";

function isOpen(internalPath: string) {
  return (
    internalPath === "/admin/login" ||
    internalPath.startsWith("/admin/login/") ||
    internalPath === "/admin/reset-password" ||
    internalPath.startsWith("/admin/reset-password/") ||
    internalPath.startsWith("/admin/auth/")
  );
}

function pass(request: NextRequest, internalPath: string, base: string, forwardRequest = false) {
  // Forwarding the whole request copies every header onto the proxy response.
  // On a preview host that copy overflows and the sign-in POST never reaches the action.
  const init = forwardRequest ? { request } : undefined;
  if (base === "/admin") return NextResponse.next(init);
  const url = request.nextUrl.clone();
  url.pathname = internalPath;
  return NextResponse.rewrite(url, init);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const base = adminBasePath();
  const onPublic = isPublicAdminPath(pathname, base);
  const onInternal = isInternalAdminPath(pathname);
  if (pathname === "/account" || pathname.startsWith("/account/")) return refreshClientSession(request);
  if (!onPublic && !onInternal) return NextResponse.next();

  if (base !== "/admin" && onInternal && !onPublic) {
    return new NextResponse(null, { status: 404 });
  }

  const internalPath = base === "/admin" ? pathname : toInternalAdminPath(pathname, base);
  if (request.method === "POST" && request.headers.has("next-action")) return pass(request, internalPath, base);
  if (isOpen(internalPath)) return pass(request, internalPath, base);
  if (process.env.NODE_ENV !== "production" && process.env.ADMIN_SCREENSHOT === "1") {
    return pass(request, internalPath, base);
  }

  const url = (process.env["NEXT_PUBLIC_SUPABASE_URL"] || "").trim();
  const key = (process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] || "").trim();
  if (!url || !key) {
    return NextResponse.redirect(new URL(adminPath("/login?error=config"), request.url));
  }

  let response = pass(request, internalPath, base);
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = pass(request, internalPath, base, true);
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (!user) {
    const hadSession = request.cookies.getAll().some((cookie) => cookie.name.includes("auth-token"));
    if (hadSession) console.error("admin guard rejected the session", userError?.message || "no user");
    const login = new URL(adminPath("/login"), request.url);
    login.searchParams.set("next", pathname);
    if (hadSession) login.searchParams.set("error", "session");
    return NextResponse.redirect(login);
  }

  const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
  if (error) {
    console.error("admin guard", error.message);
    return NextResponse.redirect(new URL(adminPath("/login?error=setup"), request.url));
  }
  if (!data) {
    console.error("admin guard", "not on admin list");
    return NextResponse.redirect(new URL(adminPath("/login?error=not-allowed"), request.url));
  }
  return response;
}

// Client account pages read the session in server components, which cannot write
// cookies, so the refreshed Supabase tokens are saved here.
async function refreshClientSession(request: NextRequest) {
  const url = (process.env["NEXT_PUBLIC_SUPABASE_URL"] || "").trim();
  const key = (process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] || "").trim();
  let response = NextResponse.next();
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|woff2?)$).*)"],
};
