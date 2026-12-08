"use client";

import Link from "next/link";
import { useActionState } from "react";
import { PasskeySignIn } from "@/components/admin/PasskeySignIn";
import { loginAction, type LoginState } from "@/lib/admin/auth-actions";

export function LoginForm({
  error,
  nextPath,
  passkeyOptionsPath,
  passkeyVerifyPath,
}: {
  error?: string;
  nextPath: string;
  passkeyOptionsPath: string;
  passkeyVerifyPath: string;
}) {
  const [state, action, pending] = useActionState(loginAction, null as LoginState);
  const notice =
    error === "config"
      ? "Supabase auth is not configured on this server yet."
      : error === "setup"
        ? "Apply the admin migration, then sign in again."
        : error === "not-allowed"
          ? "This account is signed in, but it is not on the admin list yet."
          : error === "session"
            ? "The sign-in cookie was not accepted. Try again."
            : null;

  return (
    <div className="space-y-4">
      <div role="status" aria-live="polite" className="space-y-3">
        {notice ? <p className="rounded-xl border border-sun/40 bg-sun/10 px-3 py-2 text-sm leading-5">{notice}</p> : null}
        {state?.message ? <p className="rounded-xl border border-sun/40 bg-sun/10 px-3 py-2 text-sm leading-5">{state.message}</p> : null}
      </div>
      <PasskeySignIn optionsPath={passkeyOptionsPath} verifyPath={passkeyVerifyPath} nextPath={nextPath} />
      <p className="text-center text-[10px] uppercase tracking-[0.16em] text-muted">or use a password</p>
      <form action={action} className="space-y-3">
        <input type="hidden" name="next" value={nextPath} />
        <label className="block text-sm">
          Email
          <input type="email" name="email" autoComplete="username" required className="mt-1" />
        </label>
        <label className="block text-sm">
          Password
          <input type="password" name="password" autoComplete="current-password" className="mt-1" />
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-[#1c1915]">
          <input type="checkbox" name="remember" />
          Remember this device
        </label>
        <button
          type="submit"
          name="intent"
          value="password"
          disabled={pending}
          className="inline-flex h-9 w-full items-center justify-center rounded-full bg-[#1c1915] px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? "Working…" : "Sign in"}
        </button>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <button type="submit" name="intent" value="magic" disabled={pending} className="inline-flex min-h-11 items-center text-sun hover:underline">
            Email me a magic link
          </button>
          <button type="submit" name="intent" value="forgot" disabled={pending} className="inline-flex min-h-11 items-center text-[#1c1915] hover:text-[#8a5a12]">
            Forgot password
          </button>
        </div>
      </form>
      <p className="text-sm text-muted">
        <Link href="/" className="text-sun hover:underline">
          Back to the site
        </Link>
      </p>
    </div>
  );
}
