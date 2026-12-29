"use client";

import { useActionState } from "react";
import { openMembershipBilling } from "@/lib/billing-actions";
import { site } from "@/content/site";

export function BillingForm() {
  const [state, action, pending] = useActionState(openMembershipBilling, null);
  return (
    <form action={action} className="form-surface space-y-5 rounded-2xl border border-white/15 p-6 md:p-8">
      {/* role="alert" so a screen reader hears why billing did not open. */}
      {state?.message ? (
        <p role="alert" className="text-sm leading-6 text-[#ffb4b4]">
          {state.message}
        </p>
      ) : null}
      <label className="block text-sm text-white" htmlFor="email">
        Email on the care plan
        <input id="email" name="email" type="email" required autoComplete="email" className="mt-2" />
      </label>
      <label className="block text-sm text-white" htmlFor="phone">
        Phone on the care plan
        <input id="phone" name="phone" type="tel" required autoComplete="tel" className="mt-2" />
      </label>
      <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center justify-center rounded-full bg-sun px-6 font-semibold text-ink disabled:opacity-60">
        {pending ? "Opening…" : "Open billing"}
      </button>
      <p className="text-sm leading-6 text-muted">
        Not sure which email or phone is on the plan? Call or text{" "}
        <a href={site.phoneHref} className="whitespace-nowrap text-sun underline underline-offset-4">
          {site.phone}
        </a>
        .
      </p>
    </form>
  );
}
