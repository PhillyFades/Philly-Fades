import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";
import { site } from "@/content/site";
import { adminPath, isUnderAdmin, toPublicAdminPath } from "@/lib/admin/path";

export const metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  return (
    <main id="main" className="admin-ui mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-12">
      <p className="text-sm uppercase tracking-[0.16em] text-gold">{site.name}</p>
      <h1 className="mt-2 font-display text-3xl leading-none">Admin sign in</h1>
      <p className="mt-2 text-sm leading-5 text-muted">For Mike and the site manager. Everyone else stays on the public site.</p>
      <div className="mt-8">
        <Suspense
          fallback={
            <LoginForm
              nextPath={adminPath()}
              passkeyOptionsPath={adminPath("/auth/passkey/options")}
              passkeyVerifyPath={adminPath("/auth/passkey/verify")}
            />
          }
        >
          <LoginGate searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginGate({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const params = await searchParams;
  const nextPath = params.next && isUnderAdmin(params.next) ? toPublicAdminPath(params.next) : adminPath();
  return (
    <LoginForm
      error={params.error}
      nextPath={nextPath}
      passkeyOptionsPath={adminPath("/auth/passkey/options")}
      passkeyVerifyPath={adminPath("/auth/passkey/verify")}
    />
  );
}
